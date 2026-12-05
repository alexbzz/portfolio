"use client";

import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/admin/actions";

export function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <button className="primary" disabled={pending}>{pending ? "Envoi en cours" : children}</button>;
}

export function Message({ state }: { state: FormState }) {
  return (
    <p role="status" className={state.error ? "message error" : "message"}>{state.error ?? state.ok}</p>
  );
}
