import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import matter from "gray-matter";
import { siteSchema, slugSchema, type PostInput, type Site } from "./schema";

export const contentRoot = process.env.CONTENT_DIR ?? path.join(process.cwd(), "content");
const siteFile = path.join(contentRoot, "site.json");
const postsDir = path.join(contentRoot, "posts");

export type Post = PostInput & { slug: string };

// Écrit à côté puis renomme : jamais de fichier à moitié écrit.
function writeAtomic(file: string, text: string) {
  const tmp = `${file}.${randomUUID()}.tmp`;
  fs.writeFileSync(tmp, text, { flag: "wx" });
  fs.renameSync(tmp, file);
}

export function getSite(): Site {
  return siteSchema.parse(JSON.parse(fs.readFileSync(siteFile, "utf8")));
}

export function writeSite(site: Site) {
  writeAtomic(siteFile, JSON.stringify(site, null, 2) + "\n");
}

// gray-matter évalue le JavaScript des en-têtes "---js" : on n'accepte que le YAML.
const refuse = () => { throw new Error("En-tête d'article : seul le YAML est accepté"); };
const engines = { javascript: refuse, js: refuse, json: refuse };

// YAML convertit une date sans guillemets en objet Date.
const isoDate = (d: unknown) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d ?? ""));

const validSlug = (slug: string) => slugSchema.safeParse(slug).success;

function postFile(slug: string): string {
  if (!validSlug(slug)) throw new Error("Identifiant d'article invalide");
  return path.join(postsDir, `${slug}.md`);
}

// Brouillons compris : réservé à l'administration.
export function getAnyPost(slug: string): Post | null {
  if (!validSlug(slug) || !fs.existsSync(postFile(slug))) return null;
  const { data, content } = matter(fs.readFileSync(postFile(slug), "utf8"), { engines });
  return {
    slug,
    title: String(data.title ?? slug),
    date: isoDate(data.date),
    summary: String(data.summary ?? ""),
    draft: data.draft === true,
    body: content.replace(/^\n+/, ""),
  };
}

export function getAllPosts(): Post[] {
  return fs.readdirSync(postsDir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => getAnyPost(f.slice(0, -3)))
    .filter((p): p is Post => p !== null)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const getPosts = () => getAllPosts().filter((p) => !p.draft);

export function getPost(slug: string): Post | null {
  const post = getAnyPost(slug);
  return post && !post.draft ? post : null;
}

export function writePost({ slug, title, date, summary, draft, body }: Post) {
  // Une chaîne JSON est une chaîne YAML valide : rien ne peut sortir de l'en-tête.
  const head = Object.entries({ title, date, summary, draft }).map(([k, v]) => `${k}: ${JSON.stringify(v)}`);
  writeAtomic(postFile(slug), `---\n${head.join("\n")}\n---\n\n${body.replace(/\r\n?/g, "\n").trim()}\n`);
}

export function removePost(slug: string) {
  fs.rmSync(postFile(slug), { force: true });
}

export function slugify(title: string): string {
  return title.toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae")
    .normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-+|-+$/g, "");
}

export function fmtDate(d: string): string {
  const date = new Date(d);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

// Texte saisi dans l'admin : une ligne vide sépare deux paragraphes.
export function paragraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}
