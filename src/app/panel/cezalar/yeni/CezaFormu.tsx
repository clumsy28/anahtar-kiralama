"use client";

import { useActionState } from "react";
import { cezaKaydet, type CezaFormDurumu } from "../islemler";

export function CezaFormu({ plakalar, bugun }: { plakalar: string[]; bugun: string }) {
  const [d, eylem, bekliyor] = useActionState<CezaFormDurumu, FormData>(cezaKaydet, {});
  const a = d.alanlar ?? {};
  return (
    <form action={eylem} className="panel" style={{ maxWidth: 760 }}>
      <header><h2>Tebligat bilgileri</h2></header>
      <div className="ic izgara2">
        <div className="alan"><label htmlFor="plaka">Plaka</label>
          <input id="plaka" name="plaka" list="plakalar" defaultValue={a.plaka} placeholder="34 KXX 000" required autoComplete="off" />
          <datalist id="plakalar">{plakalar.map((p) => <option key={p} value={p} />)}</datalist></div>
        <div className="alan"><label htmlFor="tur">Tür</label>
          <select id="tur" name="tur" defaultValue={a.tur ?? "TRAFIK"}><option value="TRAFIK">Trafik cezası (EDS / tutanak)</option><option value="HGS_OGS">HGS / OGS ihlalli geçiş</option><option value="OTOPARK">Otopark</option></select></div>
        <div className="alan"><label htmlFor="ihlalTarih">İhlal tarihi</label><input id="ihlalTarih" type="date" name="ihlalTarih" defaultValue={a.ihlalTarih} max={bugun} required /></div>
        <div className="alan"><label htmlFor="ihlalSaat">İhlal saati</label><input id="ihlalSaat" type="time" name="ihlalSaat" defaultValue={a.ihlalSaat ?? "12:00"} required /></div>
        <div className="alan"><label htmlFor="tebligTarih">Tebliğ tarihi</label><input id="tebligTarih" type="date" name="tebligTarih" defaultValue={a.tebligTarih ?? bugun} max={bugun} required />
          <span className="ipucu">İtiraz süresi bu tarihten itibaren 15 gündür.</span></div>
        <div className="alan"><label htmlFor="belgeNo">Belge / tutanak no</label><input id="belgeNo" name="belgeNo" defaultValue={a.belgeNo} maxLength={30} required /></div>
        <div className="alan"><label htmlFor="tutar">Tutar (TL)</label><input id="tutar" name="tutar" inputMode="decimal" defaultValue={a.tutar} required /></div>
        <div className="alan"><label htmlFor="aciklama">Açıklama</label><input id="aciklama" name="aciklama" defaultValue={a.aciklama} placeholder="Ör. hız sınırı aşımı, D-100 Kartal" /></div>
        {d.hata && <div className="hata-kutusu tam" role="alert">{d.hata}</div>}
        <div className="tam alt-eylem"><button className="dugme" type="submit" disabled={bekliyor}>{bekliyor ? "Eşleştiriliyor…" : "Kaydet ve eşleştir"}</button></div>
      </div>
    </form>
  );
}
