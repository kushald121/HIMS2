// app/api/auth/register/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createFirebaseUser, sendEmailVerification } from '@/lib/utils/firebase-auth';
import { registerSchema } from '@/lib/validations/auth';
import { errorResponse, successResponse, validationErrorResponse, conflictResponse, internalServerErrorResponse } from '@/lib/utils/response';
import { logger, logAuthEvent } from '@/lib/utils/logger';
import { authLimiter } from '@/lib/utils/rate-limit';

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = authLimiter.check(request);
    if (!rateLimitResult.allowed) {
      return errorResponse('Too many registration attempts. Please try again later.', 429);
    }

    const body = await request.json();
    
    // Validate input
    const validationResult = registerSchema.safeParse(body);
    if (!validationResult.success) {
      return validationErrorResponse(validationResult.error.format());
    }

    const { email, password, firstName, lastName, role } = validationResult.data;

    // Create Firebase user with profile
    const { uid, user } = await createFirebaseUser(email, password, {
      firstName,
      lastName,
      role,
      isActive: true,
    });

    // Send email verification
    await sendEmailVerification(uid);

    logAuthEvent('user_registered', uid, role, true);

    return successResponse({
      success: true,
      userId: uid,
      message: 'User registered successfully. Please check your email for verification.',
    }, 'Registration successful', 201);

  } catch (error: any) {
    logger.error('Registration failed', {
      action: 'register',
      metadata: { error: error.message },
    });

    // Handle specific Firebase errors
    if (error.code === 'auth/email-already-exists') {
      return conflictResponse('Email already registered');
    }
    
    if (error.code === 'auth/invalid-email') {
      return errorResponse('Invalid email format', 400);
    }
    
    if (error.code === 'auth/weak-password') {
      return errorResponse('Password is too weak', 400);
    }

    return internalServerErrorResponse('Registration failed');
  }
}