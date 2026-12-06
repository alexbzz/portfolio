import type { Metadata } from "next";
import Link from "next/link";
import { CvUpload } from "@/components/cv-upload";
import { requireAdmin } from "@/lib/auth";
import { getSite } from "@/lib/content";
import { hasCv } from "@/lib/cv";
import { SiteForm } from "./form";

export const metadata: Metadata = { title: "Contenu du site" };

export default async function EditSite() {
  await requireAdmin();
  return (
    <>
      <h1 className="page-title">Contenu du site</h1>
      <p className="toolbar"><Link href="/admin">Retour à l'administration</Link></p>
      <CvUpload present={hasCv()} />
      <SiteForm site={getSite()} />
    </>
  );
}
