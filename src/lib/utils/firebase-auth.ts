// lib/utils/firebase-auth.ts
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { hashPassword, verifyPassword } from './hash';
import { signToken } from './jwt';
import { logger, logAuthEvent } from './logger';

export interface FirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  customClaims?: Record<string, any>;
}

export interface UserProfileData {
  firstName: string;
  lastName: string;
  role: 'admin' | 'doctor' | 'nurse' | 'receptionist' | 'patient';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  password?: string; // Hashed password for additional security
}

/**
 * Create a Firebase Auth user with email/password
 */
export async function createFirebaseUser(
  email: string,
  password: string,
  profileData: Omit<UserProfileData, 'createdAt' | 'updatedAt'>
): Promise<{ uid: string; user: any }> {
  try {
    // Create Firebase Auth user
    const userRecord = await adminAuth.createUser({
      email,
      password,
      emailVerified: false,
    });

    // Hash password for additional storage (defense in depth)
    const hashedPassword = await hashPassword(password);

    // Create user profile in Firestore
    const userData: UserProfileData = {
      ...profileData,
      password: hashedPassword,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await adminDb.collection('users').doc(userRecord.uid).set(userData);

    // Set custom claims for role-based access
    await adminAuth.setCustomUserClaims(userRecord.uid, {
      role: profileData.role,
      isActive: profileData.isActive,
    });

    logAuthEvent('user_created', userRecord.uid, profileData.role, true);

    return {
      uid: userRecord.uid,
      user: {
        id: userRecord.uid,
        email: userRecord.email,
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        role: profileData.role,
        emailVerified: userRecord.emailVerified,
        isActive: profileData.isActive,
      },
    };
  } catch (error: any) {
    logger.error('Failed to create Firebase user', {
      action: 'create_firebase_user',
      metadata: { error: error.message, email },
    });
    throw error;
  }
}

/**
 * Verify Firebase user credentials
 */
export async function verifyFirebaseUser(
  email: string,
  password: string
): Promise<{ uid: string; user: any } | null> {
  try {
    // Get user by email
    const userRecord = await adminAuth.getUserByEmail(email);
    
    if (!userRecord) {
      return null;
    }

    // Get user profile from Firestore
    const userDoc = await adminDb.collection('users').doc(userRecord.uid).get();
    
    if (!userDoc.exists) {
      logger.error('User profile not found in Firestore', {
        action: 'verify_firebase_user',
        metadata: { uid: userRecord.uid, email },
      });
      return null;
    }

    const userData = userDoc.data() as UserProfileData;

    // Verify password against stored hash (additional verification)
    if (userData.password) {
      const isValidPassword = await verifyPassword(password, userData.password);
      if (!isValidPassword) {
        logAuthEvent('login_attempt', userRecord.uid, userData.role, false);
        return null;
      }
    }

    // Check if user is active
    if (!userData.isActive) {
      logAuthEvent('login_attempt_inactive', userRecord.uid, userData.role, false);
      return null;
    }

    logAuthEvent('login_success', userRecord.uid, userData.role, true);

    return {
      uid: userRecord.uid,
      user: {
        id: userRecord.uid,
        email: userRecord.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role,
        emailVerified: userRecord.emailVerified,
        isActive: userData.isActive,
      },
    };
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      return null;
    }
    
    logger.error('Failed to verify Firebase user', {
      action: 'verify_firebase_user',
      metadata: { error: error.message, email },
    });
    throw error;
  }
}

/**
 * Send email verification to Firebase user
 */
export async function sendEmailVerification(uid: string): Promise<void> {
  try {
    // Generate email verification link
    const link = await adminAuth.generateEmailVerificationLink(
      (await adminAuth.getUser(uid)).email!
    );
    
    // In a real application, you would send this link via email service
    // For now, we'll log it (replace with actual email sending)
    logger.info('Email verification link generated', {
      action: 'send_email_verification',
      metadata: { uid, link },
    });

    // TODO: Integrate with your email service (SendGrid, SES, etc.)
    // await emailService.sendVerificationEmail(email, link);
    
  } catch (error: any) {
    logger.error('Failed to send email verification', {
      action: 'send_email_verification',
      metadata: { error: error.message, uid },
    });
    throw error;
  }
}

/**
 * Verify email verification token
 */
export async function verifyEmailToken(otp: string): Promise<{ uid: string } | null> {
  try {
    // In Firebase, email verification is handled client-side
    // This is a placeholder for OTP verification logic
    // You might implement custom OTP verification here
    
    // TODO: Implement custom OTP verification if needed
    // For now, return null to indicate token verification needed on client
    return null;
  } catch (error: any) {
    logger.error('Failed to verify email token', {
      action: 'verify_email_token',
      metadata: { error: error.message },
    });
    return null;
  }
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(email: string): Promise<void> {
  try {
    const link = await adminAuth.generatePasswordResetLink(email);
    
    // Log the reset link (replace with actual email sending)
    logger.info('Password reset link generated', {
      action: 'send_password_reset',
      metadata: { email, link },
    });

    // TODO: Send via email service
    // await emailService.sendPasswordResetEmail(email, link);
    
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      // Don't reveal that user doesn't exist
      return;
    }
    
    logger.error('Failed to send password reset email', {
      action: 'send_password_reset',
      metadata: { error: error.message, email },
    });
    throw error;
  }
}

/**
 * Update user password
 */
export async function updateUserPassword(
  uid: string,
  newPassword: string
): Promise<void> {
  try {
    // Update Firebase Auth password
    await adminAuth.updateUser(uid, {
      password: newPassword,
    });

    // Update hashed password in Firestore
    const hashedPassword = await hashPassword(newPassword);
    await adminDb.collection('users').doc(uid).update({
      password: hashedPassword,
      updatedAt: new Date().toISOString(),
      passwordChangedAt: new Date().toISOString(),
    });

    logAuthEvent('password_updated', uid, undefined, true);
  } catch (error: any) {
    logger.error('Failed to update user password', {
      action: 'update_password',
      metadata: { error: error.message, uid },
    });
    throw error;
  }
}

/**
 * Get Firebase user with profile data
 */
export async function getFirebaseUserWithProfile(uid: string): Promise<any | null> {
  try {
    const [userRecord, userDoc] = await Promise.all([
      adminAuth.getUser(uid),
      adminDb.collection('users').doc(uid).get(),
    ]);

    if (!userDoc.exists) {
      return null;
    }

    const userData = userDoc.data() as UserProfileData;

    return {
      id: userRecord.uid,
      email: userRecord.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      role: userData.role,
      emailVerified: userRecord.emailVerified,
      isActive: userData.isActive,
      createdAt: userData.createdAt,
      updatedAt: userData.updatedAt,
    };
  } catch (error: any) {
    if (error.code === 'auth/user-not-found') {
      return null;
    }
    
    logger.error('Failed to get Firebase user with profile', {
      action: 'get_user_profile',
      metadata: { error: error.message, uid },
    });
    throw error;
  }
}

/**
 * Create custom token for user (for client-side auth)
 */
export async function createCustomToken(uid: string): Promise<string> {
  try {
    return await adminAuth.createCustomToken(uid);
  } catch (error: any) {
    logger.error('Failed to create custom token', {
      action: 'create_custom_token',
      metadata: { error: error.message, uid },
    });
    throw error;
  }
}