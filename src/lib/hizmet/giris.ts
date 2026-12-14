import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

const SAHTE_OZET = bcrypt.hashSync("kullanici-yok", 10);

/** Personel girişi (web paneli ve mobil uygulama). Hesap yoksa da karşılaştırma yapılır; böylece yanıt süresinden
 *  hesabın varlığı anlaşılmaz. */
export async function personelDogrula(eposta: string, parola: string) {
  const p = await db.personel.findUnique({ where: { eposta: eposta.trim().toLowerCase() }, include: { sube: true } });
  const dogru = await bcrypt.compare(parola, p?.parolaOzeti ?? SAHTE_OZET);
  if (!p || !p.aktif || !dogru) return null;
  return p;
}
