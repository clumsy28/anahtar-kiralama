import Link from "next/link";
import { rezervasyonIptal } from "@/app/(site)/hesap/islemler";
import { db } from "@/lib/db";
import { REZERVASYON_DURUMU, tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { BEKLEME_SURESI_MS, iptalUcreti } from "@/lib/kurallar";
import { yaz } from "@/lib/zaman";
import { DurumEtiketi, Plaka } from "./ortak";

export const rezervasyonGetir = (no: string) =>
  db.rezervasyon.findUnique({
    where: { rezervasyonNo: no.trim().toUpperCase() },
    include: { musteri: true, surucu: true, arac: true, sinif: true, alisSube: true, iadeSube: true, hizmetler: { include: { hizmet: true } }, odemeler: true },
  });

type Rz = NonNullable<Awaited<ReturnType<typeof rezervasyonGetir>>>;

/** Müşterinin gördüğü rezervasyon ayrıntısı: hem "Hesabım" hem de üye olmadan sorgulama sayfasında kullanılır. */
export function RezervasyonAyrinti({ rz, soyad, donus }: { rz: Rz; soyad?: string; donus: string }) {
  const f = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: Number(rz.sinif.depozito), gunlukKmLimiti: rz.sinif.gunlukKmLimiti }, rz.alisZamani, rz.iadeZamani);
  const basarili = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "BASARILI").reduce((t, o) => t + Number(o.tutar), 0);
  const iadeEdilen = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "IADE").reduce((t, o) => t + Number(o.tutar), 0);
  const ucret = iptalUcreti(rz.alisZamani, f.gunlukFiyat);
  const simdi = new Date();
  const iptalEdilebilir = ["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum) && rz.alisZamani > simdi;
  const odemeBekliyor = rz.durum === "BEKLEMEDE" && simdi.getTime() - rz.olusturmaZamani.getTime() < BEKLEME_SURESI_MS;
  const aracGoster = rz.arac && ["KIRADA", "TAMAMLANDI"].includes(rz.durum);

  return (
    <div className="rz-ayrinti">
      <div className="rz-bas">
        <div>
          <span className="rz-no">Rezervasyon no</span>
          <h2>{rz.rezervasyonNo}</h2>
        </div>
        <DurumEtiketi tablo={REZERVASYON_DURUMU} durum={rz.durum} />
      </div>

      <div className="rz-rota">
        <div><b>Alış</b><strong>{rz.alisSube.ad}</strong>{yaz.uzun(rz.alisZamani)}</div>
        <div className="ok" aria-hidden="true">→</div>
        <div><b>İade</b><strong>{rz.iadeSube.ad}</strong>{yaz.uzun(rz.iadeZamani)}</div>
      </div>

      <div className="bilgi-izgara">
        <div><b>Araç sınıfı</b>{rz.sinif.ad}<br /><span className="soluk">{rz.sinif.ornekler}</span></div>
        <div><b>Sürücü</b>{rz.surucu?.adSoyad ?? rz.musteri.adUnvan}</div>
        {aracGoster && rz.arac && <div><b>Araç</b><Plaka plaka={rz.arac.plaka} /> {rz.arac.markaModel}</div>}
        <div><b>Ek hizmetler</b>{rz.hizmetler.length ? rz.hizmetler.map((h) => h.hizmet.ad).join(", ") : "Yok"}</div>
      </div>

      <div className="rz-odeme">
        <div className="kalem"><span>Toplam kira bedeli ({f.gun} gün)</span><span>{tl(Number(rz.tutar))}</span></div>
        <div className="kalem"><span>Ödenen kapora</span><span>{basarili ? tl(basarili) : "Ödenmedi"}</span></div>
        {rz.durum === "IPTAL"
          ? <div className="kalem"><span>Kartınıza iade edilen</span><span>{tl(iadeEdilen)}</span></div>
          : <div className="kalem"><span>Teslimde ödenecek</span><span>{tl(Math.max(0, Number(rz.tutar) - basarili))}</span></div>}
        <p className="soluk">Teslimde kartınızdan {tl(f.depozito)} depozito provizyonu alınır. Toplam {f.kmHakki.toLocaleString("tr-TR")} km kullanım hakkınız vardır.</p>
      </div>

      {rz.durum === "IPTAL" && rz.iptalNedeni && <p className="soluk">İptal: {rz.iptalNedeni}{rz.iptalZamani ? `, ${yaz.tarihSaat(rz.iptalZamani)}` : ""}</p>}

      {(odemeBekliyor || iptalEdilebilir) && (
        <div className="rz-eylem">
          {odemeBekliyor && <Link className="dugme" href={`/odeme/${rz.rezervasyonNo}`}>Kapora ödemesini tamamla</Link>}
          {iptalEdilebilir && (
            <form action={rezervasyonIptal}>
              <input type="hidden" name="no" value={rz.rezervasyonNo} />
              {soyad && <input type="hidden" name="soyad" value={soyad} />}
              <input type="hidden" name="donus" value={donus} />
              <button className="dugme tehlike" type="submit">Rezervasyonu iptal et</button>
            </form>
          )}
          {iptalEdilebilir && (
            <span className="soluk">
              {ucret === 0 || basarili === 0
                ? "Alışa 24 saatten fazla olduğu için iptal ücretsizdir."
                : `Alışa 24 saatten az kaldığı için ${tl(Math.min(ucret, basarili))} kesinti uygulanır.`}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
