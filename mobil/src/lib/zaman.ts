/**
 * Türkiye saati sabit UTC+3'tür (yaz saati uygulaması yok). Sunucudaki lib/zaman.ts ile aynı yaklaşım:
 * tarihler cihazın saat diliminden bağımsız olarak İstanbul saatine göre yazılır.
 */
const OFSET = 3 * 3600_000;
export const GUN_MS = 24 * 3600_000;

const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const AY_KISA = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const GUNLER = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const GUN_KISA = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

const tr = (d: Date | string) => new Date(new Date(d).getTime() + OFSET);
const iki = (n: number) => String(n).padStart(2, "0");

/** "2026-12-26" biçiminde Türkiye tarihi */
export function gunAnahtari(d: Date | string): string {
  const t = tr(d);
  return `${t.getUTCFullYear()}-${iki(t.getUTCMonth() + 1)}-${iki(t.getUTCDate())}`;
}

export const yaz = {
  saat: (d: Date | string) => { const t = tr(d); return `${iki(t.getUTCHours())}:${iki(t.getUTCMinutes())}`; },
  kisa: (d: Date | string) => { const t = tr(d); return `${t.getUTCDate()} ${AY_KISA[t.getUTCMonth()]}`; },
  gunKisa: (d: Date | string) => GUN_KISA[tr(d).getUTCDay()],
  uzun: (d: Date | string) => { const t = tr(d); return `${t.getUTCDate()} ${AYLAR[t.getUTCMonth()]} ${GUNLER[t.getUTCDay()]}, ${yaz.saat(d)}`; },
  tarihSaat: (d: Date | string) => { const t = tr(d); return `${iki(t.getUTCDate())}.${iki(t.getUTCMonth() + 1)}.${t.getUTCFullYear()} ${yaz.saat(d)}`; },
};

/** Bugünden itibaren n gün sonrasının Türkiye tarihi */
export function gunSonra(n: number, simdi = new Date()): Date {
  return new Date(simdi.getTime() + n * GUN_MS);
}

/** "GG.AA.YYYY" → "YYYY-AA-GG" (geçersizse boş) */
export function tarihCevir(g: string): string {
  const m = g.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!m) return "";
  const [, gun, ay, yil] = m;
  const d = new Date(Date.UTC(Number(yil), Number(ay) - 1, Number(gun)));
  if (d.getUTCDate() !== Number(gun) || d.getUTCMonth() !== Number(ay) - 1) return "";
  return `${yil}-${iki(Number(ay))}-${iki(Number(gun))}`;
}

/** Yazarken "21031996" → "21.03.1996" */
export function tarihMaskesi(g: string): string {
  const r = g.replace(/\D/g, "").slice(0, 8);
  return [r.slice(0, 2), r.slice(2, 4), r.slice(4)].filter(Boolean).join(".");
}
