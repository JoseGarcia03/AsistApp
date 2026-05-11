import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Rutas públicas: accesibles sin sesión.
 * Si un usuario YA autenticado entra a alguna de estas, lo mandamos al dashboard.
 */
const PUBLIC_ROUTES = [
  "/login",
  "/forgot-password",
  "/reset-password",
  "/registro",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Detectar si hay sesión (solo lee la cookie, no toca BD)
  const sessionCookie = getSessionCookie(request, {
    cookiePrefix: "asistapp",
  });
  const hasSession = Boolean(sessionCookie);

  const isPublicRoute = PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  // 2. Usuario autenticado intentando entrar a ruta pública → al dashboard
  if (hasSession && isPublicRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // 3. Usuario NO autenticado intentando entrar a ruta protegida → al login
  if (!hasSession && !isPublicRoute) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // 4. Todo lo demás continúa normal
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)",
  ],
};
