import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { requireAdmin } from "@/lib/auth";
import { getAnyPost } from "@/lib/content";
import { PostForm } from "../form";

export const metadata: Metadata = { title: "Modifier un article" };

export default async function EditPost({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const post = getAnyPost((await params).slug);
  if (!post) notFound();
  return (
    <>
      <h1 className="page-title">Modifier un article</h1>
      <p className="toolbar">
        <Link href="/admin">Retour à l'administration</Link>
        {!post.draft && <Link href={`/blog/${post.slug}`}>Voir sur le site</Link>}
      </p>
      <PostForm post={post} />
      <section className="preview">
        <h2>Aperçu de la version enregistrée</h2>
        <Markdown>{post.body}</Markdown>
      </section>
    </>
  );
}
