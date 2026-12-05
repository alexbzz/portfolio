import type { Metadata } from "next";
import Link from "next/link";
import { getPosts, fmtDate } from "@/lib/content";

export const metadata: Metadata = { title: "Blog" };

export default function Blog() {
  const posts = getPosts();
  return (
    <>
      <h1 className="page-title">Blog</h1>
      {posts.length === 0 && <p className="empty">Aucun article publié pour le moment.</p>}
      {posts.map((p) => (
        <article className="row" key={p.slug}>
          <p className="aside">{fmtDate(p.date)}</p>
          <div>
            <h2><Link href={`/blog/${p.slug}`}>{p.title}</Link></h2>
            <p>{p.summary}</p>
          </div>
        </article>
      ))}
    </>
  );
}
