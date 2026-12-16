"use client";

import { useActionState, useMemo, useState } from "react";
import { fiyatHesapla } from "@/lib/fiyat";
import { rezervasyonOlustur, type FormDurumu } from "./islemler";

type Hizmet = { id: number; ad: string; aciklama: string; fiyat: number; ucretTipi: "GUNLUK" | "TEK_SEFER" };
type Uye = { adSoyad: string; kimlikMaske: string; telefon: string; eposta: string; adres: string; dogumTarihi: string; ehliyetTarihi: string; ehliyetNo: string; kampanya: boolean };
type Sinif = { id: number; ad: string; ornekler: string; ozellikler: string; gunlukFiyat: number; depozito: number; gunlukKmLimiti: number; minYas: number; minEhliyetYili: number };

const tl = (x: number) => `${Math.round(x).toLocaleString("tr-TR")} TL`;

function yasHesapla(tarih: string, referans: Date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih)) return null;
  const d = new Date(`${tarih}T00:00:00Z`);
  let y = referans.getUTCFullYear() - d.getUTCFullYear();
  const m = referans.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && referans.getUTCDate() < d.getUTCDate())) y--;
  return y;
}

export function RezervasyonFormu(p: {
  sinif: Sinif; hizmetler: Hizmet[]; arama: Record<string, string>; alisISO: string; iadeISO: string;
  alisYazi: string; iadeYazi: string; alisSube: string; iadeSube: string; uye: Uye | null; buSayfa: string;
}) {
  const [durum, eylem, bekliyor] = useActionState<FormDurumu, FormData>(rezervasyonOlustur, {});
  const u = p.uye;
  // Form hata ile geri döndüyse girilenler, yoksa üyenin kayıtlı bilgileri gösterilir.
  const a: Record<string, string> = durum.alanlar ?? (u ? { adSoyad: u.adSoyad, telefon: u.telefon, eposta: u.eposta, adres: u.adres, dogumTarihi: u.dogumTarihi, ehliyetTarihi: u.ehliyetTarihi, ehliyetNo: u.ehliyetNo, kampanya: u.kampanya ? "on" : "" } : {});
  const [secili, setSecili] = useState<Record<number, boolean>>(() =>
    Object.fromEntries(p.hizmetler.map((h) => [h.id, a[`hizmet_${h.id}`] === "on"])));
  const [dogum, setDogum] = useState(a.dogumTarihi ?? "");
  const [ehliyet, setEhliyet] = useState(a.ehliyetTarihi ?? "");
  const alis = useMemo(() => new Date(p.alisISO), [p.alisISO]);
  const iade = useMemo(() => new Date(p.iadeISO), [p.iadeISO]);
  const fiyat = fiyatHesapla(p.sinif, alis, iade, p.hizmetler.filter((h) => secili[h.id]).map((h) => ({ ...h, adet: 1 })));
  const yas = yasHesapla(dogum, alis), ehliyetYili = yasHesapla(ehliyet, alis);

  return (
    <form action={eylem} className="rez-duzen">
      {Object.entries(p.arama).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <input type="hidden" name="sinif" value={p.sinif.id} />
      <div className="form-yigin">
        <section className="blok">
          <h2>Aracı kim kullanacak?</h2>
          {u
            ? <p className="bilgi-kutusu" style={{ marginBottom: 14 }}>Bilgileriniz hesabınızdan getirildi. Aracı başka biri kullanacaksa sürücü bilgilerini onunkilerle değiştirin.</p>
            : <p className="bilgi-kutusu" style={{ marginBottom: 14 }}>Üye misiniz? <a href={`/hesap/giris?sonra=${encodeURIComponent(p.buSayfa)}`}>Giriş yapın</a>, bilgileriniz forma kendiliğinden gelsin.</p>}
          <div className="izgara2">
            <div className="alan"><label htmlFor="adSoyad">Ad soyad</label><input id="adSoyad" name="adSoyad" defaultValue={a.adSoyad} autoComplete="name" required /></div>
            <div className="alan"><label htmlFor="kimlik">T.C. kimlik no / pasaport no</label><input id="kimlik" name="kimlik" defaultValue={a.kimlik} inputMode="text" autoComplete="off"
              required={!u} placeholder={u ? `Hesabınızdaki: ${u.kimlikMaske}` : undefined} />
              <span className="ipucu">{u ? "Kendiniz için boş bırakın; başka bir sürücü için onun numarasını yazın." : "Şifreli saklanır; ekranlarda yalnızca son 4 hanesi görünür. Deneme için 10000000146 kullanabilirsiniz."}</span></div>
            <div className="alan"><label htmlFor="dogumTarihi">Doğum tarihi</label><input id="dogumTarihi" type="date" name="dogumTarihi" value={dogum} onChange={(e) => setDogum(e.target.value)} required />
              {yas !== null && <span className={`ipucu ${yas >= p.sinif.minYas ? "iyi" : "kotu"}`}>Alış tarihinde {yas} yaşında; {p.sinif.ad} için en az {p.sinif.minYas} gerekir.</span>}</div>
            <div className="alan"><label htmlFor="ehliyetTarihi">Ehliyet veriliş tarihi</label><input id="ehliyetTarihi" type="date" name="ehliyetTarihi" value={ehliyet} onChange={(e) => setEhliyet(e.target.value)} required />
              {ehliyetYili !== null && <span className={`ipucu ${ehliyetYili >= p.sinif.minEhliyetYili ? "iyi" : "kotu"}`}>{ehliyetYili} yıllık ehliyet; en az {p.sinif.minEhliyetYili} yıl gerekir.</span>}</div>
            <div className="alan"><label htmlFor="ehliyetNo">Ehliyet no</label><input id="ehliyetNo" name="ehliyetNo" defaultValue={a.ehliyetNo} required /></div>
            <div className="alan"><label htmlFor="telefon">Cep telefonu</label><input id="telefon" name="telefon" type="tel" defaultValue={a.telefon} placeholder="05xx xxx xx xx" autoComplete="tel" required />
              <span className="ipucu">Rezervasyon formu ve sözleşme onay kodu bu numaraya gelir.</span></div>
            <div className="alan"><label htmlFor="eposta">E-posta</label><input id="eposta" name="eposta" type="email" defaultValue={a.eposta} autoComplete="email" required readOnly={!!u} />
              {u && <span className="ipucu">Hesap e-postanız; Bilgilerim sayfasından değiştirebilirsiniz.</span>}</div>
            <div className="alan"><label htmlFor="adres">Tebligat adresi</label><input id="adres" name="adres" defaultValue={a.adres} autoComplete="street-address" required /></div>
          </div>
        </section>

        <section className="blok">
          <h2>Ek hizmetler</h2>
          {p.hizmetler.map((h) => (
            <label className="secenek" key={h.id}>
              <input type="checkbox" name={`hizmet_${h.id}`} checked={!!secili[h.id]} onChange={(e) => setSecili({ ...secili, [h.id]: e.target.checked })} />
              <div>{h.ad}<small>{h.aciklama}</small></div>
              <strong>{tl(h.fiyat)}{h.ucretTipi === "GUNLUK" ? " / gün" : ""}</strong>
            </label>
          ))}
          <label className="secenek" style={{ cursor: "default" }}>
            <input type="checkbox" checked readOnly disabled />
            <div>HGS geçişleri<small>Araçta HGS etiketi ücretsiz bulunur; yalnızca yaptığınız geçişler iadede yansıtılır.</small></div>
            <strong>Ücretsiz</strong>
          </label>
        </section>

        <section className="blok">
          <h2>Onaylar</h2>
          <label className="onay-kutusu"><input type="checkbox" name="aydinlatma" defaultChecked={a.aydinlatma === "on"} required />
            <span><a href="/kosullar" target="_blank">Ön bilgilendirme formunu</a> ve <a href="/aydinlatma" target="_blank">kişisel verilerin işlenmesine ilişkin aydınlatma metnini</a> okudum.</span></label>
          <label className="onay-kutusu"><input type="checkbox" name="kampanya" defaultChecked={a.kampanya === "on"} />
            <span>Kampanya ve indirimlerden SMS ile haberdar olmak istiyorum. <span style={{ color: "var(--gri)" }}>(İsteğe bağlı, İYS&apos;ye kaydedilir.)</span></span></label>
        </section>
        {durum.hata && <div className="hata-kutusu" role="alert">{durum.hata}</div>}
      </div>

      <aside className="ozet">
        <div className="bas"><strong>{p.sinif.ad}</strong><span>{p.sinif.ornekler}</span></div>
        <div className="rota">
          <div><b>Alış</b>{p.alisSube}, {p.alisYazi}</div>
          <div><b>İade</b>{p.iadeSube}, {p.iadeYazi}</div>
        </div>
        <div className="kalem"><span>Kira ({fiyat.gun} gün × {tl(fiyat.gunlukFiyat)})</span><span>{tl(fiyat.kiraBrut)}</span></div>
        {fiyat.indirim > 0 && <div className="kalem"><span>Uzun kiralama indirimi</span><span>−{tl(fiyat.indirim)}</span></div>}
        {fiyat.hizmetler.map((h) => <div className="kalem" key={h.ad}><span>{h.ad}<small>{h.aciklama}</small></span><span>{tl(h.tutar)}</span></div>)}
        <div className="kalem"><span>Kasko ve trafik sigortası</span><span>Dahil</span></div>
        <div className="kalem toplam"><span>Toplam</span><span>{tl(fiyat.toplam)}</span></div>
        <div className="not">
          <strong>Şimdi ödenecek kapora: {tl(fiyat.kapora)}</strong> (1 günlük kira). Kalan tutar teslimde alınır.<br />
          Teslimde kartınızdan <strong>{tl(fiyat.depozito)} depozito provizyonu</strong> alınır; iadeden sonra en geç 7 gün içinde kaldırılır.
          Toplam {fiyat.kmHakki.toLocaleString("tr-TR")} km kullanım hakkı vardır.
        </div>
        <div className="eylemler">
          <button className="dugme" type="submit" disabled={bekliyor}>{bekliyor ? "Kontrol ediliyor…" : "Devam et ve kaporayı öde"}</button>
          <a className="dugme ikincil" href={`/ara?${new URLSearchParams(p.arama).toString()}`}>Sınıfı değiştir</a>
        </div>
      </aside>
    </form>
  );
}
