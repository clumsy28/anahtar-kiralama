"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function SiteHatasi({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="sayfa-dar">
      <h1>Bir sorun oluştu</h1>
      <p>İsteğiniz şu anda tamamlanamadı. Biraz sonra yeniden deneyin. Rezervasyonunuzun durumunu Rezervasyon sorgula sayfasından kontrol edebilirsiniz.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 18 }}>
        <button type="button" className="dugme" onClick={() => retry()}>Yeniden dene</button>
        <Link className="dugme ikincil" href="/rezervasyon-sorgula">Rezervasyon sorgula</Link>
      </div>
    </div>
  );
}
