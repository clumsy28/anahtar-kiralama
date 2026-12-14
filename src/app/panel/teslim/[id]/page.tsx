import Link from "next/link";
import { Suspense } from "react";
import { Plaka, Yukleniyor } from "@/components/ortak";
import { tl } from "@/lib/etiketler";
import { teslimBilgisi } from "@/lib/hizmet/teslim";
import { yaz } from "@/lib/zaman";
import { kullaniciGetir } from "@/lib/yetki";
import { TeslimFormu } from "./TeslimFormu";

export const metadata = { title: "Taşıt teslim belgesi" };

async function Icerik({ params }: { params: Promise<{ id: string }> }) {
  const k = await kullaniciGetir();
  const { id } = await params;
  const bilgi = await teslimBilgisi(Number(id));
  const rz = bilgi?.rz;
  if (!rz) return <div className="hata-kutusu">Rezervasyon bulunamadı.</div>;
  if (rz.durum !== "ONAYLANDI" || !rz.arac) {
    return <div className="uyari-kutusu">Bu rezervasyon teslime uygun değil. <Link href={`/panel/rezervasyonlar/${rz.id}`}>Rezervasyona dön</Link> (araç atanmış ve durum &quot;Onaylandı&quot; olmalı).</div>;
  }
  const { f, kabisMetni } = bilgi!;
  return (
    <>
      <div className="belge-bar">
        <div className="sol">
          <Plaka plaka={rz.arac.plaka} buyuk />
          <div><h1>Taşıt teslim belgesi</h1><span className="ince">{rz.arac.markaModel}, {rz.arac.modelYili}, {rz.arac.renk?.toLowerCase()}. Rezervasyon {rz.rezervasyonNo}, {rz.surucu?.adSoyad ?? rz.musteri.adUnvan}</span></div>
        </div>
        <span className="ince">{k.subeAd}, {yaz.tarihSaat(new Date())}</span>
      </div>
      {!rz.musteri.adres && <div className="uyari-kutusu">Müşterinin tebligat adresi eksik. Adres olmadan trafik cezaları kiracıya yönlendirilemez (KTK md. 116); teslimden önce adresi alın.</div>}
      <TeslimFormu rezervasyonId={rz.id} sonKm={rz.arac.km} kabisMetni={kabisMetni} depozito={tl(f.depozito)} kalan={tl(bilgi!.kalan)}
        mevcut={rz.arac.hasarlar.map((h) => ({ id: h.id, bolge: h.bolge, tur: h.tur, x: h.konumX, y: h.konumY }))} />
    </>
  );
}

export default function Teslim({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<Yukleniyor />}><Icerik params={params} /></Suspense>;
}
