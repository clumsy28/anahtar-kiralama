import Link from "next/link";
import { Suspense } from "react";
import { Plaka, Yukleniyor } from "@/components/ortak";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { kimlikCoz } from "@/lib/kimlik";
import { teslimEngeli } from "@/lib/kurallar";
import { yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";
import { TeslimFormu } from "./TeslimFormu";
import { kayitNo } from "@/lib/adres";

export const metadata = { title: "Taşıt teslim belgesi" };

async function Icerik({ params }: { params: Promise<{ id: string }> }) {
  const k = await kullaniciGetir();
  const { id } = await params;
  const rz = await db.rezervasyon.findUnique({
    where: { id: kayitNo(id) },
    include: { arac: { include: { hasarlar: { where: { durum: "ACIK" }, orderBy: { tespitZamani: "asc" } } } }, sinif: true, musteri: true, surucu: true, alisSube: true, odemeler: true },
  });
  if (!rz) return <div className="hata-kutusu">Rezervasyon bulunamadı.</div>;
  if (rz.durum !== "ONAYLANDI" || !rz.arac) {
    return <div className="uyari-kutusu">Bu rezervasyon teslime uygun değil. <Link href={`/panel/rezervasyonlar/${rz.id}`}>Rezervasyona dön</Link> (araç atanmış ve durum &quot;Onaylandı&quot; olmalı).</div>;
  }
  const engel = await teslimEngeli(db, rz);
  const f = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani);
  const kapora = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "BASARILI").reduce((t, o) => t + Number(o.tutar), 0);
  const tc = rz.surucu ? kimlikCoz(rz.surucu.kimlikNo) : "";
  const kabisMetni = [
    `Plaka: ${rz.arac.plaka}`, `Sürücü: ${rz.surucu?.adSoyad ?? rz.musteri.adUnvan}`, `Kimlik no: ${tc}`,
    `Ehliyet no: ${rz.surucu?.ehliyetNo ?? ""}`, `Kiralama: ${yaz.tarihSaat(rz.alisZamani)} – ${yaz.tarihSaat(rz.iadeZamani)}`,
    `Telefon: ${rz.musteri.telefon}`, `Adres: ${rz.musteri.adres ?? ""}`,
  ].join("\n");
  return (
    <>
      <div className="belge-bar">
        <div className="sol">
          <Plaka plaka={rz.arac.plaka} buyuk />
          <div><h1>Taşıt teslim belgesi</h1><span className="ince">{rz.arac.markaModel}, {rz.arac.modelYili}, {rz.arac.renk?.toLowerCase()}. Rezervasyon {rz.rezervasyonNo}, {rz.surucu?.adSoyad ?? rz.musteri.adUnvan}</span></div>
        </div>
        <span className="ince">{k.subeAd}, {yaz.tarihSaat(new Date())}</span>
      </div>
      {engel && <div className="hata-kutusu">{engel} <Link href={`/panel/rezervasyonlar/${rz.id}`}>Rezervasyonda aracı değiştir</Link></div>}
      {!rz.musteri.adres && <div className="uyari-kutusu">Müşterinin tebligat adresi eksik. Adres olmadan trafik cezaları kiracıya yönlendirilemez (KTK md. 116); teslimden önce adresi alın.</div>}
      {!engel && <TeslimFormu rezervasyonId={rz.id} sonKm={rz.arac.km} kabisMetni={kabisMetni} depozito={tl(f.depozito)} kalan={tl(Number(rz.tutar) - kapora)}
        mevcut={rz.arac.hasarlar.map((h) => ({ id: h.id, bolge: h.bolge, tur: h.tur, x: h.konumX, y: h.konumY }))} />}
    </>
  );
}

export default function Teslim({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Yukleniyor />}><Icerik params={params} /></Suspense>;
}
