import "server-only";
import { db } from "./db";
import { BAKIM_TURU, tl } from "./etiketler";
import { depozitoSonTarihi, itirazSonTarihi, yonetmelikUyarisi } from "./kurallar";
import { GUN_MS, gunEkle, yaz } from "./zaman";

export type Uyari = { onem: number; renk: "kirmizi" | "sari" | "mavi"; baslik: string; ayrinti: string; href?: string };

/** "Dikkat isteyenler" listesi: Bugün ekranı ve zamanlanmış görev (UC-21) aynı kuralları kullanır. */
export async function uyarilariGetir(simdi = new Date()): Promise<Uyari[]> {
  const u: Uyari[] = [];
  const kalanGun = (d: Date) => Math.ceil((d.getTime() - simdi.getTime()) / GUN_MS);
  const buYil = Number(new Intl.DateTimeFormat("en", { timeZone: "Europe/Istanbul", year: "numeric" }).format(simdi));

  const cezalar = await db.ceza.findMany({ where: { tur: "TRAFIK", durum: "ESLESTIRILDI" }, include: { arac: true } });
  for (const c of cezalar) {
    const son = itirazSonTarihi(c.tebligTarihi);
    const g = kalanGun(son);
    if (g <= 7) u.push({ onem: g <= 3 ? 0 : 2, renk: g <= 3 ? "kirmizi" : "sari", href: `/panel/cezalar/${c.id}`,
      baslik: g < 0 ? "Ceza itiraz süresi geçti" : `Ceza itiraz süresi ${g} gün sonra doluyor`,
      ayrinti: `${c.arac.plaka}, ${c.aciklama ?? "trafik cezası"}, ${tl(Number(c.tutar))}. Son gün ${yaz.tarih(son)}.` });
  }

  const bakimlar = await db.bakim.findMany({ where: { gecerlilikBitis: { lte: gunEkle(simdi, 30) } }, include: { arac: true }, orderBy: { gecerlilikBitis: "asc" } });
  for (const b of bakimlar) {
    const g = kalanGun(b.gecerlilikBitis!);
    u.push({ onem: g < 0 ? 0 : g <= 14 ? 1 : 3, renk: g <= 14 ? (g < 0 ? "kirmizi" : "sari") : "sari", href: `/panel/filo/${b.aracId}`,
      baslik: g < 0 ? `${BAKIM_TURU[b.tur]} süresi geçti` : `${BAKIM_TURU[b.tur]} ${g} gün içinde bitiyor`,
      ayrinti: `${b.arac.plaka} ${b.arac.markaModel}, son gün ${yaz.tarih(b.gecerlilikBitis!)}.` });
  }

  const acikDepozito = await db.kiralama.findMany({
    where: { durum: "KAPANDI", depozitoIadeZamani: null }, include: { formlar: { where: { tip: "IADE" } }, rezervasyon: true },
  });
  for (const k of acikDepozito) {
    const iade = k.formlar[0]?.zaman ?? k.rezervasyon.iadeZamani;
    const son = depozitoSonTarihi(iade);
    const g = kalanGun(son);
    u.push({ onem: g <= 1 ? 1 : 4, renk: g <= 1 ? "kirmizi" : "mavi", href: `/panel/kiralamalar/${k.id}`,
      baslik: g <= 0 ? "Depozito iadesi bugün son gün" : `Depozito iadesi için ${g} gün kaldı`,
      ayrinti: `Sözleşme ${k.sozlesmeNo}, iade ${yaz.kisa(iade)}. HGS geçişleri kontrol edildikten sonra provizyon kaldırılmalı.` });
  }

  const araclar = await db.arac.findMany({ where: { durum: { not: "PASIF" } }, include: { bakimlar: { where: { tur: "PERIYODIK" }, orderBy: { islemTarihi: "desc" }, take: 1 } } });
  for (const a of araclar) {
    for (const m of yonetmelikUyarisi(a, buYil)) u.push({ onem: 5, renk: "mavi", href: `/panel/filo/${a.id}`, baslik: "Yönetmelik sınırına yaklaşan araç", ayrinti: `${a.plaka}: ${m}.` });
    const sonrakiKm = a.bakimlar[0]?.sonrakiKm;
    if (sonrakiKm && sonrakiKm - a.km <= 1500) u.push({ onem: 3, renk: "sari", href: `/panel/filo/${a.id}`, baslik: "Periyodik bakım zamanı geldi",
      ayrinti: `${a.plaka}: ${a.km.toLocaleString("tr-TR")} km, bakım ${sonrakiKm.toLocaleString("tr-TR")} km'de.` });
  }
  const hazirlik = araclar.filter((a) => a.durum === "HAZIRLIKTA").length;
  if (hazirlik) u.push({ onem: 6, renk: "mavi", href: "/panel/filo?durum=HAZIRLIKTA", baslik: `${hazirlik} araç hazırlıkta`, ayrinti: "Temizlik bitince araç müsait duruma alınmalı." });
  return u.sort((a, b) => a.onem - b.onem);
}
