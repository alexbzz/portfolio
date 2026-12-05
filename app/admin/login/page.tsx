import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin, requireGateway } from "@/lib/auth";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Connexion" };

export default async function Login() {
  await requireGateway();
  if (await isAdmin()) redirect("/admin");
  return (
    <>
      <h1 className="page-title">Connexion</h1>
      <LoginForm />
    </>
  );
}
