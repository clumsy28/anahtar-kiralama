import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { OTURUM_CEREZI, oturumDogrula } from "./oturum";

export type Rol = "DANISMAN" | "VALE" | "OPERASYON" | "YONETICI";
// Rapordaki aktör kalıtımı: Yönetici ⊃ Operasyon Sorumlusu ⊃ Şube Personeli
const DUZEY: Record<Rol, number> = { VALE: 1, DANISMAN: 1, OPERASYON: 2, YONETICI: 3 };

export type Kullanici = { id: number; adSoyad: string; rol: Rol; subeId: number; subeAd: string };

/** Veri erişim katmanı: oturumu okur, personeli veritabanından doğrular. Her sunucu işleminde çağrılır. */
export async function kullaniciGetir(): Promise<Kullanici> {
  const jeton = (await cookies()).get(OTURUM_CEREZI)?.value;
  const o = await oturumDogrula(jeton);
  if (!o) redirect("/giris");
  const p = await db.personel.findUnique({ where: { id: o.personelId }, include: { sube: true } });
  if (!p || !p.aktif) redirect("/giris");
  return { id: p.id, adSoyad: p.adSoyad, rol: p.rol as Rol, subeId: p.subeId, subeAd: p.sube.ad };
}

export function yetkiliMi(k: Kullanici, gereken: Rol): boolean {
  return DUZEY[k.rol] >= DUZEY[gereken];
}

export async function yetkiIste(gereken: Rol): Promise<Kullanici> {
  const k = await kullaniciGetir();
  if (!yetkiliMi(k, gereken)) redirect("/panel?yetki=yok");
  return k;
}

export async function gunlugeYaz(personelId: number | null, islem: string, ayrinti: string) {
  await db.islemGunlugu.create({ data: { personelId, islem, ayrinti } });
}
