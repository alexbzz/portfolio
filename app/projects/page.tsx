import type { Metadata } from "next";
import { Picture } from "@/components/picture";
import { getSite, paragraphs } from "@/lib/content";

export const metadata: Metadata = { title: "Projets" };

export default function Projects() {
  const site = getSite();
  return (
    <>
      <h1 className="page-title">Projets</h1>
      {site.projects.length === 0 && <p className="empty">Aucun projet publié pour le moment.</p>}
      {site.projects.map((p) => (
        <article className="row" key={p.title}>
          <p className="aside">{p.status}</p>
          <div>
            <h2>{p.title}</h2>
            {paragraphs(p.summary).map((text, i) => <p key={i}>{text}</p>)}
            {p.tags.length > 0 && <p className="aside">{p.tags.join(", ")}</p>}
            {p.image && (
              // La légende décrit l'image pour tout le monde : alt vide pour ne pas la faire lire deux fois.
              <figure>
                <Picture src={p.image} alt={p.imageAlt ? "" : p.title} />
                {p.imageAlt && <figcaption>{p.imageAlt}</figcaption>}
              </figure>
            )}
          </div>
        </article>
      ))}
    </>
  );
}
