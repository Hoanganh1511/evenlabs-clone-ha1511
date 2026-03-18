import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const PUBLIC_ROUTES = ['/', '/login', '/register']
const AUTH_ONLY_REDIRECTS = ['/login', '/register'] // redirect to /generate if already logged in

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const session = request.cookies.get('better-auth.session_token')

  if (!session && !PUBLIC_ROUTES.includes(pathname)) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (session && AUTH_ONLY_REDIRECTS.includes(pathname)) {
    return NextResponse.redirect(new URL('/generate', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
