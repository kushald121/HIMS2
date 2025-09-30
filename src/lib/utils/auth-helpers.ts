// lib/utils/auth-helpers.ts
import { NextRequest } from 'next/server';
import { verifyToken, TokenPayload } from './jwt';
import { adminDb } from '@/lib/firebase/admin';

export async function getAuthUser(request: NextRequest): Promise<TokenPayload | null> {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;
  
  return await verifyToken(token);
}

export async function requireAuth(request: NextRequest): Promise<TokenPayload> {
  const user = await getAuthUser(request);
  if (!user) {
    throw new Error('Authentication required');
  }
  return user;
}

export async function requireRole(
  request: NextRequest, 
  allowedRoles: string[]
): Promise<TokenPayload> {
  const user = await requireAuth(request);
  
  if (!allowedRoles.includes(user.role)) {
    throw new Error('Insufficient permissions');
  }
  
  return user;
}

export async function getUserFromDatabase(userId: string) {
  try {
    const userDoc = await adminDb.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return null;
    }
    
    const userData = userDoc.data();
    return {
      id: userDoc.id,
      ...userData,
    };
  } catch (error) {
    console.error('Error fetching user from database:', error);
    return null;
  }
}

export function sanitizeUser(user: any) {
  const { password, ...sanitizedUser } = user;
  return sanitizedUser;
}

export function generateSecurePassword(): string {
  const length = 12;
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  
  return password;
}

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function isStrongPassword(password: string): boolean {
  // At least 8 characters, one uppercase, one lowercase, one number
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password);
}

export const PERMISSIONS = {
  // System administration
  MANAGE_USERS: 'manage_users',
  MANAGE_SYSTEM: 'manage_system',
  VIEW_AUDIT_LOGS: 'view_audit_logs',
  
  // Patient management
  CREATE_PATIENT: 'create_patient',
  VIEW_PATIENT: 'view_patient',
  UPDATE_PATIENT: 'update_patient',
  DELETE_PATIENT: 'delete_patient',
  
  // Medical records
  CREATE_MEDICAL_RECORD: 'create_medical_record',
  VIEW_MEDICAL_RECORD: 'view_medical_record',
  UPDATE_MEDICAL_RECORD: 'update_medical_record',
  DELETE_MEDICAL_RECORD: 'delete_medical_record',
  
  // Appointments
  CREATE_APPOINTMENT: 'create_appointment',
  VIEW_APPOINTMENT: 'view_appointment',
  UPDATE_APPOINTMENT: 'update_appointment',
  DELETE_APPOINTMENT: 'delete_appointment',
  
  // Billing
  CREATE_INVOICE: 'create_invoice',
  VIEW_INVOICE: 'view_invoice',
  UPDATE_INVOICE: 'update_invoice',
  DELETE_INVOICE: 'delete_invoice',
} as const;

export const ROLE_PERMISSIONS = {
  admin: Object.values(PERMISSIONS),
  doctor: [
    PERMISSIONS.VIEW_PATIENT,
    PERMISSIONS.UPDATE_PATIENT,
    PERMISSIONS.CREATE_MEDICAL_RECORD,
    PERMISSIONS.VIEW_MEDICAL_RECORD,
    PERMISSIONS.UPDATE_MEDICAL_RECORD,
    PERMISSIONS.VIEW_APPOINTMENT,
    PERMISSIONS.UPDATE_APPOINTMENT,
  ],
  nurse: [
    PERMISSIONS.VIEW_PATIENT,
    PERMISSIONS.UPDATE_PATIENT,
    PERMISSIONS.VIEW_MEDICAL_RECORD,
    PERMISSIONS.VIEW_APPOINTMENT,
    PERMISSIONS.UPDATE_APPOINTMENT,
  ],
  receptionist: [
    PERMISSIONS.CREATE_PATIENT,
    PERMISSIONS.VIEW_PATIENT,
    PERMISSIONS.UPDATE_PATIENT,
    PERMISSIONS.CREATE_APPOINTMENT,
    PERMISSIONS.VIEW_APPOINTMENT,
    PERMISSIONS.UPDATE_APPOINTMENT,
    PERMISSIONS.DELETE_APPOINTMENT,
    PERMISSIONS.CREATE_INVOICE,
    PERMISSIONS.VIEW_INVOICE,
    PERMISSIONS.UPDATE_INVOICE,
  ],
  patient: [
    PERMISSIONS.VIEW_PATIENT, // Own records only
    PERMISSIONS.VIEW_MEDICAL_RECORD, // Own records only
    PERMISSIONS.VIEW_APPOINTMENT, // Own appointments only
  ],
};

export function hasPermission(userRole: string, permission: string): boolean {
  const rolePermissions = ROLE_PERMISSIONS[userRole as keyof typeof ROLE_PERMISSIONS];
  return rolePermissions ? rolePermissions.includes(permission as any) : false;
}

export function checkPermission(userRole: string, permission: string): void {
  if (!hasPermission(userRole, permission)) {
    throw new Error(`Permission denied: ${permission}`);
  }
}