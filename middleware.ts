// middleware.ts
import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/utils/jwt';

// Routes that require authentication
const protectedRoutes = [
  '/dashboard',
  '/profile',
  '/admin',
  '/patient',
  '/doctor',
  '/nurse',
  '/receptionist',
];

// Routes that are only for unauthenticated users
const authRoutes = ['/login', '/register'];

// Admin-only routes
const adminRoutes = ['/admin'];

// Doctor/Admin routes
const doctorRoutes = ['/doctor'];

// Nurse/Doctor/Admin routes
const nurseRoutes = ['/nurse'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Get token from cookies
  const token = request.cookies.get('auth-token')?.value;
  
  // Verify token and get user data
  let user = null;
  if (token) {
    user = await verifyToken(token);
  }

  // Check if route requires authentication
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  );
  
  const isAuthRoute = authRoutes.some(route => 
    pathname.startsWith(route)
  );

  // Redirect to login if accessing protected route without valid token
  if (isProtectedRoute && !user) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Redirect to dashboard if accessing auth routes while logged in
  if (isAuthRoute && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Role-based access control
  if (user && isProtectedRoute) {
    const userRole = user.role;

    // Admin route access
    if (adminRoutes.some(route => pathname.startsWith(route)) && userRole !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Doctor route access
    if (doctorRoutes.some(route => pathname.startsWith(route)) && 
        !['admin', 'doctor'].includes(userRole)) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Nurse route access
    if (nurseRoutes.some(route => pathname.startsWith(route)) && 
        !['admin', 'doctor', 'nurse'].includes(userRole)) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  // Add user info to headers for use in components
  const response = NextResponse.next();
  
  if (user) {
    response.headers.set('x-user-id', user.userId);
    response.headers.set('x-user-role', user.role);
    response.headers.set('x-user-email', user.email);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!api|_next/static|_next/image|favicon.ico|public).*)',
  ],
};