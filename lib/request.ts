// Outils communs aux routes d'envoi de fichiers de l'administration.

// Lecture limitée : on s'arrête dès que la taille est dépassée, sans croire Content-Length.
export async function readLimited(body: ReadableStream<Uint8Array> | null, maxBytes: number): Promise<Buffer | null> {
  if (!body) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size > maxBytes) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export function sameOrigin(request: Request): boolean {
  try {
    return new URL(request.headers.get("origin") ?? "").host === request.headers.get("host");
  } catch {
    return false;
  }
}

export const jsonError = (message: string, status: number) => Response.json({ error: message }, { status });
