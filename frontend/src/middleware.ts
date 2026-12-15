import { NextResponse, type NextRequest } from 'next/server';

/**
 * Cheap first gate: dashboard URLs need a session cookie. The cookie is HttpOnly and signed by the
 * API, so the real verification (and the role check) happens in the dashboard layouts via /api/auth/me,
 * and — most importantly — again on every API call by the backend.
 */
export function middleware(request: NextRequest) {
  if (!request.cookies.has('sc_token')) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*'],
};
