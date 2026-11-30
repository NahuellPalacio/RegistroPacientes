// Redirección rápida a /login si no hay cookie de sesión.
// No valida la sesión (eso lo hace requireUser() en el servidor); solo evita
// renderizar páginas privadas a quien claramente no está logueado.
import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Todo excepto: login, API de auth, archivos de Next, íconos y manifest.
  matcher: [
    "/((?!login|api/auth|_next/static|_next/image|icons/|favicon.ico|icon|apple-icon|manifest.webmanifest).*)",
  ],
};
