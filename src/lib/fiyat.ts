import { GUN_MS, SAAT_MS } from "./zaman";

/**
 * Fiyat ve ücret kuralları (raporun İG-03, İG-11 ve Motorlu Kara Taşıtlarının Kiralanması Hk. Yönetmelik
 * md. 13–14 hükümleri):
 *  - Her başlayan 24 saat bir gün sayılır; ilk 1 saatlik gecikme ücretlendirilmez.
 *  - Sezon katsayısı: Temmuz–Ağustos 1,30; Haziran ve Eylül 1,15; diğer aylar 1,00.
 *  - Uzun kiralama indirimi: 7 gün ve üzeri %10, 14 gün ve üzeri %15.
 *  - Depozito üst sınırı: 6 güne kadar 3 günlük, 7–29 gün için 7 günlük kira.
 *  - Günlük km hakkı: en az 150 km (7 gün ve üzeri kiralamada yönetmelik alt sınırı 100 km).
 */
export const TOLERANS_MS = SAAT_MS;
export const YAKIT_BIRIM_UCRET = 450; // depo/şarj seviyesinin 1/8'i için TL

export function gunSayisi(alis: Date, iade: Date): number {
  const fark = iade.getTime() - alis.getTime() - TOLERANS_MS;
  return Math.max(1, Math.ceil(fark / GUN_MS));
}

export function sezonKatsayisi(alis: Date): number {
  const ay = new Date(alis.getTime() + 3 * SAAT_MS).getUTCMonth() + 1;
  if (ay === 7 || ay === 8) return 1.3;
  if (ay === 6 || ay === 9) return 1.15;
  return 1;
}

export function indirimOrani(gun: number): number {
  if (gun >= 14) return 0.15;
  if (gun >= 7) return 0.1;
  return 0;
}

export type HizmetSecimi = { ad: string; fiyat: number; ucretTipi: "GUNLUK" | "TEK_SEFER"; adet: number };

export type FiyatDokumu = {
  gun: number;
  gunlukTaban: number;
  sezon: number;
  gunlukFiyat: number;
  kiraBrut: number;
  indirim: number;
  kira: number;
  hizmetler: { ad: string; tutar: number; aciklama: string }[];
  toplam: number;
  kapora: number;
  depozito: number;
  kmHakki: number;
};

const yuvarla = (x: number) => Math.round(x);

export function fiyatHesapla(
  sinif: { gunlukFiyat: number; depozito: number; gunlukKmLimiti: number },
  alis: Date,
  iade: Date,
  hizmetler: HizmetSecimi[] = [],
): FiyatDokumu {
  const gun = gunSayisi(alis, iade);
  const sezon = sezonKatsayisi(alis);
  const gunlukFiyat = yuvarla(sinif.gunlukFiyat * sezon);
  const kiraBrut = gunlukFiyat * gun;
  const indirim = yuvarla(kiraBrut * indirimOrani(gun));
  const kira = kiraBrut - indirim;
  const hz = hizmetler
    .filter((h) => h.adet > 0)
    .map((h) => {
      const tutar = h.ucretTipi === "GUNLUK" ? h.fiyat * gun * h.adet : h.fiyat * h.adet;
      const aciklama = h.ucretTipi === "GUNLUK" ? `${gun} gün × ${h.fiyat.toLocaleString("tr-TR")} TL` : "tek sefer";
      return { ad: h.adet > 1 ? `${h.ad} (${h.adet} adet)` : h.ad, tutar, aciklama };
    });
  const toplam = kira + hz.reduce((t, h) => t + h.tutar, 0);
  const depozitoSiniri = (gun <= 6 ? 3 : 7) * gunlukFiyat;
  const depozito = Math.min(sinif.depozito, depozitoSiniri);
  const gunlukKm = gun >= 7 ? Math.max(100, sinif.gunlukKmLimiti) : Math.max(150, sinif.gunlukKmLimiti);
  return {
    gun, gunlukTaban: sinif.gunlukFiyat, sezon, gunlukFiyat, kiraBrut, indirim, kira, hizmetler: hz, toplam,
    kapora: gunlukFiyat, depozito, kmHakki: gunlukKm * gun,
  };
}

/** İade sırasında ek ücretler (İG-11) */
export function ekUcretHesapla(p: {
  planlananIade: Date; gercekIade: Date; cikisKm: number; donusKm: number; cikisYakit: number; donusYakit: number;
  kmHakki: number; kmAsimUcreti: number; gunlukFiyat: number;
}) {
  const kalemler: { ad: string; tutar: number; aciklama: string }[] = [];
  const yapilanKm = Math.max(0, p.donusKm - p.cikisKm);
  const asim = Math.max(0, yapilanKm - p.kmHakki);
  if (asim > 0) kalemler.push({ ad: "Km aşımı", tutar: asim * p.kmAsimUcreti, aciklama: `${asim} km × ${p.kmAsimUcreti} TL` });
  const yakitFark = Math.max(0, p.cikisYakit - p.donusYakit);
  if (yakitFark > 0) kalemler.push({ ad: "Yakıt / şarj farkı", tutar: yakitFark * YAKIT_BIRIM_UCRET, aciklama: `${yakitFark}/8 × ${YAKIT_BIRIM_UCRET} TL` });
  const gecikme = p.gercekIade.getTime() - p.planlananIade.getTime() - TOLERANS_MS;
  if (gecikme > 0) {
    const ekGun = Math.ceil(gecikme / GUN_MS);
    kalemler.push({ ad: "Geç iade", tutar: ekGun * p.gunlukFiyat, aciklama: `1 saatlik toleransı aşan gecikme, ${ekGun} gün` });
  }
  return { yapilanKm, kalemler, toplam: kalemler.reduce((t, k) => t + k.tutar, 0) };
}
