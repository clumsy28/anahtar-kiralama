import { db } from "./db";
import { TR_OFSET_DK, trTarihSaat } from "./zaman";

export type AramaParam = { alisSube: number; iadeSube: number; alis: Date; iade: Date };

/** URL'deki arama parametrelerini doğrular; hatalıysa kullanıcıya gösterilecek mesajı döner. */
export function aramaCoz(sp: Record<string, string | string[] | undefined>): { p?: AramaParam; hata?: string; ham: Record<string, string> } {
  const al = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) ?? "";
  const ham = { alisSube: al("alisSube"), iadeSube: al("iadeSube"), alisTarih: al("alisTarih"), alisSaat: al("alisSaat") || "10:00", iadeTarih: al("iadeTarih"), iadeSaat: al("iadeSaat") || "10:00" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ham.alisTarih) || !/^\d{4}-\d{2}-\d{2}$/.test(ham.iadeTarih)) return { hata: "Alış ve iade tarihlerini seçin.", ham };
  if (!/^\d{2}:\d{2}$/.test(ham.alisSaat) || !/^\d{2}:\d{2}$/.test(ham.iadeSaat)) return { hata: "Saat biçimi hatalı.", ham };
  const alis = trTarihSaat(ham.alisTarih, ham.alisSaat);
  const iade = trTarihSaat(ham.iadeTarih, ham.iadeSaat);
  if (Number.isNaN(alis.getTime()) || Number.isNaN(iade.getTime())) return { hata: "Tarih okunamadı.", ham };
  if (alis.getTime() < Date.now() + 60 * 60 * 1000) return { hata: "Alış zamanı en erken 1 saat sonrası olabilir.", ham };
  if (iade.getTime() - alis.getTime() < 24 * 60 * 60 * 1000) return { hata: "İade zamanı alıştan en az 24 saat sonra olmalı.", ham };
  if (iade.getTime() - alis.getTime() > 29 * 24 * 60 * 60 * 1000) return { hata: "Çevrim içi rezervasyon en fazla 29 gün içindir. Daha uzun kiralamalar için şubeyle görüşün.", ham };
  const alisSube = Number(ham.alisSube), iadeSube = Number(ham.iadeSube);
  if (!alisSube || !iadeSube) return { hata: "Alış ve iade noktasını seçin.", ham };
  return { p: { alisSube, iadeSube, alis, iade }, ham };
}

export function aramaSorgusu(ham: Record<string, string>, ek: Record<string, string | number> = {}) {
  return new URLSearchParams({ ...ham, ...Object.fromEntries(Object.entries(ek).map(([k, v]) => [k, String(v)])) }).toString();
}

/** Şubenin çalışma saatini ("08.00–21.00") dakika aralığına çevirir. Saat yazmıyorsa (ör. "7/24") kısıt yoktur. */
export function calismaAraligi(saatler: string | null): [number, number] | null {
  const m = (saatler ?? "").match(/(\d{1,2})[.:](\d{2})\s*[–-]\s*(\d{1,2})[.:](\d{2})/);
  return m ? [Number(m[1]) * 60 + Number(m[2]), Number(m[3]) * 60 + Number(m[4])] : null;
}

/** Verilen an şubenin çalışma saatleri içinde mi (İstanbul saatiyle)? */
export function subeAcikMi(saatler: string | null, zaman: Date): boolean {
  const a = calismaAraligi(saatler);
  if (!a) return true;
  const d = new Date(zaman.getTime() + TR_OFSET_DK * 60_000);
  const dk = d.getUTCHours() * 60 + d.getUTCMinutes();
  return dk >= a[0] && dk <= a[1];
}

/** Aramadaki şubelerin var olduğunu ve alış/iade saatlerinin şubelerin çalışma saatine uyduğunu denetler. */
export async function subeDenetle(p: AramaParam): Promise<string | null> {
  const subeler = await db.sube.findMany({ where: { id: { in: [p.alisSube, p.iadeSube] } } });
  const alis = subeler.find((s) => s.id === p.alisSube), iade = subeler.find((s) => s.id === p.iadeSube);
  if (!alis || !iade) return "Alış veya iade noktası bulunamadı. Lütfen aramayı yeniden yapın.";
  if (!subeAcikMi(alis.saatler, p.alis)) return `${alis.ad} şubesi ${alis.saatler} saatleri arasında açık; alış saatini bu aralıkta seçin.`;
  if (!subeAcikMi(iade.saatler, p.iade)) return `${iade.ad} şubesi ${iade.saatler} saatleri arasında açık; iade saatini bu aralıkta seçin.`;
  return null;
}
