import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
import sharp from "sharp";
import { contentRoot } from "./content";

// Un seul CV, rangé avec le contenu (volume modifiable en conteneur). Le PDF reste disponible au
// téléchargement sur /cv.pdf ; la page /cv affiche ses pages converties en images à l'envoi, ce qui
// marche dans tous les navigateurs, mobiles compris, sans dépendre d'un lecteur PDF.
const pdfFile = path.join(contentRoot, "cv.pdf");
const pagesDir = path.join(contentRoot, "cv");

export const CV_MAX_BYTES = 10 * 1024 * 1024;
export const CV_MAX_PAGES = 5;
export const CV_PAGE_NAME = /^page-(\d{1,2})-(\d{1,4})x(\d{1,4})\.webp$/;

const run = promisify(execFile);

// Contenus actifs qu'un CV n'a aucune raison de porter. Le test ne voit pas l'intérieur des flux
// compressés : il écarte les cas courants, la conversion en images fait le reste pour l'affichage.
const ACTIVE = ["/JavaScript", "/JS ", "/JS(", "/JS<", "/Launch", "/EmbeddedFile", "/RichMedia", "/XFA"];

export type CvCheck = "ok" | "not-pdf" | "active";

// Le type annoncé par le navigateur ne compte pas : on lit le contenu.
export function checkCv(b: Buffer): CvCheck {
  if (b.length < 64 || b.toString("latin1", 0, 5) !== "%PDF-") return "not-pdf";
  if (!b.toString("latin1", Math.max(0, b.length - 2048)).includes("%%EOF")) return "not-pdf";
  const text = b.toString("latin1");
  return ACTIVE.some((k) => text.includes(k)) ? "active" : "ok";
}

// Convertit les premières pages avec pdftoppm (Poppler), sans shell, avec un délai maximum,
// puis réencode chaque page en WebP. Renvoie null si le PDF est illisible.
async function renderPages(pdf: Buffer, outDir: string): Promise<number | null> {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "cv-"));
  try {
    const input = path.join(work, "cv.pdf");
    fs.writeFileSync(input, pdf);
    await run("pdftoppm", ["-r", "200", "-f", "1", "-l", String(CV_MAX_PAGES), "-png", input, path.join(work, "p")], {
      timeout: 60_000,
      maxBuffer: 1024 * 1024,
    });
    const pngs = fs.readdirSync(work)
      .map((f) => ({ f, n: Number(f.match(/^p-(\d+)\.png$/)?.[1]) }))
      .filter((p) => p.n > 0)
      .sort((a, b) => a.n - b.n);
    if (pngs.length === 0) return null;
    for (const [i, { f }] of pngs.entries()) {
      const out = await sharp(path.join(work, f), { limitInputPixels: 50_000_000 })
        .resize({ width: 1700, withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer({ resolveWithObject: true });
      fs.writeFileSync(path.join(outDir, `page-${i + 1}-${out.info.width}x${out.info.height}.webp`), out.data);
    }
    return pngs.length;
  } catch {
    return null;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

// Prépare les nouvelles pages à côté, puis remplace l'ancien CV d'un coup.
export async function saveCv(data: Buffer): Promise<number | null> {
  fs.mkdirSync(contentRoot, { recursive: true });
  const staging = `${pagesDir}.${randomUUID()}.tmp`;
  fs.mkdirSync(staging);
  const pages = await renderPages(data, staging);
  if (!pages) {
    fs.rmSync(staging, { recursive: true, force: true });
    return null;
  }
  const old = `${pagesDir}.${randomUUID()}.old`;
  if (fs.existsSync(pagesDir)) fs.renameSync(pagesDir, old);
  fs.renameSync(staging, pagesDir);
  fs.rmSync(old, { recursive: true, force: true });

  const tmp = `${pdfFile}.${randomUUID()}.tmp`;
  fs.writeFileSync(tmp, data, { flag: "wx" });
  fs.renameSync(tmp, pdfFile);
  return pages;
}

export function readCv(): Buffer | null {
  try {
    return fs.readFileSync(pdfFile);
  } catch {
    return null;
  }
}

export const hasCv = () => fs.existsSync(pdfFile);

// Noms des pages, dans l'ordre.
export function cvPages(): string[] {
  try {
    return fs.readdirSync(pagesDir)
      .filter((f) => CV_PAGE_NAME.test(f))
      .sort((a, b) => Number(a.match(CV_PAGE_NAME)![1]) - Number(b.match(CV_PAGE_NAME)![1]));
  } catch {
    return [];
  }
}

export function readCvPage(name: string): Buffer | null {
  if (!CV_PAGE_NAME.test(name)) return null;
  try {
    return fs.readFileSync(path.join(pagesDir, name));
  } catch {
    return null;
  }
}

export function removeCv() {
  fs.rmSync(pdfFile, { force: true });
  fs.rmSync(pagesDir, { recursive: true, force: true });
}
