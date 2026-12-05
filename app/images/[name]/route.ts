import { readImage } from "@/lib/images";

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const data = readImage((await params).name);
  if (!data) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=86400" },
  });
}
