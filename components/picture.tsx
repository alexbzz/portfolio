// Les dimensions sont dans le nom du fichier : la page ne saute pas pendant le chargement.
export function Picture({ src, alt }: { src: string; alt: string }) {
  const size = src.match(/-(\d+)x(\d+)\.webp$/);
  return <img src={src} alt={alt} width={size?.[1]} height={size?.[2]} decoding="async" />;
}
