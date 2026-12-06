import { readCvPage } from "@/lib/cv";

// Pages du CV converties en images à l'envoi. Pas de cache long : un nouveau CV garde les mêmes noms.
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const data = readCvPage((await params).name);
  if (!data) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "no-cache" },
  });
}
