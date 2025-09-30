// app/api/auth/logout/route.ts
import { NextRequest } from 'next/server';
import { getTokenFromCookies, verifyToken } from '@/lib/utils/jwt';
import { successResponse, unauthorizedResponse, internalServerErrorResponse } from '@/lib/utils/response';
import { logger, logAuthEvent } from '@/lib/utils/logger';

export async function POST(request: NextRequest) {
  try {
    // Check for Authorization header or cookie
    const authHeader = request.headers.get('authorization');
    let token: string | null = null;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      // Fallback to cookie
      token = await getTokenFromCookies();
    }

    if (!token) {
      return unauthorizedResponse('Authentication token required');
    }

    // Verify the token
    const payload = await verifyToken(token);
    if (!payload) {
      return unauthorizedResponse('Invalid or expired token');
    }

    // Log the logout event
    logAuthEvent('user_logout', payload.userId, payload.role, true);

    const response = successResponse({
      success: true,
      message: 'Logged out successfully',
    }, 'Logout successful');

    // Clear the auth token cookie
    response.cookies.set('auth-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    });

    return response;
    
  } catch (error: any) {
    logger.error('Logout failed', {
      action: 'logout',
      metadata: { error: error.message },
    });
    
    return internalServerErrorResponse('Logout failed');
  }
}