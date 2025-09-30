// app/api/auth/password-reset/route.ts
import { NextRequest } from 'next/server';
import { sendPasswordResetEmail } from '@/lib/utils/firebase-auth';
import { errorResponse, successResponse, validationErrorResponse, internalServerErrorResponse } from '@/lib/utils/response';
import { logger, logAuthEvent } from '@/lib/utils/logger';
import { authLimiter } from '@/lib/utils/rate-limit';
import { z } from 'zod';

const passwordResetSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email format'),
});

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = authLimiter.check(request);
    if (!rateLimitResult.allowed) {
      return errorResponse('Too many password reset attempts. Please try again later.', 429);
    }

    const body = await request.json();
    
    // Validate input
    const validationResult = passwordResetSchema.safeParse(body);
    if (!validationResult.success) {
      return validationErrorResponse(validationResult.error.format());
    }

    const { email } = validationResult.data;
    
    // Send password reset email
    await sendPasswordResetEmail(email);
    
    logAuthEvent('password_reset_requested', undefined, undefined, true);

    return successResponse({
      success: true,
      message: 'If the email exists, a password reset link has been sent.',
    }, 'Password reset email sent');

  } catch (error: any) {
    logger.error('Password reset failed', {
      action: 'password_reset',
      metadata: { error: error.message },
    });
    
    // Always return success message for security (don't reveal if email exists)
    return successResponse({
      success: true,
      message: 'If the email exists, a password reset link has been sent.',
    }, 'Password reset processed');
  }
}