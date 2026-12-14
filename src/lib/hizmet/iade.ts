import "server-only";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { ekUcretHesapla, fiyatHesapla } from "@/lib/fiyat";
import { gunlugeYaz } from "@/lib/yetki";
import type { FotoGirdisi, HasarGirdisi } from "./belge";
import { HizmetHatasi, kaynakNotu, sinifFiyatGirdisi, type IslemKaynagi } from "./ortak";

/** İade belgesini açmak için kiralama, teslimdeki km/yakıt, km hakkı ve aracın açık hasarları. */
export async function iadeBilgisi(kiralamaId: number) {
  const kir = await db.kiralama.findUnique({
    where: { id: kiralamaId },
    include: { formlar: true, rezervasyon: { include: { sinif: true, musteri: true, surucu: true, iadeSube: true, arac: { include: { hasarlar: { where: { durum: "ACIK" }, orderBy: { tespitZamani: "asc" } } } } } } },
  });
  if (!kir) return null;
  const rz = kir.rezervasyon, teslim = kir.formlar.find((x) => x.tip === "TESLIM") ?? null;
  const f = fiyatHesapla(sinifFiyatGirdisi(rz.sinif), rz.alisZamani, rz.iadeZamani);
  return { kir, rz, teslim, f };
}

type Bilgi = NonNullable<Awaited<ReturnType<typeof iadeBilgisi>>>;

/** UC-12 Ek ücret hesabı: km aşımı, yakıt farkı ve 1 saatlik toleransı aşan gecikme (İG-11). */
export function ekUcretOnizleme(b: Bilgi, km: number, yakit: number, simdi = new Date()) {
  if (!b.teslim) throw new HizmetHatasi("Teslim belgesi bulunamadı.", 409);
  return ekUcretHesapla({
    planlananIade: b.rz.iadeZamani, gercekIade: simdi, cikisKm: b.teslim.km, donusKm: km, cikisYakit: b.teslim.yakitSeviyesi,
    donusYakit: yakit, kmHakki: b.f.kmHakki, kmAsimUcreti: Number(b.rz.sinif.kmAsimUcreti), gunlukFiyat: b.f.gunlukFiyat,
  });
}

export type IadeGirdisi = { km: number; yakit: number; musteriOnay: boolean; hasarlar: HasarGirdisi[]; fotolar: FotoGirdisi[] };

/** UC-10 Aracı İade Al (UC-11 hasar kaydı ve UC-12 ek ücret hesabı dahil). */
export async function iadeTamamla(kiralamaId: number, g: IadeGirdisi, personelId: number, kaynak: IslemKaynagi) {
  const b = await iadeBilgisi(kiralamaId);
  if (!b || b.kir.durum !== "ACIK") throw new HizmetHatasi("Bu kiralama zaten kapanmış.", 409);
  const { kir, rz, teslim } = b;
  if (!teslim || !rz.arac) throw new HizmetHatasi("Teslim belgesi bulunamadı.", 409);
  const arac = rz.arac;
  if (!Number.isFinite(g.km) || g.km < teslim.km) throw new HizmetHatasi(`İade km'si teslimdeki km'den (${teslim.km.toLocaleString("tr-TR")}) düşük olamaz.`);
  if (!(g.yakit >= 0 && g.yakit <= 8)) throw new HizmetHatasi("Yakıt seviyesini seçin.");
  if (!g.musteriOnay) throw new HizmetHatasi("Müşterinin iade belgesini ve hesap dökümünü gördüğünü işaretleyin.");
  const simdi = new Date();
  const ek = ekUcretOnizleme(b, g.km, g.yakit, simdi);
  await db.$transaction(async (tx) => {
    const form = await tx.kontrolFormu.create({ data: { kiralamaId: kir.id, personelId, tip: "IADE", zaman: simdi, km: g.km, yakitSeviyesi: g.yakit } });
    for (const h of g.hasarlar) await tx.hasar.create({ data: { aracId: arac.id, formId: form.id, bolge: h.bolge, tur: h.tur, konumX: h.x, konumY: h.y, durum: "ACIK" } });
    if (g.fotolar.length) await tx.fotograf.createMany({ data: g.fotolar.map((p) => ({ formId: form.id, aciklama: p.aciklama, dosyaYolu: p.veri })) });
    if (ek.toplam > 0) await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "EK_UCRET", tutar: ek.toplam, yontem: "KART", posReferans: `TEST-${Date.now() % 1_000_000}`, durum: "BASARILI" } });
    await tx.kiralama.update({ where: { id: kir.id }, data: { durum: "KAPANDI", toplamTutar: Number(kir.toplamTutar) + ek.toplam } });
    await tx.rezervasyon.update({ where: { id: rz.id }, data: { durum: "TAMAMLANDI" } });
    await tx.arac.update({ where: { id: arac.id }, data: { km: g.km, durum: g.hasarlar.length ? "BAKIMDA" : "HAZIRLIKTA", subeId: rz.iadeSubeId } });
    await bildir(tx, { musteriId: rz.musteriId, eposta: rz.musteri.eposta, konu: `Taşıt iade belgeniz ve hesap dökümü (${kir.sozlesmeNo})`,
      icerik: `İade: ${g.km.toLocaleString("tr-TR")} km (${ek.yapilanKm.toLocaleString("tr-TR")} km kullanım), yakıt ${g.yakit}/8. ${ek.kalemler.length ? `Ek ücretler: ${ek.kalemler.map((x) => `${x.ad} ${tl(x.tutar)}`).join(", ")}.` : "Ek ücret yok."} ${g.hasarlar.length ? "Yeni hasar kaydedildi; bağımsız ekspertiz raporu çıkmadan size bir bedel yansıtılmaz." : ""} Depozito provizyonu en geç 7 gün içinde kaldırılacaktır.` });
  });
  await gunlugeYaz(personelId, "IADE", `${kir.sozlesmeNo} iade alındı, ek ücret ${tl(ek.toplam)}${g.hasarlar.length ? `, ${g.hasarlar.length} yeni hasar` : ""}${kaynakNotu(kaynak)}`);
  return { kiralamaId: kir.id, sozlesmeNo: kir.sozlesmeNo, ekUcret: ek };
}
