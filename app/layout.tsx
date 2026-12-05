import "./globals.css";
import Link from "next/link";
import localFont from "next/font/local";
import type { Metadata } from "next";
import { Nav } from "@/components/nav";
import { isAdmin } from "@/lib/auth";
import { getSite } from "@/lib/content";

const font = localFont({
  src: "./fonts/schibsted-grotesk.woff2",
  weight: "400 900",
  variable: "--font-text",
  display: "swap",
});

// Rendu à chaque requête : nécessaire au nonce de la CSP, et les modifications faites
// dans /admin sont visibles immédiatement.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  const site = getSite();
  return {
    title: { default: `${site.name}, ${site.role}`, template: `%s | ${site.name}` },
    description: site.tagline || site.role,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = getSite();
  return (
    <html lang="fr" className={font.variable}>
      <body>
        <header className="site-header wrap">
          <Link href="/" className="name">{site.name}</Link>
          <Nav admin={await isAdmin()} />
        </header>
        <main className="wrap">{children}</main>
        <footer className="wrap">
          <div className="row">
            <h2>Contact</h2>
            <ul className="contact">
              <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
              {site.links.map((l) => (
                <li key={l.href}><a href={l.href} rel="noopener noreferrer">{l.label}</a></li>
              ))}
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
