"use client";

import { useActionState, useState, type Dispatch, type SetStateAction } from "react";
import { Message, Submit } from "@/components/form";
import { ImageField } from "@/components/upload";
import type { Site } from "@/lib/schema";
import { saveSiteAction } from "../actions";

type Item = Record<string, string | boolean>;
type Field = { key: string; label: string; kind?: "long" | "check" | "image" };

const FIELDS = {
  links: [{ key: "label", label: "Nom" }, { key: "href", label: "Adresse en https://" }],
  projects: [
    { key: "title", label: "Titre" },
    { key: "status", label: "Statut" },
    { key: "summary", label: "Description (une ligne vide entre deux paragraphes ; l'accueil affiche le premier)", kind: "long" },
    { key: "tags", label: "Technologies, séparées par des virgules" },
    { key: "image", label: "Image (JPEG, PNG ou WebP, 8 Mo maximum)", kind: "image" },
    { key: "imageAlt", label: "Légende de l'image, affichée sous l'image et lue par les lecteurs d'écran" },
    { key: "featured", label: "Afficher sur l'accueil", kind: "check" },
  ],
  skills: [{ key: "group", label: "Groupe" }, { key: "items", label: "Compétences, séparées par des virgules" }],
  entry: [
    { key: "title", label: "Intitulé" },
    { key: "place", label: "Lieu" },
    { key: "period", label: "Période" },
    { key: "detail", label: "Détail", kind: "long" },
  ],
} satisfies Record<string, Field[]>;

const split = (s: string | boolean) => String(s).split(",").map((x) => x.trim()).filter(Boolean);

function Items({ title, add, fields, items, onChange }: {
  title: string; add: string; fields: Field[]; items: Item[]; onChange: Dispatch<SetStateAction<Item[]>>;
}) {
  // Mise à jour à partir de l'état courant : un envoi d'image se termine après d'autres saisies.
  const edit = (i: number, key: string, value: string | boolean) =>
    onChange((current) => current.map((item, j) => (j === i ? { ...item, [key]: value } : item)));
  const moveUp = (i: number) => onChange(items.toSpliced(i - 1, 2, items[i], items[i - 1]));
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, f.kind === "check" ? true : ""]));
  return (
    <section className="row">
      <h2>{title}</h2>
      <div className="items">
        {items.map((item, i) => (
          <fieldset key={i} className="form">
            {fields.map((f) =>
              f.kind === "image" ? (
                <ImageField key={f.key} label={f.label} src={String(item[f.key])} onChange={(src) => edit(i, f.key, src)} />
              ) : f.kind === "check" ? (
                <label key={f.key} className="check">
                  <input type="checkbox" checked={item[f.key] === true} onChange={(e) => edit(i, f.key, e.target.checked)} />
                  {f.label}
                </label>
              ) : (
                <label key={f.key}>
                  {f.label}
                  {f.kind === "long"
                    ? <textarea rows={6} value={String(item[f.key])} onChange={(e) => edit(i, f.key, e.target.value)} />
                    : <input value={String(item[f.key])} onChange={(e) => edit(i, f.key, e.target.value)} />}
                </label>
              ),
            )}
            <div className="item-actions">
              {i > 0 && <button type="button" className="text" onClick={() => moveUp(i)}>Monter</button>}
              <button type="button" className="text" onClick={() => onChange(items.toSpliced(i, 1))}>Supprimer</button>
            </div>
          </fieldset>
        ))}
        <button type="button" className="text" onClick={() => onChange([...items, blank()])}>{add}</button>
      </div>
    </section>
  );
}

export function SiteForm({ site }: { site: Site }) {
  const [state, action] = useActionState(saveSiteAction, {});
  const [main, setMain] = useState({ name: site.name, role: site.role, tagline: site.tagline, email: site.email });
  const [banner, setBanner] = useState(site.banner);
  const [links, setLinks] = useState<Item[]>(site.links);
  const [projects, setProjects] = useState<Item[]>(site.projects.map((p) => ({ ...p, tags: p.tags.join(", ") })));
  const [skills, setSkills] = useState<Item[]>(site.skills.map((s) => ({ ...s, items: s.items.join(", ") })));
  const [education, setEducation] = useState<Item[]>(site.cv.education);
  const [experience, setExperience] = useState<Item[]>(site.cv.experience);

  const editBanner = (patch: Partial<typeof banner>) => setBanner((current) => ({ ...current, ...patch }));
  const set = (patch: Partial<typeof main>) => setMain({ ...main, ...patch });
  const value = JSON.stringify({
    ...main,
    banner,
    links,
    projects: projects.map((p) => ({ ...p, tags: split(p.tags) })),
    skills: skills.map((s) => ({ ...s, items: split(s.items) })),
    cv: { education, experience },
  });

  return (
    <form action={action}>
      <input type="hidden" name="site" value={value} />
      <section className="row">
        <h2>Bannière</h2>
        <div className="form">
          <label>Texte (sans texte ni image, la bannière est masquée)<input value={banner.text} maxLength={200} onChange={(e) => editBanner({ text: e.target.value })} /></label>
          <label>Lien facultatif (https://, mailto: ou /cv)<input value={banner.href} onChange={(e) => editBanner({ href: e.target.value })} /></label>
          <ImageField label="Image large, idéalement 1920 x 480 (8 Mo maximum)" src={banner.image} onChange={(image) => editBanner({ image })} />
          <label>Description de l'image, pour les lecteurs d'écran<input value={banner.imageAlt} maxLength={300} onChange={(e) => editBanner({ imageAlt: e.target.value })} /></label>
        </div>
      </section>
      <section className="row">
        <h2>Présentation</h2>
        <div className="form">
          <label>Nom<input value={main.name} onChange={(e) => set({ name: e.target.value })} /></label>
          <label>Texte d'accueil<textarea rows={4} value={main.tagline} onChange={(e) => set({ tagline: e.target.value })} /></label>
          <label>Rôle, affiché dans l'onglet du navigateur<input value={main.role} onChange={(e) => set({ role: e.target.value })} /></label>
          <label>Email public<input type="email" value={main.email} onChange={(e) => set({ email: e.target.value })} /></label>
        </div>
      </section>
      <Items title="Liens" add="Ajouter un lien" fields={FIELDS.links} items={links} onChange={setLinks} />
      <Items title="Projets" add="Ajouter un projet" fields={FIELDS.projects} items={projects} onChange={setProjects} />
      <Items title="Compétences" add="Ajouter un groupe" fields={FIELDS.skills} items={skills} onChange={setSkills} />
      <Items title="Expérience" add="Ajouter une expérience" fields={FIELDS.entry} items={experience} onChange={setExperience} />
      <Items title="Formation" add="Ajouter une formation" fields={FIELDS.entry} items={education} onChange={setEducation} />
      <div className="save-bar"><Submit>Enregistrer</Submit><Message state={state} /></div>
    </form>
  );
}
