import { NextResponse, type NextRequest } from "next/server";

// CSP avec un nonce différent à chaque requête. L'authentification n'est volontairement pas
// faite ici : elle est vérifiée dans chaque page et chaque action admin.
export function middleware(request: NextRequest) {
  if (process.env.NODE_ENV !== "production") return NextResponse.next();

  const nonce = btoa(crypto.randomUUID());
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp); // Next y lit le nonce pour ses scripts
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

// cv.pdf a sa propre CSP (app/cv.pdf/route.ts) : celle des pages gênerait le lecteur PDF du navigateur.
export const config = { matcher: "/((?!_next/static|cv\\.pdf).*)" };
