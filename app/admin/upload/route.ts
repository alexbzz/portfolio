import { isAdmin, requireGateway } from "@/lib/auth";
import { saveImage } from "@/lib/images";
import { jsonError as error, readLimited, sameOrigin } from "@/lib/request";

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  await requireGateway();
  if (!sameOrigin(request)) return error("Requête refusée.", 403);
  if (!(await isAdmin())) return error("Ta session a expiré. Reconnecte-toi dans un autre onglet, puis réessaie.", 401);

  const data = await readLimited(request.body, MAX_BYTES);
  if (!data) return error("Image trop lourde : 8 Mo maximum.", 413);
  const src = await saveImage(data);
  return src ? Response.json({ src }) : error("Fichier refusé : il faut une image JPEG, PNG ou WebP valide.", 415);
}
