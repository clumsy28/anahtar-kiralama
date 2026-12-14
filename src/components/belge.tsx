"use client";

import { useState } from "react";

export type HasarNoktasi = { id?: number; bolge: string; tur: string; x: number; y: number };

const TURLER: [string, string][] = [["CIZIK", "Çizik"], ["GOCUK", "Göçük"], ["KIRIK", "Kırık"], ["CAM", "Cam"], ["IC_MEKAN", "İç mekân"], ["DIGER", "Diğer"]];

/** Kroki üzerindeki konumdan bölge adı tahmini (personel isterse değiştirebilir). */
function bolgeTahmini(x: number, y: number): string {
  const yan = x < 40 ? "sol" : x > 60 ? "sağ" : "";
  if (y < 16) return `Ön tampon${yan ? " " + yan : ""}`;
  if (y < 32) return yan ? `${yan === "sol" ? "Sol" : "Sağ"} ön çamurluk` : "Kaput";
  if (y < 52) return yan ? `${yan === "sol" ? "Sol" : "Sağ"} ön kapı` : "Tavan";
  if (y < 72) return yan ? `${yan === "sol" ? "Sol" : "Sağ"} arka kapı` : "Tavan";
  if (y < 86) return yan ? `${yan === "sol" ? "Sol" : "Sağ"} arka çamurluk` : "Bagaj kapağı";
  return `Arka tampon${yan ? " " + yan : ""}`;
}

/** Aracın üstten görünüşü; gri noktalar mevcut açık hasarlar, kırmızılar bu belgede eklenenler. */
export function Kroki({ mevcut, yeniler, degisti }: { mevcut: HasarNoktasi[]; yeniler: HasarNoktasi[]; degisti: (h: HasarNoktasi[]) => void }) {
  function tikla(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * 100);
    const y = Math.round(((e.clientY - r.top) / r.height) * 100);
    degisti([...yeniler, { bolge: bolgeTahmini(x, y), tur: "CIZIK", x, y }]);
  }
  return (
    <div className="kroki-duzen">
      <div className="kroki" onClick={tikla} role="button" tabIndex={0} aria-label="Hasar eklemek için araç krokisine dokunun"
        onKeyDown={(e) => { if (e.key === "Enter") degisti([...yeniler, { bolge: "Belirtilmedi", tur: "DIGER", x: 50, y: 50 }]); }}>
        <svg viewBox="0 0 300 470" aria-hidden="true">
          <rect x="58" y="20" width="184" height="430" rx="70" fill="#F4F7FA" stroke="#22272E" strokeWidth="3" />
          <path d="M78 140 Q150 108 222 140 L214 200 Q150 186 86 200 Z" fill="#DCE5EF" stroke="#22272E" strokeWidth="2.5" />
          <path d="M86 330 Q150 344 214 330 L222 380 Q150 404 78 380 Z" fill="#DCE5EF" stroke="#22272E" strokeWidth="2.5" />
          <rect x="88" y="206" width="124" height="118" rx="10" fill="#fff" stroke="#22272E" strokeWidth="2" />
          <line x1="58" y1="265" x2="88" y2="265" stroke="#22272E" strokeWidth="2" /><line x1="212" y1="265" x2="242" y2="265" stroke="#22272E" strokeWidth="2" />
          <rect x="40" y="95" width="18" height="52" rx="6" fill="#22272E" /><rect x="242" y="95" width="18" height="52" rx="6" fill="#22272E" />
          <rect x="40" y="320" width="18" height="52" rx="6" fill="#22272E" /><rect x="242" y="320" width="18" height="52" rx="6" fill="#22272E" />
          <text x="150" y="14" textAnchor="middle" fontSize="13" fill="#5B6570">ön</text>
          <text x="150" y="466" textAnchor="middle" fontSize="13" fill="#5B6570">arka</text>
        </svg>
        {mevcut.map((h, i) => <span key={`m${i}`} className="nokta" style={{ left: `${h.x}%`, top: `${h.y}%` }}>{i + 1}</span>)}
        {yeniler.map((h, i) => <span key={`y${i}`} className="nokta yeni" style={{ left: `${h.x}%`, top: `${h.y}%` }}>{mevcut.length + i + 1}</span>)}
      </div>
      <div className="hasar-liste">
        {mevcut.length === 0 && yeniler.length === 0 && <p style={{ color: "var(--gri)" }}>Kayıtlı açık hasar yok. Hasar eklemek için krokide ilgili yere dokunun.</p>}
        {mevcut.map((h, i) => (
          <div className="hasar-oge" key={`m${i}`}><i>{i + 1}</i><div>{h.bolge}, {TURLER.find((t) => t[0] === h.tur)?.[1].toLowerCase()}<span>Önceden kayıtlı açık hasar</span></div><span /></div>
        ))}
        {yeniler.map((h, i) => (
          <div className="hasar-oge yeni" key={`y${i}`}>
            <i>{mevcut.length + i + 1}</i>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <input className="girdi" style={{ minHeight: 32, padding: "5px 8px 3px", fontSize: 13.5 }} value={h.bolge} aria-label="Hasar bölgesi"
                onChange={(e) => degisti(yeniler.map((x, j) => (j === i ? { ...x, bolge: e.target.value } : x)))} />
              <select className="girdi" style={{ minHeight: 32, padding: "4px 8px 2px", fontSize: 13.5 }} value={h.tur} aria-label="Hasar türü"
                onChange={(e) => degisti(yeniler.map((x, j) => (j === i ? { ...x, tur: e.target.value } : x)))}>
                {TURLER.map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
              </select>
            </div>
            <button type="button" className="dugme ikincil kucuk" onClick={() => degisti(yeniler.filter((_, j) => j !== i))} aria-label="Hasarı kaldır">Sil</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export type Foto = { aciklama: string; veri: string };

async function kucult(dosya: File): Promise<string> {
  const bmp = await createImageBitmap(dosya);
  const oran = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * oran);
  c.height = Math.round(bmp.height * oran);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.62);
}

/** Fotoğraflar tarayıcıda 900 piksele küçültülür; belgeyle birlikte saklanır (İG-09). */
export function FotoAlani({ fotolar, degisti, yuvalar }: { fotolar: Foto[]; degisti: (f: Foto[]) => void; yuvalar: string[] }) {
  const [hata, setHata] = useState("");
  async function sec(aciklama: string, dosya?: File) {
    if (!dosya) return;
    try {
      const veri = await kucult(dosya);
      degisti([...fotolar.filter((f) => f.aciklama !== aciklama), { aciklama, veri }]);
      setHata("");
    } catch {
      setHata("Fotoğraf okunamadı.");
    }
  }
  return (
    <>
      <div className="fotolar">
        {yuvalar.map((y) => {
          const f = fotolar.find((x) => x.aciklama === y);
          return (
            <label className="foto" key={y}>
              {/* Fotoğraflar veritabanında data URL olarak tutulduğundan next/image kullanılmıyor. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f && <img src={f.veri} alt={`${y} fotoğrafı`} />}
              <em>{f ? `✓ ${y}` : `+ ${y}`}</em>
              <input className="gizli" type="file" accept="image/*" capture="environment" onChange={(e) => sec(y, e.target.files?.[0])} />
            </label>
          );
        })}
      </div>
      {hata && <p className="ipucu kotu">{hata}</p>}
    </>
  );
}

export function YakitSecici({ deger, degisti }: { deger: number; degisti: (n: number) => void }) {
  return (
    <div className="yakit" role="radiogroup" aria-label="Yakıt veya şarj seviyesi (sekizde bir)">
      {Array.from({ length: 8 }, (_, i) => (
        <button key={i} type="button" role="radio" aria-checked={deger === i + 1} aria-label={`${i + 1}/8`}
          className={i < deger ? "dolu" : undefined} onClick={() => degisti(i + 1)} />
      ))}
    </div>
  );
}
