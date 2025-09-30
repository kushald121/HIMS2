// app/api/auth/login/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { verifyFirebaseUser } from '@/lib/utils/firebase-auth';
import { signToken } from '@/lib/utils/jwt';
import { loginSchema } from '@/lib/validations/auth';
import { errorResponse, successResponse, validationErrorResponse, unauthorizedResponse, internalServerErrorResponse } from '@/lib/utils/response';
import { logger, logAuthEvent } from '@/lib/utils/logger';
import { authLimiter } from '@/lib/utils/rate-limit';

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = authLimiter.check(request);
    if (!rateLimitResult.allowed) {
      return errorResponse('Too many login attempts. Please try again later.', 429);
    }

    const body = await request.json();
    
    // Validate input
    const validationResult = loginSchema.safeParse(body);
    if (!validationResult.success) {
      return validationErrorResponse(validationResult.error.format());
    }

    const { email, password } = validationResult.data;

    // Verify user credentials with Firebase Auth
    const authResult = await verifyFirebaseUser(email, password);
    
    if (!authResult) {
      logAuthEvent('login_failed', undefined, undefined, false);
      return unauthorizedResponse('Invalid email or password');
    }

    const { uid, user } = authResult;

    // Check if email is verified (optional - can be enforced based on requirements)
    if (!user.emailVerified && process.env.REQUIRE_EMAIL_VERIFICATION === 'true') {
      return errorResponse('Please verify your email before logging in', 403, 'EMAIL_NOT_VERIFIED');
    }

    // Generate JWT token for session management
    const token = await signToken({
      userId: uid,
      email: user.email,
      role: user.role,
    });

    // Create response with user data
    const response = successResponse({
      token,
      userId: uid,
      expiresIn: 86400, // 24 hours in seconds
    }, 'Login successful');

    // Set secure HTTP-only cookie
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24, // 24 hours
      path: '/',
    });

    logAuthEvent('login_success', uid, user.role, true);

    return response;
    
  } catch (error: any) {
    logger.error('Login failed', {
      action: 'login',
      metadata: { error: error.message },
    });

    // Handle specific Firebase errors
    if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
      return unauthorizedResponse('Invalid email or password');
    }
    
    if (error.code === 'auth/user-disabled') {
      return errorResponse('Account has been disabled', 403);
    }
    
    if (error.code === 'auth/too-many-requests') {
      return errorResponse('Too many failed login attempts. Please try again later.', 429);
    }

    return internalServerErrorResponse('Login failed');
  }
}