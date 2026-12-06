import { getSite, slugify } from "@/lib/content";
import { readCv } from "@/lib/cv";

export const dynamic = "force-dynamic";

// CSP réduite à l'interdiction d'intégration : celle des pages gênerait le lecteur PDF du navigateur.
export function GET() {
  const data = readCv();
  if (!data) return new Response(null, { status: 404 });
  const name = slugify(getSite().name) || "cv";
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="cv-${name}.pdf"`,
      "Content-Security-Policy": "frame-ancestors 'none'",
      "Cache-Control": "no-cache",
    },
  });
}
