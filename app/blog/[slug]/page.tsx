import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { getPost, fmtDate } from "@/lib/content";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getPost((await params).slug);
  return { title: post?.title ?? "Page introuvable", description: post?.summary };
}

export default async function Post({ params }: Props) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  return (
    <article className="post">
      <h1>{post.title}</h1>
      <p className="aside">{fmtDate(post.date)}</p>
      <Markdown>{post.body}</Markdown>
    </article>
  );
}
