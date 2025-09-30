// app/api/users/[id]/route.ts
import { NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { requireRole, sanitizeUser, getUserFromDatabase } from '@/lib/utils/auth-helpers';
import { successResponse, errorResponse, notFoundResponse, internalServerErrorResponse } from '@/lib/utils/response';
import { logger, logApiRequest } from '@/lib/utils/logger';
import { apiLimiter } from '@/lib/utils/rate-limit';

interface RouteParams {
  params: {
    id: string;
  };
}

// GET /api/users/[id] - Get user by ID
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Rate limiting
    const rateLimitResult = apiLimiter.check(request);
    if (!rateLimitResult.allowed) {
      return errorResponse('Too many requests', 429);
    }

    // Authentication and authorization
    const user = await requireRole(request, ['admin', 'doctor', 'nurse', 'receptionist']);
    
    logApiRequest('GET', `/api/users/${params.id}`, user.userId, user.role);

    const userData = await getUserFromDatabase(params.id);
    
    if (!userData) {
      return notFoundResponse('User not found');
    }

    return successResponse({
      user: sanitizeUser(userData),
    });

  } catch (error: any) {
    logger.error(`Failed to fetch user ${params.id}`, {
      action: 'get_user',
      resource: params.id,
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

// PUT /api/users/[id] - Update user
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Rate limiting
    const rateLimitResult = apiLimiter.check(request);
    if (!rateLimitResult.allowed) {
      return errorResponse('Too many requests', 429);
    }

    // Authentication and authorization
    const user = await requireRole(request, ['admin']);
    
    logApiRequest('PUT', `/api/users/${params.id}`, user.userId, user.role);

    const body = await request.json();
    const { firstName, lastName, email, role, isActive } = body;

    // Validate that user exists
    const userDoc = await adminDb.collection('users').doc(params.id).get();
    if (!userDoc.exists) {
      return notFoundResponse('User not found');
    }

    // Prepare update data
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (email !== undefined) updateData.email = email;
    if (role !== undefined) updateData.role = role;
    if (isActive !== undefined) updateData.isActive = isActive;

    // Update the user
    await adminDb.collection('users').doc(params.id).update(updateData);

    // Get updated user data
    const updatedUserDoc = await adminDb.collection('users').doc(params.id).get();
    const updatedUserData = updatedUserDoc.data();

    logger.audit('update_user', params.id, {
      userId: user.userId,
      userRole: user.role,
      metadata: { updates: Object.keys(updateData) },
    });

    return successResponse({
      user: sanitizeUser({
        id: updatedUserDoc.id,
        ...updatedUserData,
      }),
    });

  } catch (error: any) {
    logger.error(`Failed to update user ${params.id}`, {
      action: 'update_user',
      resource: params.id,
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

// DELETE /api/users/[id] - Delete user (soft delete)
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Rate limiting
    const rateLimitResult = apiLimiter.check(request);
    if (!rateLimitResult.allowed) {
      return errorResponse('Too many requests', 429);
    }

    // Authentication and authorization
    const user = await requireRole(request, ['admin']);
    
    logApiRequest('DELETE', `/api/users/${params.id}`, user.userId, user.role);

    // Validate that user exists
    const userDoc = await adminDb.collection('users').doc(params.id).get();
    if (!userDoc.exists) {
      return notFoundResponse('User not found');
    }

    // Prevent self-deletion
    if (params.id === user.userId) {
      return errorResponse('Cannot delete your own account', 400);
    }

    // Soft delete - mark as inactive instead of actual deletion
    await adminDb.collection('users').doc(params.id).update({
      isActive: false,
      deletedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    logger.audit('delete_user', params.id, {
      userId: user.userId,
      userRole: user.role,
    });

    return successResponse({
      message: 'User deactivated successfully',
    });

  } catch (error: any) {
    logger.error(`Failed to delete user ${params.id}`, {
      action: 'delete_user',
      resource: params.id,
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