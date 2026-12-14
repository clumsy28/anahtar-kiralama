"use client";

import { useActionState } from "react";
import { personelRezervasyon, type YeniDurum } from "../islemler";

type Secenek = { id: number; ad: string };

export function YeniFormu({ siniflar, subeler, varsayilan }: { siniflar: Secenek[]; subeler: Secenek[]; varsayilan: { tarih: string; iade: string; sube: number } }) {
  const [d, eylem, bekliyor] = useActionState<YeniDurum, FormData>(personelRezervasyon, {});
  const a = d.alanlar ?? {};
  return (
    <form action={eylem} className="form-yigin">
      <section className="panel"><header><h2>Kiralama</h2></header>
        <div className="ic izgara3">
          <div className="alan"><label>Kanal</label><select name="kanal" defaultValue={a.kanal ?? "TELEFON"}><option value="TELEFON">Telefon</option><option value="OFIS">Ofise gelen</option><option value="ACENTE">Acente / otel</option><option value="KURUMSAL">Kurumsal anlaşma</option></select></div>
          <div className="alan"><label>Araç sınıfı</label><select name="sinifId" defaultValue={a.sinifId}>{siniflar.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}</select></div>
          <div />
          <div className="alan"><label>Alış noktası</label><select name="alisSubeId" defaultValue={a.alisSubeId ?? varsayilan.sube}>{subeler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}</select></div>
          <div className="alan"><label>Alış tarihi</label><input type="date" name="alisTarih" defaultValue={a.alisTarih ?? varsayilan.tarih} required /></div>
          <div className="alan"><label>Alış saati</label><input type="time" name="alisSaat" defaultValue={a.alisSaat ?? "10:00"} required /></div>
          <div className="alan"><label>İade noktası</label><select name="iadeSubeId" defaultValue={a.iadeSubeId ?? varsayilan.sube}>{subeler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}</select></div>
          <div className="alan"><label>İade tarihi</label><input type="date" name="iadeTarih" defaultValue={a.iadeTarih ?? varsayilan.iade} required /></div>
          <div className="alan"><label>İade saati</label><input type="time" name="iadeSaat" defaultValue={a.iadeSaat ?? "10:00"} required /></div>
        </div>
      </section>
      <section className="panel"><header><h2>Müşteri ve sürücü</h2><span>Kimlik numarası daha önce kayıtlıysa mevcut müşteri kartı kullanılır.</span></header>
        <div className="ic izgara3">
          <div className="alan"><label>Ad soyad</label><input name="adSoyad" defaultValue={a.adSoyad} required /></div>
          <div className="alan"><label>T.C. kimlik / pasaport no</label><input name="kimlik" defaultValue={a.kimlik} required /></div>
          <div className="alan"><label>Cep telefonu</label><input name="telefon" defaultValue={a.telefon} placeholder="05xx xxx xx xx" required /></div>
          <div className="alan"><label>Doğum tarihi</label><input type="date" name="dogumTarihi" defaultValue={a.dogumTarihi} required /></div>
          <div className="alan"><label>Ehliyet veriliş tarihi</label><input type="date" name="ehliyetTarihi" defaultValue={a.ehliyetTarihi} required /></div>
          <div className="alan"><label>Ehliyet no</label><input name="ehliyetNo" defaultValue={a.ehliyetNo} /></div>
          <div className="alan"><label>E-posta</label><input type="email" name="eposta" defaultValue={a.eposta} /></div>
          <div className="alan" style={{ gridColumn: "span 2" }}><label>Tebligat adresi</label><input name="adres" defaultValue={a.adres} /></div>
        </div>
      </section>
      {d.hata && <div className="hata-kutusu" role="alert">{d.hata}</div>}
      {d.hata?.includes("kara listede") && <label className="onay-kutusu"><input type="checkbox" name="karaListeOnay" /> <span>Yönetici onayıyla devam et</span></label>}
      <div className="alt-eylem"><button className="dugme" type="submit" disabled={bekliyor}>{bekliyor ? "Kaydediliyor…" : "Rezervasyonu kaydet"}</button></div>
    </form>
  );
}
