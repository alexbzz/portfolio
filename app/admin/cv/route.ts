import { isAdmin, requireGateway } from "@/lib/auth";
import { CV_MAX_BYTES, checkCv, removeCv, saveCv } from "@/lib/cv";
import { jsonError as error, readLimited, sameOrigin } from "@/lib/request";

const EXPIRED = "Ta session a expiré. Reconnecte-toi dans un autre onglet, puis réessaie.";

async function allowed(request: Request): Promise<Response | null> {
  await requireGateway();
  if (!sameOrigin(request)) return error("Requête refusée.", 403);
  if (!(await isAdmin())) return error(EXPIRED, 401);
  return null;
}

export async function POST(request: Request) {
  const refused = await allowed(request);
  if (refused) return refused;

  const data = await readLimited(request.body, CV_MAX_BYTES);
  if (!data) return error("Fichier trop lourd : 10 Mo maximum.", 413);
  const check = checkCv(data);
  if (check === "not-pdf") return error("Fichier refusé : il faut un PDF complet.", 415);
  if (check === "active") return error("PDF refusé : il contient du JavaScript, une pièce jointe ou une action. Réexporte-le depuis ton traitement de texte.", 415);
  const pages = await saveCv(data);
  if (!pages) return error("PDF illisible : réexporte-le depuis ton traitement de texte.", 422);
  return Response.json({ ok: true, pages });
}

export async function DELETE(request: Request) {
  const refused = await allowed(request);
  if (refused) return refused;
  removeCv();
  return Response.json({ ok: true });
}
