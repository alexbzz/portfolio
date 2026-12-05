import { z } from "zod";

const line = (max = 200) => z.string().trim().max(max);
const required = (max = 200) => line(max).min(1, "champ obligatoire");
const list = z.array(required(80)).max(40);

const entry = z.object({
  period: line(),
  title: required(),
  place: line(),
  detail: line(2000),
});

// Nom généré par lib/images.ts : empreinte et dimensions
export const IMAGE_NAME = /^[a-f0-9]{32}-\d{1,4}x\d{1,4}\.webp$/;
const image = z.string().refine((s) => s === "" || (s.startsWith("/images/") && IMAGE_NAME.test(s.slice(8))), "image invalide").default("");
const imageAlt = line(300).default("");

// Lien facultatif : https, adresse email ou page du site
const bannerHref = line(500).regex(/^$|^https:\/\/|^mailto:|^\/(?![\\/])/, "le lien doit commencer par https://, mailto: ou /");

export const siteSchema = z.object({
  name: required(),
  role: required(),
  tagline: line(1000),
  banner: z.object({ text: line(200), href: bannerHref, image, imageAlt })
    .default({ text: "", href: "", image: "", imageAlt: "" }),
  email: z.email("adresse email invalide"),
  links: z.array(z.object({
    label: required(),
    href: z.url({ protocol: /^https$/, error: "le lien doit commencer par https://" }),
  })).max(20),
  skills: z.array(z.object({ group: required(), items: list })).max(30),
  projects: z.array(z.object({
    title: required(),
    summary: line(2000),
    tags: list,
    featured: z.boolean(),
    status: line(80),
    image,
    imageAlt,
  })).max(100),
  cv: z.object({ education: z.array(entry).max(50), experience: z.array(entry).max(50) }),
});

export type Site = z.infer<typeof siteSchema>;
export type Entry = z.infer<typeof entry>;

export const slugSchema = z.string().max(80).regex(/^[a-z0-9-]+$/, "identifiant invalide");

export const postSchema = z.object({
  title: required(),
  date: z.iso.date("date invalide"),
  summary: line(500),
  draft: z.boolean(),
  body: z.string().max(200_000, "article trop long"),
});

export type PostInput = z.infer<typeof postSchema>;

const LABELS: Record<string, string> = {
  image: "Image", imageAlt: "Description de l'image", banner: "Bannière", text: "Texte",
  name: "Nom", role: "Rôle", tagline: "Texte d'accueil", email: "Email", links: "Liens", label: "Nom du lien",
  href: "Adresse", skills: "Compétences", group: "Groupe", items: "Éléments", projects: "Projets", title: "Titre",
  summary: "Résumé", tags: "Technologies", status: "Statut", education: "Formation", experience: "Expérience",
  period: "Période", place: "Lieu", detail: "Détail", date: "Date", body: "Texte",
};

// Première erreur, lisible : "Projets 2, Titre : champ obligatoire"
export function firstError(error: z.ZodError): string {
  const { path, message } = error.issues[0];
  const where = path
    .filter((p) => p !== "cv")
    .map((p) => (typeof p === "number" ? ` ${p + 1}` : `, ${LABELS[String(p)] ?? String(p)}`))
    .join("")
    .replace(/^, /, "");
  return where ? `${where} : ${message}` : message;
}
