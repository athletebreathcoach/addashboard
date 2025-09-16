import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Define protected API routes that require authentication
const protectedApiRoutes = [
  '/api/stripe',
  '/api/subscriptions',
  '/api/customers',
  '/api/products',
  '/api/prices',
  '/api/fees',
  '/api/charges',
  '/api/balance',
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if this is a protected API route
  const isProtectedRoute = protectedApiRoutes.some(route => pathname.startsWith(route));

  if (isProtectedRoute) {
    // Check for auth session cookie
    const authSession = request.cookies.get('auth-session');

    if (!authSession) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Validate session token
    try {
      const decoded = Buffer.from(authSession.value, 'base64').toString('utf-8');
      const [username, timestamp] = decoded.split(':');
      
      // Check if session is not too old (7 days)
      const sessionAge = Date.now() - parseInt(timestamp);
      const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
      
      if (sessionAge > maxAge) {
        return NextResponse.json(
          { error: 'Session expired' },
          { status: 401 }
        );
      }
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid session' },
        { status: 401 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
};
