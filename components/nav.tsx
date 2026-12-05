"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  { href: "/projects", label: "Projets" },
  { href: "/blog", label: "Blog" },
  { href: "/cv", label: "CV" },
];

export function Nav({ admin }: { admin: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Navigation principale">
      {(admin ? [...pages, { href: "/admin", label: "Admin" }] : pages).map((p) => (
        <Link key={p.href} href={p.href} aria-current={path.startsWith(p.href) ? "page" : undefined}>
          {p.label}
        </Link>
      ))}
    </nav>
  );
}
