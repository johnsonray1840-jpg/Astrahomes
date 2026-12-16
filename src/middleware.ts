import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

const ADMIN_SESSION_COOKIE = 'astra_admin_session';
const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/recover', '/admin/setup'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminPage = pathname.startsWith('/admin');
  const isAdminApi = pathname.startsWith('/api/admin');
  const isPublicAdminAuthPage = PUBLIC_ADMIN_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  const isPublicAuthApi = pathname.startsWith('/api/admin/auth');

  if (!isAdminPage && !isAdminApi) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const isTestBootstrap = process.env.ASTRA_TEST_BOOTSTRAP === '1';
  const supabaseUrl = isTestBootstrap ? undefined : process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = isTestBootstrap
    ? undefined
    : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (supabaseUrl && supabaseAnonKey) {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({
            request,
          });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user && !isPublicAdminAuthPage && !isPublicAuthApi) {
      if (isAdminApi) {
        return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
      }
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    return response;
  }

  // Local Embedded PostgreSQL Mode: require presence of signed HTTP-only session cookie
  // (full cryptographic HMAC + active profile verification executes in Node server runtime)
  const sessionCookie = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!sessionCookie && !isPublicAdminAuthPage && !isPublicAuthApi) {
    if (isAdminApi) {
      return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });
    }
    const loginUrl = new URL('/admin/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
