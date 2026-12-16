"use client";

import { useActionState, useState, useTransition } from "react";
import { FotoAlani, Kroki, YakitSecici, type Foto, type HasarNoktasi } from "@/components/belge";
import { kabisTestBildirimi, onayKoduGonder, teslimTamamla, type TeslimDurumu } from "./islemler";

export function TeslimFormu(p: { rezervasyonId: number; sonKm: number; mevcut: HasarNoktasi[]; kabisMetni: string; depozito: string; kalan: string }) {
  const [d, eylem, bekliyor] = useActionState<TeslimDurumu, FormData>(teslimTamamla.bind(null, p.rezervasyonId), {});
  const [hasarlar, setHasarlar] = useState<HasarNoktasi[]>([]);
  const [fotolar, setFotolar] = useState<Foto[]>([]);
  const [yakit, setYakit] = useState(8);
  const [kabis, setKabis] = useState("");
  const [kod, setKod] = useState("");
  const [kimlik, setKimlik] = useState(false);
  const [provizyon, setProvizyon] = useState(false);
  const [kopyalandi, setKopyalandi] = useState(false);
  const [kodDurumu, setKodDurumu] = useState<TeslimDurumu>({});
  const [kodGonderiliyor, baslat] = useTransition();
  const [kabisHata, setKabisHata] = useState("");
  const [kabisBekliyor, kabisBaslat] = useTransition();
  const kabisGecerli = /^[0-9A-Za-z-]{5,30}$/.test(kabis.trim());
  const hazir = kabisGecerli && kod.length === 6 && kimlik && provizyon;

  return (
    <form action={eylem} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <input type="hidden" name="hasarlar" value={JSON.stringify(hasarlar)} />
      <input type="hidden" name="fotolar" value={JSON.stringify(fotolar)} />
      <input type="hidden" name="yakit" value={yakit} />
      <div className="belge">
        <section className="kart">
          <h2>Hasar krokisi</h2>
          <p className="ac">Önceki kiralamalardan kalan açık hasarlar gri, bu teslimde eklenenler kırmızı gösterilir. Yeni hasar için krokide ilgili yere dokunun.</p>
          <Kroki mevcut={p.mevcut} yeniler={hasarlar} degisti={setHasarlar} />
        </section>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <section className="kart">
            <div className="izgara2">
              <div className="alan"><label htmlFor="km">Kilometre</label><input id="km" name="km" type="number" min={p.sonKm} defaultValue={p.sonKm} required />
                <span className="ipucu">Son kayıt {p.sonKm.toLocaleString("tr-TR")} km.</span></div>
              <div className="alan"><span className="baslik">Yakıt / şarj seviyesi</span><YakitSecici deger={yakit} degisti={setYakit} /><span className="ipucu">{yakit}/8; iadede aynı seviye beklenir.</span></div>
            </div>
            <FotoAlani fotolar={fotolar} degisti={setFotolar} yuvalar={["Ön", "Arka", "Sol", "Sağ", "İç mekân", "Gösterge", "Hasar 1", "Hasar 2"]} />
          </section>
          <section className="kart">
            <h2>KABİS bildirimi</h2>
            <p className="ac">Bildirim yapılmadan teslim tamamlanamaz. Bildirim Emniyet&apos;in KABİS ekranında yapılır; buraya yalnızca KABİS&apos;in verdiği numara girilir.</p>
            <ol className="kabis-adimlar">
              <li><div><span>Sürücü bilgilerini kopyalayın, KABİS ekranına yapıştırıp bildirimi gönderin.</span>
                <button type="button" className="dugme ikincil kucuk" onClick={async () => { await navigator.clipboard?.writeText(p.kabisMetni); setKopyalandi(true); }}>{kopyalandi ? "Kopyalandı" : "Bilgileri kopyala"}</button></div></li>
              <li>KABİS&apos;in verdiği bildirim numarasını aşağıya girin.</li>
            </ol>
            <div className={`alan${kabisGecerli ? "" : " zorunlu-bos"}`}>
              <label htmlFor="kabisNo">KABİS bildirim numarası</label>
              <div className="kabis-satir">
                <input id="kabisNo" name="kabisNo" value={kabis} maxLength={30} autoComplete="off" onChange={(e) => setKabis(e.target.value)} placeholder="Ör. 8845120" />
                <button type="button" className="dugme ikincil" disabled={kabisBekliyor}
                  onClick={() => kabisBaslat(async () => { const r = await kabisTestBildirimi(p.rezervasyonId); setKabisHata(r.hata ?? ""); if (r.kabisNo) setKabis(r.kabisNo); })}>
                  {kabisBekliyor ? "Bildiriliyor…" : "Test bildirimi yap"}</button>
              </div>
              {kabis.trim() !== "" && !kabisGecerli
                ? <span className="ipucu" style={{ color: "var(--kirmizi)" }}>Bu alana sürücü bilgilerini değil, KABİS&apos;in verdiği bildirim numarasını girin (5–30 karakter; rakam, harf ve tire).</span>
                : <span className="ipucu">Prototipte KABİS&apos;e gerçekten bağlanılmaz; test bildirimi deneme amaçlı bir numara üretir.</span>}
              {kabisHata && <span className="ipucu" style={{ color: "var(--kirmizi)" }}>{kabisHata}</span>}
            </div>
          </section>
          <section className="kart">
            <h2>Teslim öncesi kontrol</h2>
            <label className="onay-kutusu"><input type="checkbox" name="kimlikGoruldu" checked={kimlik} onChange={(e) => setKimlik(e.target.checked)} /><span>Kimlik ve ehliyet görüldü, bilgiler eşleşiyor (fotokopi alınmadı)</span></label>
            <label className="onay-kutusu"><input type="checkbox" name="provizyon" checked={provizyon} onChange={(e) => setProvizyon(e.target.checked)} /><span>Depozito provizyonu alındı: {p.depozito} <span style={{ color: "var(--gri)" }}>(test POS). Teslimde tahsil edilecek kalan: {p.kalan}</span></span></label>
            <div className="alan"><label htmlFor="kod">Müşterinin telefonuna gelen sözleşme onay kodu</label>
              <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: 8 }}>
                <input id="kod" name="kod" inputMode="numeric" maxLength={6} value={kod} onChange={(e) => setKod(e.target.value.replace(/\D/g, ""))} placeholder="6 haneli kod" />
                <button type="button" className="dugme ikincil" disabled={kodGonderiliyor}
                  onClick={() => baslat(async () => setKodDurumu(await onayKoduGonder(p.rezervasyonId)))}>{kodDurumu.kodGonderildi ? "Kodu yeniden gönder" : "Onay kodu gönder"}</button>
              </div>
            </div>
            {kodDurumu.kodGonderildi && <p className="ipucu iyi">Kod gönderildi. Prototipte SMS gerçekten gitmez; kodu <a href="/panel/iletiler" target="_blank">Giden iletiler</a> sayfasında görebilirsiniz.</p>}
          </section>
        </div>
      </div>
      {d.hata && <div className="hata-kutusu" role="alert">{d.hata}</div>}
      <div className="alt-eylem">
        {!hazir && <span style={{ fontSize: 13.5, color: "var(--gri)" }}>Teslim için KABİS numarası, onay kodu ve iki kontrol gerekli.</span>}
        <button className="dugme" type="submit" disabled={!hazir || bekliyor} style={{ padding: "14px 22px 12px", fontSize: 16 }}>{bekliyor ? "Kaydediliyor…" : "Teslimi tamamla"}</button>
      </div>
    </form>
  );
}
