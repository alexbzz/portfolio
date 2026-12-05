import { isAdmin, requireGateway } from "@/lib/auth";
import { saveImage } from "@/lib/images";

const MAX_BYTES = 8 * 1024 * 1024;

const error = (message: string, status: number) => Response.json({ error: message }, { status });

// Lecture limitée : on s'arrête dès que la taille est dépassée, sans croire Content-Length.
async function readLimited(body: ReadableStream<Uint8Array> | null): Promise<Buffer | null> {
  if (!body) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size > MAX_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function sameOrigin(request: Request): boolean {
  try {
    return new URL(request.headers.get("origin") ?? "").host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  await requireGateway();
  if (!sameOrigin(request)) return error("Requête refusée.", 403);
  if (!(await isAdmin())) return error("Ta session a expiré. Reconnecte-toi dans un autre onglet, puis réessaie.", 401);

  const data = await readLimited(request.body);
  if (!data) return error("Image trop lourde : 8 Mo maximum.", 413);
  const src = await saveImage(data);
  return src ? Response.json({ src }) : error("Fichier refusé : il faut une image JPEG, PNG ou WebP valide.", 415);
}
