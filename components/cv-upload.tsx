"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

async function call(method: "POST" | "DELETE", body?: File): Promise<{ ok?: boolean; error?: string }> {
  try {
    const response = await fetch("/admin/cv", { method, body });
    return await response.json();
  } catch {
    return { error: "L'opération a échoué, réessaie." };
  }
}

// Le CV s'enregistre dès l'envoi, sans passer par le bouton du formulaire du site.
export function CvUpload({ present }: { present: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState<{ text: string; error?: boolean }>({ text: "" });
  const [busy, setBusy] = useState(false);

  async function run(method: "POST" | "DELETE", file?: File, done = "") {
    setBusy(true);
    setStatus({ text: method === "POST" ? "Envoi du CV en cours" : "Suppression en cours" });
    const result = await call(method, file);
    setBusy(false);
    setStatus(result.error ? { text: result.error, error: true } : { text: done });
    if (!result.error) router.refresh();
  }

  async function send(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (file) await run("POST", file, "CV enregistré, il est en ligne sur la page CV.");
  }

  function remove() {
    if (window.confirm("Retirer le CV du site ?")) void run("DELETE", undefined, "CV retiré du site.");
  }

  return (
    <section className="row">
      <h2>CV en PDF</h2>
      <div className="form">
        {present
          ? <p><a href="/cv.pdf" target="_blank" rel="noopener">Voir le CV actuellement en ligne</a></p>
          : <p className="aside">Aucun CV en ligne pour le moment.</p>}
        <label>
          {present ? "Remplacer le CV (PDF, 10 Mo maximum)" : "Envoyer le CV (PDF, 10 Mo maximum)"}
          <input type="file" accept="application/pdf,.pdf" disabled={busy} onChange={(e) => send(e.currentTarget)} />
        </label>
        {present && <button type="button" className="text" disabled={busy} onClick={remove}>Retirer le CV</button>}
        <p role="status" className={status.error ? "message error" : "message"}>{status.text}</p>
      </div>
    </section>
  );
}
