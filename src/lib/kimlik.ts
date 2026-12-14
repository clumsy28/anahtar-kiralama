import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

// İOG-07: T.C. kimlik / pasaport numarası veritabanında AES-256-GCM ile şifreli tutulur.
// Tekillik kontrolü ve arama için anahtarlı özet (HMAC-SHA256) kullanılır.
function anahtar(): Buffer {
  const k = process.env.KIMLIK_ANAHTARI;
  if (!k) throw new Error("KIMLIK_ANAHTARI tanımlı değil");
  return Buffer.from(k, "base64");
}

export function normalleKimlik(no: string): string {
  return no.replace(/\s+/g, "").toUpperCase();
}

export function kimlikSifrele(no: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", anahtar(), iv);
  const veri = Buffer.concat([c.update(normalleKimlik(no), "utf8"), c.final()]);
  return [iv, c.getAuthTag(), veri].map((b) => b.toString("base64")).join(".");
}

export function kimlikCoz(sifreli: string): string {
  const [iv, etiket, veri] = sifreli.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", anahtar(), iv);
  d.setAuthTag(etiket);
  return Buffer.concat([d.update(veri), d.final()]).toString("utf8");
}

export function kimlikOzeti(no: string): string {
  return createHmac("sha256", anahtar()).update(normalleKimlik(no)).digest("hex");
}

export function maskele(son4: string): string {
  return `•••••••${son4}`;
}

/** T.C. kimlik numarası algoritma kontrolü; 11 haneli değilse pasaport/vergi no kabul edilir. */
export function tcknGecerliMi(no: string): boolean {
  const s = normalleKimlik(no);
  if (!/^\d{11}$/.test(s)) return /^[A-Z0-9]{6,15}$/.test(s);
  if (s[0] === "0") return false;
  const d = s.split("").map(Number);
  const tek = d[0] + d[2] + d[4] + d[6] + d[8];
  const cift = d[1] + d[3] + d[5] + d[7];
  if (((tek * 7 - cift) % 10 + 10) % 10 !== d[9]) return false;
  return d.slice(0, 10).reduce((a, b) => a + b, 0) % 10 === d[10];
}
