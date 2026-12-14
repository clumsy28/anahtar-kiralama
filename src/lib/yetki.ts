import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { OTURUM_CEREZI, oturumDogrula } from "./oturum";

export type Rol = "DANISMAN" | "VALE" | "OPERASYON" | "YONETICI";
// Rapordaki aktör kalıtımı: Yönetici ⊃ Operasyon Sorumlusu ⊃ Şube Personeli
const DUZEY: Record<Rol, number> = { VALE: 1, DANISMAN: 1, OPERASYON: 2, YONETICI: 3 };

export type Kullanici = { id: number; adSoyad: string; rol: Rol; subeId: number; subeAd: string };

/** Jetonu doğrular ve personeli veritabanından okur; pasif hesap ya da geçersiz jeton için null döner. */
export async function kullaniciJetondan(jeton: string | undefined): Promise<Kullanici | null> {
  const o = await oturumDogrula(jeton);
  if (!o) return null;
  const p = await db.personel.findUnique({ where: { id: o.personelId }, include: { sube: true } });
  if (!p || !p.aktif) return null;
  return { id: p.id, adSoyad: p.adSoyad, rol: p.rol as Rol, subeId: p.subeId, subeAd: p.sube.ad };
}

/** Veri erişim katmanı: oturum çerezini okur, personeli veritabanından doğrular. Her sunucu işleminde çağrılır. */
export async function kullaniciGetir(): Promise<Kullanici> {
  const k = await kullaniciJetondan((await cookies()).get(OTURUM_CEREZI)?.value);
  if (!k) redirect("/giris");
  return k;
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
