"use client";

import { useActionState, useState } from "react";
import { FotoAlani, Kroki, YakitSecici, type Foto, type HasarNoktasi } from "@/components/belge";
import { ekUcretHesapla } from "@/lib/fiyat";
import { iadeTamamla, type IadeDurumu } from "./islemler";

const tl = (x: number) => `${Math.round(x).toLocaleString("tr-TR")} TL`;

export function IadeFormu(p: {
  kiralamaId: number; mevcut: HasarNoktasi[]; teslimKm: number; teslimYakit: number; planlananIadeISO: string; simdiISO: string;
  kmHakki: number; kmAsimUcreti: number; gunlukFiyat: number;
}) {
  const [d, eylem, bekliyor] = useActionState<IadeDurumu, FormData>(iadeTamamla.bind(null, p.kiralamaId), {});
  const [km, setKm] = useState(p.teslimKm);
  const [yakit, setYakit] = useState(p.teslimYakit);
  const [hasarlar, setHasarlar] = useState<HasarNoktasi[]>([]);
  const [fotolar, setFotolar] = useState<Foto[]>([]);
  const ek = ekUcretHesapla({ planlananIade: new Date(p.planlananIadeISO), gercekIade: new Date(p.simdiISO), cikisKm: p.teslimKm, donusKm: km,
    cikisYakit: p.teslimYakit, donusYakit: yakit, kmHakki: p.kmHakki, kmAsimUcreti: p.kmAsimUcreti, gunlukFiyat: p.gunlukFiyat });
  return (
    <form action={eylem} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <input type="hidden" name="hasarlar" value={JSON.stringify(hasarlar)} />
      <input type="hidden" name="fotolar" value={JSON.stringify(fotolar)} />
      <input type="hidden" name="yakit" value={yakit} />
      <input type="hidden" name="onizleme" value={p.simdiISO} />
      <div className="belge">
        <section className="kart">
          <h2>Hasar karşılaştırması</h2>
          <p className="ac">Gri noktalar teslimde var olan açık hasarlardır. Bu iadede yeni bir hasar görürseniz krokide yerini işaretleyin; hasar bedeli ancak bağımsız ekspertiz raporuyla yansıtılabilir.</p>
          <Kroki mevcut={p.mevcut} yeniler={hasarlar} degisti={setHasarlar} />
        </section>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <section className="kart">
            <div className="izgara2">
              <div className="alan"><label htmlFor="km">İade kilometresi</label><input id="km" name="km" type="number" min={p.teslimKm} value={km} onChange={(e) => setKm(Number(e.target.value))} required />
                <span className="ipucu">Teslimde {p.teslimKm.toLocaleString("tr-TR")} km; kullanım {Math.max(0, km - p.teslimKm).toLocaleString("tr-TR")} km, hak {p.kmHakki.toLocaleString("tr-TR")} km.</span></div>
              <div className="alan"><span className="baslik">Yakıt / şarj seviyesi</span><YakitSecici deger={yakit} degisti={setYakit} /><span className="ipucu">Teslimde {p.teslimYakit}/8, şimdi {yakit}/8.</span></div>
            </div>
            <FotoAlani fotolar={fotolar} degisti={setFotolar} yuvalar={["Ön", "Arka", "Sol", "Sağ", "İç mekân", "Gösterge", "Hasar 1", "Hasar 2"]} />
          </section>
          <section className="kart">
            <h2>Hesap dökümü</h2>
            {ek.kalemler.length === 0 ? <p className="basari-kutusu">Ek ücret yok.</p> : ek.kalemler.map((x) => (
              <div className="kalem" style={{ padding: "4px 0" }} key={x.ad}><span>{x.ad}<small>{x.aciklama}</small></span><span>{tl(x.tutar)}</span></div>
            ))}
            {ek.toplam > 0 && <div className="kalem toplam" style={{ padding: "8px 0 0" }}><span>Ek ücret toplamı</span><span>{tl(ek.toplam)}</span></div>}
            <p style={{ fontSize: 13, color: "var(--gri)" }}>Depozito provizyonu, iadeden sonraki günlerde HGS geçişleri kontrol edildikten sonra en geç 7 gün içinde kaldırılır.</p>
            <label className="onay-kutusu"><input type="checkbox" name="musteriOnay" /><span>Müşteri iade belgesini ve hesap dökümünü gördü.</span></label>
          </section>
        </div>
      </div>
      {d.hata && <div className="hata-kutusu" role="alert">{d.hata}</div>}
      <div className="alt-eylem"><button className="dugme" type="submit" disabled={bekliyor} style={{ padding: "14px 22px 12px", fontSize: 16 }}>{bekliyor ? "Kaydediliyor…" : "İadeyi tamamla"}</button></div>
    </form>
  );
}
