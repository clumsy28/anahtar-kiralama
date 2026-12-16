import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { MUSTERI_CEREZI, musteriDogrula } from "./oturum";

export type Uye = {
  id: number; adSoyad: string; eposta: string; telefon: string; adres: string | null;
  kimlikSon4: string; kampanyaOnayi: boolean; karaListe: boolean; uyelikZamani: Date | null;
};

/** Oturumu açık müşteri (web sitesi üyesi). Oturum yoksa ya da üyelik kapatılmışsa null döner. */
export async function aktifUye(): Promise<Uye | null> {
  const o = await musteriDogrula((await cookies()).get(MUSTERI_CEREZI)?.value);
  if (!o) return null;
  const m = await db.musteri.findUnique({ where: { id: o.musteriId } });
  if (!m || !m.parolaOzeti) return null;
  return {
    id: m.id, adSoyad: m.adUnvan, eposta: m.eposta ?? "", telefon: m.telefon, adres: m.adres,
    kimlikSon4: m.kimlikSon4, kampanyaOnayi: m.kampanyaOnayi, karaListe: m.karaListe, uyelikZamani: m.uyelikZamani,
  };
}

export async function uyeIste(sonra: string): Promise<Uye> {
  const u = await aktifUye();
  if (!u) redirect(`/hesap/giris?sonra=${encodeURIComponent(sonra)}`);
  return u;
}

/** Yönlendirme adresi yalnızca site içi bir yol olabilir (açık yönlendirme engeli). */
export function guvenliYol(yol: string | undefined, varsayilan = "/hesap"): string {
  // "/\\site.com" gibi ters bölü içeren yollar tarayıcıda "//site.com" sayılır; boşluk ve denetim karakterleri de reddedilir.
  return yol && /^\/(?![/\\])[^\\\s\u0000-\u001f]*$/.test(yol) ? yol : varsayilan;
}

const buyuk = (s: string) => s.toLocaleUpperCase("tr-TR").replace(/\s+/g, " ").trim();

/** Üye olmadan rezervasyon sorgulamada soyadı kontrolü: müşterinin ya da sürücünün adının sonu girilen soyadla bitmeli. */
export function soyadUyar(adlar: (string | null | undefined)[], soyad: string): boolean {
  const s = buyuk(soyad);
  if (s.length < 2) return false;
  return adlar.some((ad) => {
    if (!ad) return false;
    const a = buyuk(ad);
    return a === s || a.endsWith(` ${s}`);
  });
}
