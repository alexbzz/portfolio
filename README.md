# Portfolio

Dev local : `npm ci && npm run dev`, puis http://localhost:3000
Conteneurs : `docker compose up -d --build`, puis http://localhost:8080
Sur un serveur, indique dans `.env` le nom ou l'adresse du site (`SITE_HOST`, voir `.env.example`) : Caddy coupe toute requête adressée à un autre nom.

En production, le site est publié par un tunnel Cloudflare : `TUNNEL_TOKEN` et `COMPOSE_PROFILES=tunnel` dans `.env`.
Dans Cloudflare, le nom public du tunnel pointe vers `http://caddy:80`. Le pare-feu doit laisser sortir la VM sur le port 7844 (TCP et UDP).
Le journal des visites est écrit dans `logs/acces.log`.

Garde `package-lock.json` dans le dépôt (le Dockerfile utilise `npm ci`).

## Administration

1. Écris ton mot de passe dans `.env` après `ADMIN_PASSWORD=` (14 caractères minimum).
2. Lance `npm run admin:setup` : le mot de passe est remplacé par son empreinte argon2id, et le QR code de la double authentification s'affiche.
3. Redémarre le site et ouvre `/admin`.

Changer de mot de passe : mêmes étapes. Changer de téléphone : `npm run admin:setup -- --new-2fa`.
Débloquer la connexion après trop de tentatives : redémarrer le site.

En conteneur, `/admin` n'existe pas sur le port public (8080). Il faut passer par le VPN, puis par un tunnel SSH :
`ssh -N -L 8081:127.0.0.1:8081 utilisateur@web-dmz`, et ouvrir http://localhost:8081/admin

La connexion exige HTTPS, sauf sur `localhost`.

En conteneur, le contenu vit dans le volume `content`, créé depuis l'image au premier lancement.
Ensuite, c'est le volume qui fait foi : reconstruire l'image ne modifie plus le contenu.

## Contenu

Le plus pratique est de passer par `/admin`. Tout est dans `content/site.json`. Une section vide n'apparaît pas sur l'accueil.
`tagline` est la phrase de présentation affichée sous ton nom.

Format d'une entrée :

```json
"skills": [
  { "group": "Nom du groupe", "items": ["Élément A", "Élément B"] }
],
"projects": [
  {
    "title": "Titre",
    "summary": "Description",
    "tags": ["Techno A", "Techno B"],
    "featured": true,
    "status": "En cours"
  }
],
"cv": {
  "education": [
    { "period": "2025 à 2026", "title": "Diplôme", "place": "École", "detail": "Détails" }
  ],
  "experience": []
}
```

`banner` (texte et lien facultatif) est la bannière de l'accueil. Un texte vide la masque.

`featured: true` affiche le projet sur l'accueil.

## Images

Elles s'envoient depuis `/admin` (bannière, projets, articles). Elles sont réencodées en WebP, réduites à 1920 pixels
et débarrassées de leurs métadonnées, puis rangées dans `content/images`. Une image qui n'est plus citée nulle part
est supprimée au bout d'un jour, lors d'un enregistrement.

## Articles

Un fichier par article : `content/posts/mon-article.md` (minuscules, chiffres et tirets).

```md
---
title: "Titre"
date: "2026-12-04"
summary: "Résumé"
draft: false
---

Texte en Markdown.
```
