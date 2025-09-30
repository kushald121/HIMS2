// app/api/users/route.ts
import { NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { requireRole, sanitizeUser } from '@/lib/utils/auth-helpers';
import { successResponse, errorResponse, internalServerErrorResponse } from '@/lib/utils/response';
import { logger, logApiRequest } from '@/lib/utils/logger';
import { apiLimiter } from '@/lib/utils/rate-limit';

// GET /api/users - List all users (Admin only)
export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = apiLimiter.check(request);
    if (!rateLimitResult.allowed) {
      return errorResponse('Too many requests', 429);
    }

    // Authentication and authorization
    const user = await requireRole(request, ['admin']);
    
    logApiRequest('GET', '/api/users', user.userId, user.role);

    // Query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 100); // Max 100 items
    const role = searchParams.get('role');
    const search = searchParams.get('search');
    const isActive = searchParams.get('isActive');

    let query = adminDb.collection('users');

    // Apply filters
    if (role) {
      query = query.where('role', '==', role);
    }
    
    if (isActive !== null && isActive !== undefined) {
      query = query.where('isActive', '==', isActive === 'true');
    }

    // Get total count for pagination
    const countSnapshot = await query.count().get();
    const totalCount = countSnapshot.data().count;

    // Apply pagination
    const offset = (page - 1) * limit;
    query = query.orderBy('createdAt', 'desc').offset(offset).limit(limit);

    const snapshot = await query.get();
    let users = snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...sanitizeUser(doc.data()),
    }));

    // Apply search filter (client-side for simplicity)
    if (search) {
      const searchLower = search.toLowerCase();
      users = users.filter((user: any) => 
        user.firstName?.toLowerCase().includes(searchLower) ||
        user.lastName?.toLowerCase().includes(searchLower) ||
        user.email?.toLowerCase().includes(searchLower)
      );
    }

    const totalPages = Math.ceil(totalCount / limit);

    return successResponse({
      users,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });

  } catch (error: any) {
    logger.error('Failed to fetch users', {
      action: 'get_users',
      metadata: { error: error.message },
    });

    if (error.message === 'Authentication required') {
      return errorResponse('Authentication required', 401);
    }
    if (error.message === 'Insufficient permissions') {
      return errorResponse('Access denied', 403);
    }

    return internalServerErrorResponse();
  }
}