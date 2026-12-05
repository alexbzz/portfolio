"use client";

import { useState } from "react";
import { Picture } from "./picture";

async function upload(file: File): Promise<{ src?: string; error?: string }> {
  try {
    const response = await fetch("/admin/upload", { method: "POST", body: file });
    return await response.json();
  } catch {
    return { error: "L'envoi a échoué, réessaie." };
  }
}

export function FileInput({ label, onUploaded }: { label: string; onUploaded: (src: string) => void }) {
  const [status, setStatus] = useState<{ text: string; error?: boolean }>({ text: "" });
  const [busy, setBusy] = useState(false);

  async function send(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    setStatus({ text: "Envoi de l'image en cours" });
    const result = await upload(file);
    input.value = "";
    setBusy(false);
    setStatus({ text: result.error ?? "", error: Boolean(result.error) });
    if (result.src) onUploaded(result.src);
  }

  return (
    <label>
      {label}
      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => send(e.currentTarget)} />
      <span role="status" className={status.error ? "message error" : "message"}>{status.text}</span>
    </label>
  );
}

export function ImageField({ label, src, onChange }: { label: string; src: string; onChange: (src: string) => void }) {
  return (
    <div className="image-field">
      <FileInput label={label} onUploaded={onChange} />
      {src && (
        <>
          <Picture src={src} alt="Aperçu de l'image choisie" />
          <button type="button" className="text" onClick={() => onChange("")}>Retirer l'image</button>
        </>
      )}
    </div>
  );
}
