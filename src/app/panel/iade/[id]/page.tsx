import Link from "next/link";
import { Suspense } from "react";
import { Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { fiyatHesapla } from "@/lib/fiyat";
import { yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";
import { IadeFormu } from "./IadeFormu";
import { kayitNo } from "@/lib/adres";

export const metadata = { title: "Taşıt iade belgesi" };

async function Icerik({ params }: { params: Promise<{ id: string }> }) {
  const k = await kullaniciGetir();
  const { id } = await params;
  const kir = await db.kiralama.findUnique({
    where: { id: kayitNo(id) },
    include: { formlar: true, rezervasyon: { include: { sinif: true, musteri: true, surucu: true, iadeSube: true, arac: { include: { hasarlar: { where: { durum: "ACIK" }, orderBy: { tespitZamani: "asc" } } } } } } },
  });
  if (!kir) return <div className="hata-kutusu">Kiralama bulunamadı.</div>;
  if (kir.durum !== "ACIK") return <div className="uyari-kutusu">Bu kiralama kapanmış. <Link href={`/panel/kiralamalar/${kir.id}`}>Kiralamayı aç</Link></div>;
  const rz = kir.rezervasyon, teslim = kir.formlar.find((x) => x.tip === "TESLIM")!;
  const f = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani);
  const simdi = new Date();
  return (
    <>
      <div className="belge-bar">
        <div className="sol">
          {rz.arac && <Plaka plaka={rz.arac.plaka} buyuk />}
          <div><h1>Taşıt iade belgesi</h1><span className="ince">{rz.arac?.markaModel}. Sözleşme {kir.sozlesmeNo}, {(rz.surucu?.adSoyad ?? rz.musteri.adUnvan).replace(/\.$/, "")}. Planlanan iade {yaz.tarihSaat(rz.iadeZamani)}, {rz.iadeSube.ad}</span></div>
        </div>
        <span className="ince">{k.subeAd}, {yaz.tarihSaat(simdi)}</span>
      </div>
      <IadeFormu kiralamaId={kir.id} teslimKm={teslim.km} teslimYakit={teslim.yakitSeviyesi} planlananIadeISO={rz.iadeZamani.toISOString()} simdiISO={simdi.toISOString()}
        kmHakki={f.kmHakki} kmAsimUcreti={Number(rz.sinif.kmAsimUcreti)} gunlukFiyat={f.gunlukFiyat}
        mevcut={(rz.arac?.hasarlar ?? []).map((h) => ({ id: h.id, bolge: h.bolge, tur: h.tur, x: h.konumX, y: h.konumY }))} />
    </>
  );
}

export default function Iade({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Yukleniyor />}><Icerik params={params} /></Suspense>;
}
