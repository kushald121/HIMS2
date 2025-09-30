# HIMS Authentication API Documentation

## Overview

This document describes the authentication and user management API for the Hospital Information Management System (HIMS). The API is built with Next.js 13+ App Router and uses Firebase Firestore as the database.

## Base URL

```
http://localhost:3000/api
```

## Authentication

The API uses JWT tokens stored in HTTP-only cookies for authentication. Include credentials in all requests.

## Rate Limiting

- Authentication endpoints: 5 attempts per 15 minutes per IP
- General API endpoints: 100 requests per minute per IP
- Strict endpoints: 10 requests per minute per IP/user

## Error Response Format

```json
{
  "success": false,
  "message": "Error description",
  "errorCode": "ERROR_CODE",
  "errors": {} // Validation errors if applicable
}
```

## Success Response Format

```json
{
  "success": true,
  "data": {}, // Response data
  "message": "Success message" // Optional
}
```

---

## Authentication Endpoints

### POST /api/auth/register

Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "confirmPassword": "SecurePassword123!",
  "firstName": "John",
  "lastName": "Doe",
  "role": "doctor" // admin, doctor, nurse, receptionist, patient
}
```

**Response (201):**
```json
{
  "success": true,
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "doctor"
  },
  "message": "User registered successfully"
}
```

**Error Responses:**
- `400` - Validation errors or email already exists
- `429` - Rate limit exceeded
- `500` - Internal server error

---

### POST /api/auth/login

Authenticate user and create session.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "doctor"
  },
  "message": "Login successful"
}
```

**Error Responses:**
- `401` - Invalid credentials
- `429` - Rate limit exceeded
- `500` - Internal server error

---

### POST /api/auth/logout

End user session.

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### GET /api/auth/me

Get current user information.

**Response (200):**
```json
{
  "success": true,
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "doctor",
    "isActive": true,
    "emailVerified": false,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Error Responses:**
- `401` - Not authenticated
- `404` - User not found
- `500` - Internal server error

---

### POST /api/auth/change-password

Change user password (requires authentication).

**Request Body:**
```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewPassword123!",
  "confirmPassword": "NewPassword123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

**Error Responses:**
- `401` - Current password incorrect or not authenticated
- `400` - Validation errors
- `429` - Rate limit exceeded
- `500` - Internal server error

---

### POST /api/auth/reset-password

Reset user password (admin feature).

**Request Body:**
```json
{
  "email": "user@example.com",
  "newPassword": "NewPassword123!", // Optional
  "generatePassword": true // Optional, generates secure password
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Password reset successful",
  "temporaryPassword": "GeneratedPassword123!", // Only if generatePassword: true
  "warning": "This is a temporary password. Please change it immediately after login."
}
```

**Error Responses:**
- `400` - Validation errors
- `429` - Rate limit exceeded
- `500` - Internal server error

---

## User Management Endpoints

### GET /api/users

List all users (Admin only).

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10, max: 100)
- `role` - Filter by role
- `search` - Search in name/email
- `isActive` - Filter by active status (true/false)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "user-id",
        "email": "user@example.com",
        "firstName": "John",
        "lastName": "Doe",
        "role": "doctor",
        "isActive": true,
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "totalCount": 25,
      "totalPages": 3,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

**Error Responses:**
- `401` - Not authenticated
- `403` - Access denied (admin only)
- `429` - Rate limit exceeded
- `500` - Internal server error

---

### GET /api/users/[id]

Get user by ID.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "doctor",
      "isActive": true,
      "emailVerified": false,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

**Error Responses:**
- `401` - Not authenticated
- `403` - Access denied
- `404` - User not found
- `429` - Rate limit exceeded
- `500` - Internal server error

---

### PUT /api/users/[id]

Update user (Admin only).

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "newemail@example.com",
  "role": "doctor",
  "isActive": true
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-id",
      "email": "newemail@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "doctor",
      "isActive": true,
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

**Error Responses:**
- `401` - Not authenticated
- `403` - Access denied (admin only)
- `404` - User not found
- `429` - Rate limit exceeded
- `500` - Internal server error

---

### DELETE /api/users/[id]

Deactivate user (Admin only). This performs a soft delete.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "User deactivated successfully"
  }
}
```

**Error Responses:**
- `400` - Cannot delete own account
- `401` - Not authenticated
- `403` - Access denied (admin only)
- `404` - User not found
- `429` - Rate limit exceeded
- `500` - Internal server error

---

## User Roles and Permissions

### Roles

1. **admin** - Full system access
2. **doctor** - Medical records, patient management
3. **nurse** - Patient care, limited medical records
4. **receptionist** - Appointments, billing, patient registration
5. **patient** - Own records only

### Permissions Matrix

| Permission | Admin | Doctor | Nurse | Receptionist | Patient |
|------------|-------|--------|-------|--------------|---------|
| Manage Users | ✅ | ❌ | ❌ | ❌ | ❌ |
| View All Patients | ✅ | ✅ | ✅ | ✅ | ❌ |
| Create Medical Records | ✅ | ✅ | ❌ | ❌ | ❌ |
| View Medical Records | ✅ | ✅ | ✅ | ❌ | ✅* |
| Manage Appointments | ✅ | ✅ | ✅ | ✅ | ✅* |
| Billing | ✅ | ❌ | ❌ | ✅ | ✅* |

*\* Own records only*

---

## Database Setup

### Environment Variables

Create a `.env.local` file with the following variables:

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your-firebase-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id

# Firebase Admin SDK
FIREBASE_ADMIN_KEY={"type":"service_account",...}

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Application URLs
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret-key
```

### Initialize Database

```bash
# Install dependencies
npm install

# Initialize database with seed data
npm run db:init

# Clean up old records (optional)
npm run db:cleanup

# Reset entire database (DANGER!)
npm run db:reset
```

### Seed Users

The initialization script creates the following test users:

| Email | Password | Role |
|-------|----------|------|
| admin@hims.com | Admin123! | admin |
| dr.smith@hims.com | Doctor123! | doctor |
| nurse.jones@hims.com | Nurse123! | nurse |
| reception@hims.com | Reception123! | receptionist |
| patient@example.com | Patient123! | patient |

⚠️ **Change these passwords in production!**

---

## Security Features

### Authentication
- JWT tokens with secure HTTP-only cookies
- Password hashing using Node.js crypto.scrypt
- Strong password requirements
- Account lockout after failed attempts

### Authorization
- Role-based access control (RBAC)
- Route-level middleware protection
- API endpoint permission checks
- Resource-level access controls

### Rate Limiting
- IP-based rate limiting
- Different limits for different endpoint types
- Automatic cleanup of old rate limit data

### Logging & Auditing
- Comprehensive audit logging
- Authentication event tracking
- API request logging
- Error tracking and monitoring

### Data Protection
- Password fields excluded from API responses
- Soft deletes for user accounts
- Data sanitization utilities
- Input validation with Zod schemas

---

## Development

### Running the Application

```bash
# Development mode
npm run dev

# Production build
npm run build
npm start

# Linting
npm run lint
```

### API Testing

You can test the API using curl, Postman, or any HTTP client:

```bash
# Register a new user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123!",
    "confirmPassword": "TestPassword123!",
    "firstName": "Test",
    "lastName": "User",
    "role": "patient"
  }'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "test@example.com",
    "password": "TestPassword123!"
  }'

# Get current user (requires cookies from login)
curl -X GET http://localhost:3000/api/auth/me \
  -b cookies.txt
```

---

## Production Deployment

### Security Checklist

- [ ] Change all default passwords
- [ ] Set strong JWT_SECRET
- [ ] Configure proper CORS settings
- [ ] Enable HTTPS
- [ ] Set secure cookie flags
- [ ] Configure rate limiting
- [ ] Set up monitoring and alerting
- [ ] Regular security audits
- [ ] Database backups
- [ ] Log rotation and retention

### Environment Configuration

Make sure to set all environment variables in your production environment and never commit `.env.local` to version control.

---

## Support

For questions or issues with the authentication system, please check the logs or contact the development team.