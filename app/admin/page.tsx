import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { fmtDate, getAllPosts } from "@/lib/content";
import { logoutAction } from "./actions";

export const metadata: Metadata = { title: "Administration" };

export default async function Admin() {
  await requireAdmin();
  const posts = getAllPosts();
  return (
    <>
      <h1 className="page-title">Administration</h1>
      <div className="toolbar">
        <Link href="/admin/article" className="primary">Écrire un article</Link>
        <Link href="/admin/site">Modifier le contenu du site</Link>
        <form action={logoutAction}><button className="text">Se déconnecter</button></form>
      </div>
      {posts.length === 0 && <p className="empty">Aucun article pour le moment.</p>}
      {posts.map((p) => (
        <article className="row" key={p.slug}>
          <p className="aside">{p.draft ? "Brouillon" : fmtDate(p.date)}</p>
          <div>
            <h2><Link href={`/admin/article/${p.slug}`}>{p.title}</Link></h2>
            <p>{p.summary}</p>
          </div>
        </article>
      ))}
    </>
  );
}
