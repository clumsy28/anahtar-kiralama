import { HasarTuru } from "@/generated/prisma/enums";
import { HizmetHatasi } from "./ortak";

export type HasarGirdisi = { bolge: string; tur: HasarTuru; x: number; y: number };
export type FotoGirdisi = { aciklama: string; veri: string };

export const EN_FAZLA_FOTO = 12;
const FOTO_SINIRI = 1_500_000; // tek fotoğrafın data URL uzunluğu (≈1,1 MB JPEG)

/** Krokiden gelen hasar noktaları: tür sayılan değerlerden biri, konum 0–100 aralığında olmalı. */
export function hasarlariDogrula(ham: unknown): HasarGirdisi[] {
  if (ham === undefined || ham === null || ham === "") return [];
  const dizi = typeof ham === "string" ? JSON.parse(ham) : ham;
  if (!Array.isArray(dizi)) throw new HizmetHatasi("Hasar listesi okunamadı.", 400);
  return dizi.slice(0, 30).map((h) => {
    const tur = String(h?.tur ?? "DIGER");
    if (!Object.hasOwn(HasarTuru, tur)) throw new HizmetHatasi(`Bilinmeyen hasar türü: ${tur}`, 400);
    const x = Math.round(Number(h?.x)), y = Math.round(Number(h?.y));
    if (!(x >= 0 && x <= 100 && y >= 0 && y <= 100)) throw new HizmetHatasi("Hasar konumu krokinin dışında.", 400);
    return { bolge: String(h?.bolge ?? "Belirtilmedi").trim().slice(0, 40) || "Belirtilmedi", tur: tur as HasarTuru, x, y };
  });
}

/** Fotoğraflar küçültülmüş JPEG/PNG data URL olarak gelir; belge başına en fazla 12 fotoğraf saklanır. */
export function fotolariDogrula(ham: unknown): FotoGirdisi[] {
  if (ham === undefined || ham === null || ham === "") return [];
  const dizi = typeof ham === "string" ? JSON.parse(ham) : ham;
  if (!Array.isArray(dizi)) throw new HizmetHatasi("Fotoğraf listesi okunamadı.", 400);
  return dizi.slice(0, EN_FAZLA_FOTO).map((f) => {
    const veri = String(f?.veri ?? "");
    if (!/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(veri)) throw new HizmetHatasi("Fotoğraf biçimi desteklenmiyor (JPEG veya PNG olmalı).", 400);
    if (veri.length > FOTO_SINIRI) throw new HizmetHatasi("Fotoğraflardan biri çok büyük; 900 piksele küçültülerek gönderilmeli.", 413);
    return { aciklama: String(f?.aciklama ?? "Fotoğraf").slice(0, 40), veri };
  });
}
