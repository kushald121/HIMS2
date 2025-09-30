# HIMS Backend Authentication System

A complete, production-ready authentication and user management backend for Hospital Information Management Systems (HIMS) built with Next.js 13+ App Router, TypeScript, and Firebase Firestore.

## 🚀 Features

### Authentication & Security
- **JWT Authentication** - Secure token-based authentication with HTTP-only cookies
- **Role-Based Access Control (RBAC)** - 5 user roles with granular permissions
- **Password Security** - Secure hashing with Node.js crypto.scrypt
- **Rate Limiting** - IP-based rate limiting with configurable rules
- **Audit Logging** - Comprehensive logging of all security events
- **Middleware Protection** - Route-level authentication and authorization

### User Management
- **User Registration** - Secure user registration with validation
- **User CRUD Operations** - Complete user management API
- **Password Management** - Change password, reset password functionality
- **Soft Deletes** - User deactivation instead of hard deletion
- **User Filtering** - Search, filter, and paginate users

### Developer Experience
- **TypeScript** - Full type safety throughout the codebase
- **Zod Validation** - Runtime type checking and validation
- **Error Handling** - Standardized error responses
- **Database Scripts** - Automated database initialization and cleanup
- **API Documentation** - Comprehensive API documentation

## 📁 Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.ts           # User login
│   │   │   ├── register/route.ts        # User registration
│   │   │   ├── logout/route.ts          # User logout
│   │   │   ├── me/route.ts              # Get current user
│   │   │   ├── change-password/route.ts # Change password
│   │   │   └── reset-password/route.ts  # Reset password
│   │   └── users/
│   │       ├── route.ts                 # List users
│   │       └── [id]/route.ts            # User CRUD operations
│   ├── layout.tsx                       # Root layout
│   └── page.tsx                         # Homepage
├── lib/
│   ├── firebase/
│   │   ├── config.ts                    # Firebase client config
│   │   └── admin.ts                     # Firebase admin config
│   ├── utils/
│   │   ├── auth-helpers.ts              # Authentication utilities
│   │   ├── hash.ts                      # Password hashing
│   │   ├── jwt.ts                       # JWT token management
│   │   ├── logger.ts                    # Logging utilities
│   │   ├── rate-limit.ts                # Rate limiting
│   │   └── response.ts                  # API response helpers
│   └── validations/
│       └── auth.ts                      # Input validation schemas
├── middleware.ts                        # Route protection middleware
└── scripts/
    ├── init-database.ts                 # Database initialization
    └── cleanup-database.ts              # Database maintenance
```

## 🛠️ Installation & Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

Create a `.env.local` file in the root directory:

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your-firebase-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id

# Firebase Admin SDK Service Account Key (JSON string)
FIREBASE_ADMIN_KEY={"type":"service_account","project_id":"..."}

# JWT Secret for token signing
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Application URLs
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret-key
```

### 3. Firebase Setup

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com)
2. Enable Firestore Database
3. Generate a service account key:
   - Go to Project Settings → Service Accounts
   - Generate new private key
   - Copy the JSON content to `FIREBASE_ADMIN_KEY`
4. Get your web app config and add to environment variables

### 4. Initialize Database

```bash
# Initialize database with seed users
npm run db:init
```

This creates test users for all roles:
- **Admin**: admin@hims.com / Admin123!
- **Doctor**: dr.smith@hims.com / Doctor123!
- **Nurse**: nurse.jones@hims.com / Nurse123!
- **Receptionist**: reception@hims.com / Reception123!
- **Patient**: patient@example.com / Patient123!

### 5. Start Development Server

```bash
npm run dev
```

The API will be available at `http://localhost:3000/api`

## 🔐 User Roles & Permissions

| Role | Description | Key Permissions |
|------|-------------|-----------------|
| **admin** | System Administrator | Full system access, user management |
| **doctor** | Medical Doctor | Patient records, medical data, appointments |
| **nurse** | Nursing Staff | Patient care, limited medical records |
| **receptionist** | Front Desk | Patient registration, appointments, billing |
| **patient** | Hospital Patient | Own records and appointments only |

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/reset-password` - Reset password (admin)

### User Management
- `GET /api/users` - List users (admin only)
- `GET /api/users/[id]` - Get user by ID
- `PUT /api/users/[id]` - Update user (admin only)
- `DELETE /api/users/[id]` - Deactivate user (admin only)

## 🧪 Testing the API

### Using curl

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
    "email": "admin@hims.com",
    "password": "Admin123!"
  }'

# Get current user
curl -X GET http://localhost:3000/api/auth/me \
  -b cookies.txt

# List all users (admin only)
curl -X GET "http://localhost:3000/api/users?page=1&limit=10" \
  -b cookies.txt
```

### Using Postman/Insomnia

1. Import the API endpoints
2. Set base URL to `http://localhost:3000/api`
3. Enable cookie handling for authentication
4. Use the seed user credentials for testing

## 🛡️ Security Features

### Authentication Security
- **Secure Password Hashing**: Uses Node.js crypto.scrypt with salt
- **JWT Tokens**: Stored in HTTP-only, secure cookies
- **Strong Password Policy**: Minimum 8 characters, mixed case, numbers
- **Session Management**: Proper token expiration and refresh

### Rate Limiting
- **Auth Endpoints**: 5 attempts per 15 minutes per IP
- **API Endpoints**: 100 requests per minute per IP
- **Strict Endpoints**: 10 requests per minute for sensitive operations

### Audit & Logging
- **Authentication Events**: Login, logout, password changes
- **API Requests**: All requests logged with user context
- **Error Tracking**: Comprehensive error logging
- **Security Events**: Failed login attempts, permission denials

### Data Protection
- **Input Validation**: Zod schemas for all inputs
- **SQL Injection Protection**: Firestore NoSQL database
- **XSS Prevention**: Input sanitization
- **Data Sanitization**: Passwords excluded from responses

## 🗄️ Database Management

### Available Scripts

```bash
# Initialize database with seed data
npm run db:init

# Clean up old/inactive records
npm run db:cleanup

# Reset entire database (DANGER!)
npm run db:reset
```

### Database Schema

#### Users Collection
```typescript
{
  id: string;
  email: string;
  password: string; // hashed
  firstName: string;
  lastName: string;
  role: 'admin' | 'doctor' | 'nurse' | 'receptionist' | 'patient';
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  passwordChangedAt?: string;
  passwordResetAt?: string;
}
```

## 🚀 Production Deployment

### Security Checklist

- [ ] Change all default passwords
- [ ] Set strong `JWT_SECRET` (32+ random characters)
- [ ] Configure Firebase security rules
- [ ] Enable HTTPS only
- [ ] Set secure cookie flags
- [ ] Configure proper CORS
- [ ] Set up monitoring and alerting
- [ ] Configure log retention
- [ ] Set up automated backups
- [ ] Regular security audits

### Environment Variables

Ensure all production environment variables are set:

```env
NODE_ENV=production
JWT_SECRET=<strong-production-secret>
FIREBASE_ADMIN_KEY=<production-service-account>
NEXTAUTH_URL=https://your-domain.com
# ... other variables
```

### Deployment Platforms

This backend can be deployed to:
- **Vercel** (recommended for Next.js)
- **Netlify**
- **AWS Lambda**
- **Google Cloud Run**
- **Docker containers**

## 📊 Monitoring & Maintenance

### Health Checks
- Monitor API response times
- Track authentication success rates
- Monitor database connection health
- Track rate limit violations

### Regular Maintenance
- Run `npm run db:cleanup` monthly
- Monitor log file sizes
- Update dependencies regularly
- Review and rotate JWT secrets

### Backup Strategy
- Firestore automatic backups
- Export user data regularly
- Test backup restoration procedures

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Update documentation
6. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Documentation**: See `API-DOCUMENTATION.md` for detailed API docs
- **Issues**: Create an issue for bugs or feature requests
- **Security**: Report security issues privately to the maintainers

## 🔄 Changelog

### v1.0.0
- Initial release
- Complete authentication system
- User management API
- Role-based access control
- Rate limiting and security features
- Database initialization scripts
- Comprehensive documentation

---

**Built with ❤️ for Healthcare IT**