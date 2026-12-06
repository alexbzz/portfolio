import Link from "next/link";
import { Picture } from "@/components/picture";
import { getSite, getPosts, fmtDate, paragraphs } from "@/lib/content";

export default function Home() {
  const site = getSite();
  const posts = getPosts().slice(0, 3);
  const projects = site.projects.filter((p) => p.featured);
  const { text, href, image, imageAlt } = site.banner;
  const banner = (
    <>
      {image && <Picture src={image} alt={imageAlt} />}
      {text && <span>{text}</span>}
    </>
  );
  return (
    <>
      {(text || image) && <div className="banner">{href ? <a href={href}>{banner}</a> : banner}</div>}
      <div className="intro home">
        <h1>{site.name}</h1>
        {site.tagline && <p>{site.tagline}</p>}
      </div>

      {projects.length > 0 && (
        <section className="row">
          <h2><Link href="/projects">Projets</Link></h2>
          <ul className="list">
            {projects.map((p) => (
              <li key={p.title}>
                <h3>{p.title}</h3>
                <p>{paragraphs(p.summary)[0]}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {posts.length > 0 && (
        <section className="row">
          <h2><Link href="/blog">Blog</Link></h2>
          <ul className="list">
            {posts.map((p) => (
              <li key={p.slug}>
                <h3><Link href={`/blog/${p.slug}`}>{p.title}</Link></h3>
                <p>{fmtDate(p.date)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {site.skills.length > 0 && (
        <section className="row">
          <h2>Compétences</h2>
          <dl className="list">
            {site.skills.map((s) => (
              <div key={s.group}>
                <dt>{s.group}</dt>
                <dd>{s.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}
