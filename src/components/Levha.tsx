import { io } from "next/cache";
import { db } from "@/lib/db";
import { gunEkle, trGunAnahtari } from "@/lib/zaman";
import { YonOku } from "./ortak";

export type AramaDegerleri = { alisSube?: string; iadeSube?: string; alisTarih?: string; alisSaat?: string; iadeTarih?: string; iadeSaat?: string };

const SAATLER = Array.from({ length: 27 }, (_, i) => {
  const dk = 8 * 60 + i * 30;
  return `${String(Math.floor(dk / 60)).padStart(2, "0")}:${dk % 60 === 0 ? "00" : "30"}`;
});

/** Müşteri sitesindeki yön levhası: solda hizmet noktaları, sağda arama formu (GET /ara). */
export async function Levha({ deger = {}, baslik = "Nereden alıp nereye bırakacaksınız?" }: { deger?: AramaDegerleri; baslik?: string }) {
  await io();
  const subeler = await db.sube.findMany({ orderBy: { siralama: "asc" } });
  const yarin = gunEkle(new Date(), 1);
  const alisTarih = deger.alisTarih ?? trGunAnahtari(yarin);
  const iadeTarih = deger.iadeTarih ?? trGunAnahtari(gunEkle(yarin, 3));
  const oklar = ["sag", "yukari", "capraz"] as const;
  return (
    <section className="levha-alan" id="ara">
      <div className="levha">
        <div className="yonler">
          <h1>{baslik}</h1>
          {subeler.map((s, i) => (
            <div className="yon" key={s.id}>
              <YonOku yon={oklar[i % 3]} />
              <div><strong>{s.ad}</strong><span>{s.tur === "SUBE" ? "Şube" : "Teslim noktası"}, {s.saatler}</span></div>
            </div>
          ))}
        </div>
        <form className="arama" action="/ara" method="get">
          <div className="alan">
            <label htmlFor="alisSube">Alış noktası</label>
            <select id="alisSube" name="alisSube" defaultValue={deger.alisSube ?? String(subeler[0]?.id)}>
              {subeler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}
            </select>
          </div>
          <div className="alan">
            <label htmlFor="iadeSube">İade noktası</label>
            <select id="iadeSube" name="iadeSube" defaultValue={deger.iadeSube ?? String(subeler[0]?.id)}>
              {subeler.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}
            </select>
          </div>
          <div className="alan">
            <label htmlFor="alisTarih">Alış</label>
            <div className="tarih-saat">
              <input id="alisTarih" type="date" name="alisTarih" defaultValue={alisTarih} required />
              <select name="alisSaat" aria-label="Alış saati" defaultValue={deger.alisSaat ?? "10:00"}>
                {SAATLER.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="alan">
            <label htmlFor="iadeTarih">İade</label>
            <div className="tarih-saat">
              <input id="iadeTarih" type="date" name="iadeTarih" defaultValue={iadeTarih} required />
              <select name="iadeSaat" aria-label="İade saati" defaultValue={deger.iadeSaat ?? "10:00"}>
                {SAATLER.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="alt">
            <p>Fiyatlara kasko ve zorunlu trafik sigortası dahildir. İlk 1 saatlik gecikme ücretsizdir.</p>
            <button className="dugme" type="submit">Müsait araçları göster</button>
          </div>
        </form>
      </div>
    </section>
  );
}

export function LevhaIskelet() {
  return (
    <section className="levha-alan">
      <div className="levha" style={{ minHeight: 300 }}><div /><div className="arama" style={{ minHeight: 240 }} /></div>
    </section>
  );
}
