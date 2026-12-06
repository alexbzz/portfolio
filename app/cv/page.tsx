import type { Metadata } from "next";
import { getSite } from "@/lib/content";
import { Picture } from "@/components/picture";
import { cvPages, hasCv } from "@/lib/cv";
import type { Entry } from "@/lib/schema";

export const metadata: Metadata = { title: "CV" };

function Block({ title, items }: { title: string; items: Entry[] }) {
  if (items.length === 0) return null;
  return (
    <section className="cv-block">
      <h2>{title}</h2>
      {items.map((e) => (
        <div className="row" key={e.title + e.period}>
          <p className="aside">{e.period}</p>
          <div>
            <h3>{e.title}</h3>
            <p className="aside">{e.place}</p>
            <p>{e.detail}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export default function CV() {
  const { education, experience } = getSite().cv;
  const pdf = hasCv();
  const pages = cvPages();
  return (
    <>
      <h1 className="page-title">CV</h1>
      {pdf && (
        <section className="cv-pdf">
          <p><a href="/cv.pdf" download>Télécharger le CV en PDF</a></p>
          {pages.map((name, i) => (
            <Picture key={name} src={`/cv/pages/${name}`} alt={`CV, page ${i + 1} sur ${pages.length}`} />
          ))}
        </section>
      )}
      {!pdf && education.length + experience.length === 0 && <p className="empty">Le CV sera bientôt en ligne.</p>}
      <Block title="Expérience" items={experience} />
      <Block title="Formation" items={education} />
    </>
  );
}
