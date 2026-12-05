// Prépare le compte admin : remplace le mot de passe en clair du .env par son empreinte argon2id
// et crée le secret de double authentification. Usage : npm run admin:setup [-- --new-2fa]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { hashPassword, newTotpSecret } from "../lib/credentials.ts";

const MIN_LENGTH = 14;
const file = path.join(import.meta.dirname, "..", ".env");

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

if (!fs.existsSync(file)) fail("Fichier .env introuvable à la racine du projet.");
let env = fs.readFileSync(file, "utf8");

// Lecture brute, pour accepter $, # et les espaces dans le mot de passe
const read = (key: string) =>
  (env.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1] ?? "").trim().replace(/^(["'])(.*)\1$/, "$2");

function write(key: string, value: string) {
  const re = new RegExp(`^${key}=.*$`, "m");
  env = re.test(env) ? env.replace(re, () => `${key}=${value}`) : `${env.trimEnd()}\n${key}=${value}\n`;
}

const password = read("ADMIN_PASSWORD");
const newSecret = !read("ADMIN_TOTP_SECRET") || process.argv.includes("--new-2fa");

if (password) {
  if (password.length < MIN_LENGTH) fail(`Mot de passe trop court : ${MIN_LENGTH} caractères minimum.`);
  write("ADMIN_PASSWORD_HASH", await hashPassword(password));
  write("ADMIN_PASSWORD", "");
} else if (!read("ADMIN_PASSWORD_HASH")) {
  fail("Écris ton mot de passe après ADMIN_PASSWORD= dans le fichier .env, puis relance la commande.");
}
if (newSecret) write("ADMIN_TOTP_SECRET", newTotpSecret());

const tmp = `${file}.tmp`;
fs.writeFileSync(tmp, env, { mode: 0o600 });
fs.renameSync(tmp, file);

if (password) console.log("Mot de passe haché, la version en clair est effacée du .env.");
if (newSecret) {
  const secret = read("ADMIN_TOTP_SECRET");
  const uri = `otpauth://totp/Portfolio:admin?secret=${secret}&issuer=Portfolio`;
  console.log("\nAjoute ce compte dans ton application de double authentification :\n");
  spawnSync("qrencode", ["-t", "ANSIUTF8"], { input: uri, stdio: ["pipe", "inherit", "ignore"] });
  console.log(`\nClé à saisir à la main si besoin : ${secret}\n`);
}
console.log("Redémarre le site pour appliquer les changements.");
