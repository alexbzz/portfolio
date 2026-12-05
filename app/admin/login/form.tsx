"use client";

import { useActionState } from "react";
import { Message, Submit } from "@/components/form";
import { loginAction } from "../actions";

export function LoginForm() {
  const [state, action] = useActionState(loginAction, {});
  return (
    <form action={action} className="form narrow">
      <label>
        Mot de passe
        <input name="password" type="password" autoComplete="current-password" maxLength={256} required autoFocus />
      </label>
      <label>
        Code à 6 chiffres
        <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
      </label>
      <Submit>Se connecter</Submit>
      <Message state={state} />
    </form>
  );
}
