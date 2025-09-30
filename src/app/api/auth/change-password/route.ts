// app/api/auth/change-password/route.ts
import { NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { hashPassword, verifyPassword } from '@/lib/utils/hash';
import { requireAuth } from '@/lib/utils/auth-helpers';
import { successResponse, errorResponse, internalServerErrorResponse } from '@/lib/utils/response';
import { logger, logAuthEvent } from '@/lib/utils/logger';
import { authLimiter } from '@/lib/utils/rate-limit';
import { z } from 'zod';

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    ),
  confirmPassword: z.string().min(1, 'Please confirm your new password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

// POST /api/auth/change-password - Change user password
export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = authLimiter.check(request);
    if (!rateLimitResult.allowed) {
      return errorResponse('Too many password change attempts. Please try again later.', 429);
    }

    // Authentication required
    const user = await requireAuth(request);
    
    const body = await request.json();
    
    // Validate input
    const validationResult = changePasswordSchema.safeParse(body);
    if (!validationResult.success) {
      return errorResponse('Invalid input', 400, 'VALIDATION_ERROR', validationResult.error.format());
    }

    const { currentPassword, newPassword } = validationResult.data;

    // Get current user data
    const userDoc = await adminDb.collection('users').doc(user.userId).get();
    
    if (!userDoc.exists) {
      return errorResponse('User not found', 404);
    }

    const userData = userDoc.data()!;

    // Verify current password
    const isCurrentPasswordValid = await verifyPassword(currentPassword, userData.password);
    if (!isCurrentPasswordValid) {
      logAuthEvent('password_change_attempt', user.userId, user.role, false);
      return errorResponse('Current password is incorrect', 401);
    }

    // Check if new password is different from current
    const isSamePassword = await verifyPassword(newPassword, userData.password);
    if (isSamePassword) {
      return errorResponse('New password must be different from current password', 400);
    }

    // Hash new password
    const hashedNewPassword = await hashPassword(newPassword);

    // Update password
    await userDoc.ref.update({
      password: hashedNewPassword,
      passwordChangedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    logAuthEvent('password_change', user.userId, user.role, true);

    return successResponse({
      message: 'Password changed successfully',
    });

  } catch (error: any) {
    logger.error('Password change failed', {
      action: 'password_change',
      metadata: { error: error.message },
    });

    if (error.message === 'Authentication required') {
      return errorResponse('Authentication required', 401);
    }

    return internalServerErrorResponse('Failed to change password');
  }
}