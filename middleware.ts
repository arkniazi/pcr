import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: '',
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  // Refresh session if expired
  const { data: { user }, error: userError } = await supabase.auth.getUser()

  // Protected routes check
  const { data: { session }, error: sessionError } = await supabase.auth.getSession()
  
  const isAuthRoute = request.nextUrl.pathname.startsWith('/login') || 
                      request.nextUrl.pathname.startsWith('/auth')
  
  const isProtectedRoute = request.nextUrl.pathname.startsWith('/dashboard') ||
                          request.nextUrl.pathname.startsWith('/reports')

  // Debug logging for auth flow
  if (isProtectedRoute || isAuthRoute) {
    console.log('=== MIDDLEWARE AUTH CHECK ===')
    console.log('Path:', request.nextUrl.pathname)
    console.log('User:', user ? { id: user.id, email: user.email } : 'null')
    console.log('Session:', session ? { expires_at: session.expires_at } : 'null')
    console.log('User error:', userError)
    console.log('Session error:', sessionError)
    console.log('Is auth route:', isAuthRoute)
    console.log('Is protected route:', isProtectedRoute)
  }

  if (!session && isProtectedRoute) {
    console.log('Redirecting to login - no session')
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (session && isAuthRoute && !request.nextUrl.pathname.startsWith('/auth/callback')) {
    console.log('Redirecting to dashboard - has session')
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}