import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { PostForm } from "./form";

export const metadata: Metadata = { title: "Nouvel article" };

export default async function NewPost() {
  await requireAdmin();
  const date = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }); // AAAA-MM-JJ
  return (
    <>
      <h1 className="page-title">Nouvel article</h1>
      <p className="toolbar"><Link href="/admin">Retour à l'administration</Link></p>
      <PostForm post={{ slug: "", title: "", date, summary: "", draft: true, body: "" }} />
    </>
  );
}
