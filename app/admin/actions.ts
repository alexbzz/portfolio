"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isAdmin, login, logout } from "@/lib/auth";
import { getAnyPost, removePost, slugify, writePost, writeSite } from "@/lib/content";
import { cleanImages } from "@/lib/images";
import { firstError, postSchema, siteSchema, slugSchema } from "@/lib/schema";

// Chaque action est une URL publique : elle vérifie la session et valide tout ce qu'elle reçoit.

export type FormState = { ok?: string; error?: string };

const EXPIRED = {
  error: "Ta session a expiré. Reconnecte-toi dans un autre onglet, puis enregistre à nouveau : ton texte est conservé ici.",
};

const loginSchema = z.object({ password: z.string().min(1).max(256), code: z.string().max(12) });

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const input = loginSchema.safeParse({ password: form.get("password"), code: form.get("code") });
  if (!input.success) return { error: "Identifiants refusés." };

  const result = await login(input.data.password, input.data.code.replace(/\s/g, ""));
  if (result === "ok") redirect("/admin");
  return {
    error: {
      refused: "Identifiants refusés.",
      locked: "Trop de tentatives, la connexion est bloquée temporairement.",
      unconfigured: "Le compte admin n'est pas configuré sur ce serveur.",
    }[result],
  };
}

export async function logoutAction() {
  await logout();
  redirect("/");
}

export async function savePostAction(_: FormState, form: FormData): Promise<FormState> {
  if (!(await isAdmin())) return EXPIRED;

  const input = postSchema.safeParse({
    title: form.get("title"),
    date: form.get("date"),
    summary: form.get("summary"),
    draft: form.get("draft") === "on",
    body: form.get("body"),
  });
  if (!input.success) return { error: firstError(input.error) };

  const existing = form.get("slug");
  if (existing) {
    const slug = slugSchema.safeParse(existing);
    if (!slug.success || !getAnyPost(slug.data)) return { error: "Cet article n'existe plus." };
    writePost({ ...input.data, slug: slug.data });
    cleanImages();
    return { ok: "Article enregistré." };
  }

  const slug = slugify(input.data.title);
  if (!slug) return { error: "Le titre doit contenir au moins une lettre ou un chiffre." };
  if (getAnyPost(slug)) return { error: "Un article porte déjà ce titre." };
  writePost({ ...input.data, slug });
  redirect(`/admin/article/${slug}`);
}

export async function deletePostAction(form: FormData) {
  if (!(await isAdmin())) redirect("/admin/login");
  const slug = slugSchema.safeParse(form.get("slug"));
  if (slug.success) removePost(slug.data);
  cleanImages();
  redirect("/admin");
}

export async function saveSiteAction(_: FormState, form: FormData): Promise<FormState> {
  if (!(await isAdmin())) return EXPIRED;
  let json: unknown;
  try {
    json = JSON.parse(String(form.get("site")));
  } catch {
    return { error: "Données illisibles." };
  }
  const input = siteSchema.safeParse(json);
  if (!input.success) return { error: firstError(input.error) };
  writeSite(input.data);
  cleanImages();
  return { ok: "Contenu enregistré." };
}
