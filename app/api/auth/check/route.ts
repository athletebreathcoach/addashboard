import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get('auth-session');

    if (!sessionToken) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    // Decode and validate the session token
    try {
      const decoded = Buffer.from(sessionToken.value, 'base64').toString('utf-8');
      const [username, timestamp] = decoded.split(':');
      
      // Check if session is not too old (7 days)
      const sessionAge = Date.now() - parseInt(timestamp);
      const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
      
      if (sessionAge > maxAge) {
        // Session expired
        await cookieStore.delete('auth-session');
        return NextResponse.json({ authenticated: false }, { status: 401 });
      }

      // Valid session
      return NextResponse.json({ authenticated: true, username });
    } catch (decodeError) {
      // Invalid token format
      await cookieStore.delete('auth-session');
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
  } catch (error) {
    console.error('Auth check error:', error);
    return NextResponse.json({ authenticated: false }, { status: 500 });
  }
}
