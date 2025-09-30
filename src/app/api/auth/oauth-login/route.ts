// app/api/auth/oauth-login/route.ts
import { NextRequest } from 'next/server';
import { adminAuth } from '@/lib/firebase/admin';
import { signToken } from '@/lib/utils/jwt';
import { getFirebaseUserWithProfile } from '@/lib/utils/firebase-auth';
import { errorResponse, successResponse, validationErrorResponse, unauthorizedResponse, internalServerErrorResponse } from '@/lib/utils/response';
import { logger, logAuthEvent } from '@/lib/utils/logger';
import { apiLimiter } from '@/lib/utils/rate-limit';
import { z } from 'zod';

const oauthLoginSchema = z.object({
  provider: z.enum(['google'], {
    errorMap: () => ({ message: 'Only Google provider is currently supported' })
  }),
});

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = apiLimiter.check(request);
    if (!rateLimitResult.allowed) {
      return errorResponse('Too many requests. Please try again later.', 429);
    }

    const body = await request.json();
    
    // Validate input
    const validationResult = oauthLoginSchema.safeParse(body);
    if (!validationResult.success) {
      return validationErrorResponse(validationResult.error.format());
    }

    const { provider } = validationResult.data;

    // For OAuth login, we expect the user to have already authenticated with Firebase on the client
    // and we'll use the Authorization header to get the Firebase token
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return unauthorizedResponse('Authorization token required');
    }

    const idToken = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify the ID token with Firebase Admin
    let decodedToken;
    try {
      decodedToken = await adminAuth.verifyIdToken(idToken);
    } catch (error: any) {
      logger.error('Invalid ID token', {
        action: 'oauth_login',
        metadata: { error: error.message, provider },
      });
      return unauthorizedResponse('Invalid authentication token');
    }

    const { uid, email, email_verified } = decodedToken;

    // Get user profile from Firestore
    const userProfile = await getFirebaseUserWithProfile(uid);
    
    if (!userProfile) {
      // User doesn't have a profile in our system
      return errorResponse(
        'User not found in system. Please register first or contact administrator.',
        404,
        'USER_NOT_FOUND'
      );
    }

    // Check if user is active
    if (!userProfile.isActive) {
      logAuthEvent('oauth_login_inactive', uid, userProfile.role, false);
      return errorResponse('Account has been deactivated', 403, 'ACCOUNT_INACTIVE');
    }

    // Generate JWT token for session management
    const token = await signToken({
      userId: uid,
      email: email!,
      role: userProfile.role,
    });

    // Create response
    const response = successResponse({
      meta: {
        oauthToken: idToken,
      },
    }, 'OAuth login successful');

    // Set secure HTTP-only cookie
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/',
    });

    logAuthEvent('oauth_login_success', uid, userProfile.role, true);

    return response;

  } catch (error: any) {
    logger.error('OAuth login failed', {
      action: 'oauth_login',
      metadata: { error: error.message },
    });

    // Handle specific Firebase errors
    if (error.code === 'auth/id-token-expired') {
      return unauthorizedResponse('Authentication token has expired');
    }
    
    if (error.code === 'auth/id-token-revoked') {
      return unauthorizedResponse('Authentication token has been revoked');
    }
    
    if (error.code === 'auth/user-not-found') {
      return errorResponse('User not found', 404);
    }
    
    if (error.code === 'auth/user-disabled') {
      return errorResponse('Account has been disabled', 403);
    }

    return internalServerErrorResponse('OAuth login failed');
  }
}