import "server-only";
import { createHmac } from "node:crypto";
import { trGunAnahtari } from "./zaman";

/** Sözleşme onayı için 6 haneli kod. Aynı gün ve aynı işlem için aynı kod üretilir; veritabanında saklanmaz. */
export function onayKodu(amac: string, id: number, zaman = new Date()): string {
  const h = createHmac("sha256", process.env.OTURUM_ANAHTARI ?? "").update(`${amac}:${id}:${trGunAnahtari(zaman)}`).digest();
  return String(h.readUInt32BE(0) % 1_000_000).padStart(6, "0");
}
