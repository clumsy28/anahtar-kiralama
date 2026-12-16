"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Panelde beklenmedik bir hata olursa yan menü yerinde kalır, kullanıcı yeniden deneyebilir. */
export default function PanelHatasi({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <section className="kart" style={{ maxWidth: 560 }}>
      <h2>İşlem tamamlanamadı</h2>
      <p>Beklenmedik bir hata oluştu ve yaptığınız işlem kaydedilmemiş olabilir. Sayfayı yeniden deneyin; sorun sürerse kaydı ilgili listeden kontrol edin.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" className="dugme" onClick={() => retry()}>Yeniden dene</button>
        <Link className="dugme ikincil" href="/panel">Bugün ekranına dön</Link>
      </div>
    </section>
  );
}
