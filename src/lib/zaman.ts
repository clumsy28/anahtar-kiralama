// Türkiye 2016'dan beri yaz saati uygulamadığı için İstanbul saati sabit UTC+3'tür.
export const TR_OFSET_DK = 180;
const GUN_MS = 24 * 60 * 60 * 1000;
const SAAT_MS = 60 * 60 * 1000;

export { GUN_MS, SAAT_MS };

/** "2027-04-14" ve "10:00" (İstanbul saati) → Date */
export function trTarihSaat(tarih: string, saat = "10:00"): Date {
  return new Date(`${tarih}T${saat}:00+03:00`);
}

/** Date → İstanbul saatine göre "YYYY-MM-DD" */
export function trGunAnahtari(d: Date): string {
  const k = new Date(d.getTime() + TR_OFSET_DK * 60 * 1000);
  return k.toISOString().slice(0, 10);
}

/** Date → İstanbul saatine göre "HH:MM" */
export function trSaat(d: Date): string {
  const k = new Date(d.getTime() + TR_OFSET_DK * 60 * 1000);
  return k.toISOString().slice(11, 16);
}

/** Verilen anın İstanbul'daki gün başlangıcı (00:00) */
export function trGunBasi(d: Date = new Date()): Date {
  return trTarihSaat(trGunAnahtari(d), "00:00");
}

export function gunEkle(d: Date, gun: number): Date {
  return new Date(d.getTime() + gun * GUN_MS);
}

const fmtTarih = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric" });
const fmtKisa = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short" });
const fmtGunAdi = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", weekday: "long" });
const fmtTarihSaat = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
});

export const yaz = {
  tarih: (d: Date) => fmtTarih.format(d),
  kisa: (d: Date) => fmtKisa.format(d),
  gunAdi: (d: Date) => fmtGunAdi.format(d),
  tarihGun: (d: Date) => `${fmtTarih.format(d)} ${fmtGunAdi.format(d)}`,
  saat: (d: Date) => trSaat(d).replace(":", "."),
  tarihSaat: (d: Date) => fmtTarihSaat.format(d).replace(" ", " ").replace(":", "."),
  uzun: (d: Date) => `${fmtTarih.format(d)} ${fmtGunAdi.format(d)}, ${trSaat(d).replace(":", ".")}`,
};

/** İki tarih arasındaki tam yıl farkı (yaş, ehliyet yılı) */
export function yilFarki(eski: Date, yeni: Date): number {
  let y = yeni.getUTCFullYear() - eski.getUTCFullYear();
  const m = yeni.getUTCMonth() - eski.getUTCMonth();
  if (m < 0 || (m === 0 && yeni.getUTCDate() < eski.getUTCDate())) y--;
  return y;
}
