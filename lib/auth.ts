import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { matchTotp, verifyPassword } from "./credentials";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const COOKIE = "__Host-admin";
const SESSION_IDLE = 2 * HOUR;
const SESSION_MAX = 12 * HOUR;

const FREE_ATTEMPTS = 5; // par IP, puis blocage de 15 min, doublé à chaque nouvel échec
const LOCK_BASE = 15 * MINUTE;
const LOCK_MAX = 24 * HOUR;
const GLOBAL_PER_HOUR = 50; // toutes IP confondues

type State = {
  session: { hash: Buffer; created: number; seen: number } | null;
  attempts: Map<string, { count: number; until: number; last: number }>;
  global: { count: number; reset: number };
  lastTotpStep: number;
  queue: Promise<unknown>;
};

// En mémoire du serveur : un redémarrage déconnecte et remet les compteurs à zéro.
// globalThis, car Next peut charger ce module plusieurs fois.
const store = globalThis as typeof globalThis & { __admin?: State };
const state: State = (store.__admin ??= {
  session: null,
  attempts: new Map(),
  global: { count: 0, reset: 0 },
  lastTotpStep: 0,
  queue: Promise.resolve(),
});

const sha256 = (s: string) => createHash("sha256").update(s).digest();

// Dernière adresse de X-Forwarded-For : celle ajoutée par Caddy, pas par le client.
async function clientIp(): Promise<string> {
  const last = (await headers()).get("x-forwarded-for")?.split(",").at(-1) ?? "";
  return last.replace(/[^0-9a-fA-F.:]/g, "").slice(0, 45) || "inconnue";
}

// En production, seul le port admin de Caddy ajoute cet en-tête ; le port public le retire.
async function viaAdminGateway(): Promise<boolean> {
  return process.env.ADMIN_GATEWAY !== "1" || (await headers()).get("x-admin-gateway") === "vpn";
}

export async function requireGateway(): Promise<void> {
  if (!(await viaAdminGateway())) notFound();
}

// Compte la tentative avant de la vérifier : des requêtes simultanées ne contournent pas la limite.
function reserveAttempt(ip: string, now: number): boolean {
  for (const [key, a] of state.attempts) {
    if (a.until < now && now - a.last > LOCK_MAX) state.attempts.delete(key);
  }
  const a = state.attempts.get(ip) ?? { count: 0, until: 0, last: now };
  if (a.until > now) return false;

  if (state.global.reset < now) state.global = { count: 0, reset: now + HOUR };
  if (state.global.count >= GLOBAL_PER_HOUR) return false;
  state.global.count++;

  a.count++;
  a.last = now;
  if (a.count >= FREE_ATTEMPTS) a.until = now + Math.min(LOCK_BASE * 2 ** (a.count - FREE_ATTEMPTS), LOCK_MAX);
  state.attempts.set(ip, a);
  return true;
}

// Un seul calcul argon2 à la fois (64 Mo chacun) : pas de saturation mémoire.
function verifyQueued(password: string, hash: string): Promise<boolean> {
  const run = state.queue.then(() => verifyPassword(password, hash));
  state.queue = run.catch(() => undefined);
  return run;
}

export type LoginResult = "ok" | "refused" | "locked" | "unconfigured";

export async function login(password: string, code: string): Promise<LoginResult> {
  if (!(await viaAdminGateway())) return "refused";
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const secret = process.env.ADMIN_TOTP_SECRET;
  if (!hash || !/^[A-Z2-7]{32}$/.test(secret ?? "")) return "unconfigured";

  const ip = await clientIp();
  if (!reserveAttempt(ip, Date.now())) {
    console.warn(`[admin] login_blocked ip=${ip}`);
    return "locked";
  }

  const passwordOk = await verifyQueued(password, hash);
  const step = matchTotp(secret!, code, Date.now());
  // Un code déjà utilisé est refusé
  if (!passwordOk || step === null || step <= state.lastTotpStep) {
    console.warn(`[admin] login_failed ip=${ip}`);
    return "refused";
  }
  state.lastTotpStep = step;
  state.attempts.delete(ip);

  // Une seule session : se connecter ailleurs ferme la précédente.
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  state.session = { hash: sha256(token), created: now, seen: now };
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MAX / 1000,
  });
  console.info(`[admin] login_success ip=${ip}`);
  return "ok";
}

export async function isAdmin(): Promise<boolean> {
  if (!(await viaAdminGateway())) return false;
  const token = (await cookies()).get(COOKIE)?.value;
  const s = state.session;
  if (!token || !s || !timingSafeEqual(sha256(token), s.hash)) return false;
  const now = Date.now();
  if (now - s.seen > SESSION_IDLE || now - s.created > SESSION_MAX) {
    state.session = null;
    return false;
  }
  s.seen = now;
  return true;
}

// À appeler dans chaque page admin. Les actions serveur appellent isAdmin().
export async function requireAdmin(): Promise<void> {
  await requireGateway();
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function logout(): Promise<void> {
  if (await isAdmin()) state.session = null;
  (await cookies()).set(COOKIE, "", { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 0 });
}
