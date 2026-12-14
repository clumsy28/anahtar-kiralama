"use client";

import { useActionState } from "react";
import { girisYap } from "./islemler";

const DEMO = [
  ["danisman@anahtar.test", "Şube danışmanı (Kozyatağı)"],
  ["vale@anahtar.test", "Vale (Sabiha Gökçen)"],
  ["operasyon@anahtar.test", "Operasyon sorumlusu"],
  ["yonetici@anahtar.test", "Yönetici"],
];

export function GirisFormu({ sonra }: { sonra: string }) {
  const [durum, eylem, bekliyor] = useActionState(girisYap, {});
  return (
    <>
      <form action={eylem} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <input type="hidden" name="sonra" value={sonra} />
        <div className="alan"><label htmlFor="eposta">E-posta</label><input id="eposta" name="eposta" type="email" autoComplete="username" required /></div>
        <div className="alan"><label htmlFor="parola">Parola</label><input id="parola" name="parola" type="password" autoComplete="current-password" required /></div>
        {durum.hata && <div className="hata-kutusu" role="alert">{durum.hata}</div>}
        <button className="dugme" type="submit" disabled={bekliyor}>{bekliyor ? "Giriş yapılıyor…" : "Giriş yap"}</button>
      </form>
      <div className="bilgi-kutusu" style={{ fontSize: 13.5 }}>
        <strong>Prototip demo hesapları</strong> (parola: <code>Anahtar2027</code>)
        <ul style={{ margin: "6px 0 0 18px" }}>
          {DEMO.map(([e, r]) => <li key={e}><code>{e}</code>, {r}</li>)}
        </ul>
      </div>
    </>
  );
}
