import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";
import { contentRoot } from "./content";
import { IMAGE_NAME } from "./schema";

const dir = path.join(contentRoot, "images");
const DAY = 24 * 60 * 60 * 1000;

sharp.cache(false);
sharp.concurrency(1);

// Le type annoncé par le navigateur ne compte pas : on lit les premiers octets.
function isAllowed(b: Buffer): boolean {
  return (
    b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) || // JPEG
    b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) || // PNG
    (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP")
  );
}

// Réencode l'image : les métadonnées (GPS compris) et tout contenu ajouté au fichier disparaissent.
export async function saveImage(input: Buffer): Promise<string | null> {
  if (!isAllowed(input)) return null;
  let out: { data: Buffer; info: OutputInfo };
  try {
    out = await sharp(input, { limitInputPixels: 50_000_000 })
      .rotate() // applique l'orientation EXIF avant de la supprimer
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
  } catch {
    return null;
  }
  const hash = createHash("sha256").update(out.data).digest("hex").slice(0, 32);
  const name = `${hash}-${out.info.width}x${out.info.height}.webp`;
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, `${randomUUID()}.tmp`);
  fs.writeFileSync(tmp, out.data, { flag: "wx" });
  fs.renameSync(tmp, path.join(dir, name));
  return `/images/${name}`;
}

export function readImage(name: string): Buffer | null {
  if (!IMAGE_NAME.test(name)) return null;
  try {
    return fs.readFileSync(path.join(dir, name));
  } catch {
    return null;
  }
}

// Supprime les images que plus aucun contenu ne cite. Délai d'un jour, pour épargner
// celles d'un article en cours d'écriture.
export function cleanImages() {
  if (!fs.existsSync(dir)) return;
  const posts = path.join(contentRoot, "posts");
  const used = [path.join(contentRoot, "site.json"), ...fs.readdirSync(posts).map((f) => path.join(posts, f))]
    .map((f) => fs.readFileSync(f, "utf8"))
    .join("\n");
  for (const name of fs.readdirSync(dir)) {
    if (!IMAGE_NAME.test(name) || used.includes(name)) continue;
    const file = path.join(dir, name);
    if (Date.now() - fs.statSync(file).mtimeMs > DAY) fs.rmSync(file, { force: true });
  }
}
