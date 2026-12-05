"use client";

import { useActionState, useRef, useState } from "react";
import { Message, Submit } from "@/components/form";
import { FileInput } from "@/components/upload";
import type { Post } from "@/lib/content";
import { deletePostAction, savePostAction } from "../actions";

// Champs contrôlés : React vide les autres après l'envoi, et le texte serait perdu en cas d'erreur.
export function PostForm({ post }: { post: Post }) {
  const [state, action] = useActionState(savePostAction, {});
  const [p, setPost] = useState(post);
  const set = (patch: Partial<Post>) => setPost((current) => ({ ...current, ...patch }));
  const text = useRef<HTMLTextAreaElement>(null);

  // Insère l'image à l'endroit du curseur
  function insertImage(src: string) {
    const at = text.current?.selectionStart ?? Infinity;
    setPost((current) => ({
      ...current,
      body: `${current.body.slice(0, at)}\n\n![Description de l'image](${src})\n\n${current.body.slice(at)}`,
    }));
  }

  return (
    <>
      <form action={action} className="form">
        <input type="hidden" name="slug" value={post.slug} />
        <label>
          Titre
          <input name="title" value={p.title} onChange={(e) => set({ title: e.target.value })} maxLength={200} required />
        </label>
        <label>
          Date
          <input name="date" type="date" value={p.date} onChange={(e) => set({ date: e.target.value })} required />
        </label>
        <label>
          Résumé
          <input name="summary" value={p.summary} onChange={(e) => set({ summary: e.target.value })} maxLength={500} />
        </label>
        <label>
          Texte en Markdown
          <textarea ref={text} name="body" className="code" rows={22} value={p.body} onChange={(e) => set({ body: e.target.value })} />
        </label>
        <FileInput label="Insérer une image dans le texte (JPEG, PNG ou WebP, 8 Mo maximum)" onUploaded={insertImage} />
        <label className="check">
          <input name="draft" type="checkbox" checked={p.draft} onChange={(e) => set({ draft: e.target.checked })} />
          Brouillon, invisible sur le site
        </label>
        <Submit>Enregistrer</Submit>
        <Message state={state} />
      </form>
      {post.slug && (
        <form
          action={deletePostAction}
          className="danger"
          onSubmit={(e) => { if (!confirm("Supprimer définitivement cet article ?")) e.preventDefault(); }}
        >
          <input type="hidden" name="slug" value={post.slug} />
          <button className="text">Supprimer cet article</button>
        </form>
      )}
    </>
  );
}
