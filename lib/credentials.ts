// Primitives du compte admin, partagées par le site et scripts/admin-setup.mts.
import { argon2, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const ARGON2 = { parallelism: 1, tagLength: 32, memory: 64 * 1024, passes: 3 };

function derive(password: string, nonce: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    argon2("argon2id", { message: password.normalize("NFC"), nonce, ...ARGON2 }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

// Format "sel.empreinte" en base64url : sans "$", que les fichiers .env interprètent.
export async function hashPassword(password: string): Promise<string> {
  const nonce = randomBytes(16);
  return `${nonce.toString("base64url")}.${(await derive(password, nonce)).toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [nonce, tag] = stored.split(".").map((s) => Buffer.from(s, "base64url"));
  if (nonce?.length !== 16 || tag?.length !== ARGON2.tagLength) return false;
  return timingSafeEqual(await derive(password, nonce), tag);
}

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function newTotpSecret(): string {
  // 32 caractères de 5 bits, soit 160 bits
  return Array.from(randomBytes(32), (b) => BASE32[b & 31]).join("");
}

function decodeBase32(text: string): Buffer {
  const bits = Array.from(text, (c) => BASE32.indexOf(c).toString(2).padStart(5, "0")).join("");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

// RFC 6238 : HMAC-SHA1, 6 chiffres, pas de 30 secondes
export function totp(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", decodeBase32(secret)).update(counter).digest();
  const value = mac.readUInt32BE(mac[19] & 15) & 0x7fffffff;
  return String(value % 1_000_000).padStart(6, "0");
}

// Renvoie le pas de temps correspondant au code (tolérance de 30 s), sinon null.
export function matchTotp(secret: string, code: string, now: number): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const current = Math.floor(now / 30_000);
  let found: number | null = null;
  for (const step of [current - 1, current, current + 1]) {
    if (timingSafeEqual(Buffer.from(totp(secret, step)), Buffer.from(code))) found = step;
  }
  return found;
}
