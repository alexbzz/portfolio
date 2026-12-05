import type { Metadata } from "next";
import { getSite } from "@/lib/content";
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
  return (
    <>
      <h1 className="page-title">CV</h1>
      {education.length + experience.length === 0 && <p className="empty">Le CV sera bientôt en ligne.</p>}
      <Block title="Expérience" items={experience} />
      <Block title="Formation" items={education} />
    </>
  );
}
