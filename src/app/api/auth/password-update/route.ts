// app/api/auth/password-update/route.ts
import { NextRequest } from 'next/server';
import { updateUserPassword } from '@/lib/utils/firebase-auth';
import { adminAuth } from '@/lib/firebase/admin';
import { errorResponse, successResponse, validationErrorResponse, unauthorizedResponse, internalServerErrorResponse } from '@/lib/utils/response';
import { logger, logAuthEvent } from '@/lib/utils/logger';
import { authLimiter } from '@/lib/utils/rate-limit';
import { z } from 'zod';

const passwordUpdateSchema = z.object({
  resetToken: z.string().min(1, 'Reset token is required'),
  newPassword: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    ),
});

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = authLimiter.check(request);
    if (!rateLimitResult.allowed) {
      return errorResponse('Too many password update attempts. Please try again later.', 429);
    }

    const body = await request.json();
    
    // Validate input
    const validationResult = passwordUpdateSchema.safeParse(body);
    if (!validationResult.success) {
      return validationErrorResponse(validationResult.error.format());
    }

    const { resetToken, newPassword } = validationResult.data;

    // Verify the reset token (this would be a custom token or OTP)
    // For Firebase, password reset is typically handled client-side
    // This endpoint handles the server-side password update after token verification
    
    let decodedToken;
    try {
      // Verify if this is a Firebase custom token or ID token
      decodedToken = await adminAuth.verifyIdToken(resetToken);
    } catch (error: any) {
      logger.error('Invalid reset token', {
        action: 'password_update',
        metadata: { error: error.message },
      });
      return unauthorizedResponse('Invalid or expired reset token');
    }

    const { uid } = decodedToken;

    // Update the user's password
    await updateUserPassword(uid, newPassword);

    logAuthEvent('password_updated', uid, undefined, true);

    return successResponse({
      success: true,
      message: 'Password updated successfully',
    }, 'Password updated successfully');

  } catch (error: any) {
    logger.error('Password update failed', {
      action: 'password_update',
      metadata: { error: error.message },
    });

    // Handle specific Firebase errors
    if (error.code === 'auth/user-not-found') {
      return errorResponse('User not found', 404);
    }
    
    if (error.code === 'auth/id-token-expired') {
      return unauthorizedResponse('Reset token has expired');
    }
    
    if (error.code === 'auth/id-token-revoked') {
      return unauthorizedResponse('Reset token has been revoked');
    }

    return internalServerErrorResponse('Password update failed');
  }
}