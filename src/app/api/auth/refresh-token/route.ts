// app/api/auth/refresh-token/route.ts
import { NextRequest } from 'next/server';
import { adminAuth } from '@/lib/firebase/admin';
import { signToken, verifyToken } from '@/lib/utils/jwt';
import { getFirebaseUserWithProfile } from '@/lib/utils/firebase-auth';
import { errorResponse, successResponse, unauthorizedResponse, validationErrorResponse, internalServerErrorResponse } from '@/lib/utils/response';
import { logger, logAuthEvent } from '@/lib/utils/logger';
import { z } from 'zod';

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const validationResult = refreshTokenSchema.safeParse(body);
    if (!validationResult.success) {
      return validationErrorResponse(validationResult.error.format());
    }

    const { refreshToken } = validationResult.data;

    // Verify the refresh token (our JWT token)
    const payload = await verifyToken(refreshToken);
    if (!payload) {
      return unauthorizedResponse('Invalid or expired refresh token');
    }

    // Get updated user profile to ensure user is still active
    const userProfile = await getFirebaseUserWithProfile(payload.userId);
    if (!userProfile) {
      return errorResponse('User not found', 404);
    }
    
    if (!userProfile.isActive) {
      return errorResponse('Account has been deactivated', 403);
    }

    // Generate new access token
    const newToken = await signToken({
      userId: payload.userId,
      email: payload.email,
      role: userProfile.role,
    });

    logAuthEvent('token_refreshed', payload.userId, userProfile.role, true);

    const response = successResponse({
      token: newToken,
      expiresIn: 86400, // 24 hours in seconds
    }, 'Token refreshed successfully');

    // Update the auth token cookie
    response.cookies.set('auth-token', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/',
    });

    return response;
    
  } catch (error: any) {
    logger.error('Token refresh failed', {
      action: 'refresh_token',
      metadata: { error: error.message },
    });
    
    // Handle specific errors
    if (error.code === 'auth/user-not-found') {
      return errorResponse('User not found', 404);
    }
    
    if (error.code === 'auth/user-disabled') {
      return errorResponse('Account has been disabled', 403);
    }
    
    return internalServerErrorResponse('Token refresh failed');
  }
}