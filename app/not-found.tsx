import Link from "next/link";

export default function NotFound() {
  return (
    <div className="intro">
      <h1>Page introuvable</h1>
      <p>Cette adresse ne correspond à aucune page du site. <Link href="/">Revenir à l'accueil</Link></p>
    </div>
  );
}
