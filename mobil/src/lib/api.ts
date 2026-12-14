import Constants from "expo-constants";

/**
 * AKYS REST API istemcisi. Web sitesi ve personel paneliyle aynı sunucu ve veritabanı kullanılır; iş kuralları
 * (fiyat, müsaitlik, KABİS, onay kodu) sunucudadır, uygulama yalnızca sonucu gösterir. Uç noktalar: docs/API.md
 */
export const SUNUCU: string = (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? "https://anahtar-kiralama.vercel.app";
const TABAN = `${SUNUCU.replace(/\/$/, "")}/api/v1`;

export class ApiHatasi extends Error {
  constructor(mesaj: string, public durum: number) {
    super(mesaj);
  }
}

type Secenek = { yontem?: "GET" | "POST"; govde?: unknown; jeton?: string | null; zamanAsimi?: number };

export async function istek<T>(yol: string, { yontem = "GET", govde, jeton, zamanAsimi = 20000 }: Secenek = {}): Promise<T> {
  const iptal = new AbortController();
  const sayac = setTimeout(() => iptal.abort(), zamanAsimi);
  let yanit: Response;
  try {
    yanit = await fetch(TABAN + yol, {
      method: yontem,
      headers: { Accept: "application/json", ...(govde ? { "Content-Type": "application/json" } : {}), ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) },
      body: govde ? JSON.stringify(govde) : undefined,
      signal: iptal.signal,
    });
  } catch {
    throw new ApiHatasi("Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.", 0);
  } finally {
    clearTimeout(sayac);
  }
  let veri: unknown = null;
  try { veri = await yanit.json(); } catch { /* boş gövde */ }
  if (!yanit.ok) {
    const mesaj = (veri as { hata?: string } | null)?.hata ?? `Sunucu yanıtı: ${yanit.status}`;
    throw new ApiHatasi(mesaj, yanit.status);
  }
  return veri as T;
}

export function hataMetni(e: unknown): string {
  return e instanceof ApiHatasi ? e.message : "Beklenmeyen bir hata oluştu.";
}

// ---------------------------------------------------------------- yanıt türleri
export type Sube = { id: number; ad: string; tur: string; adres: string; telefon: string | null; saatler: string | null };
export type EkHizmet = { id: number; ad: string; aciklama: string; fiyat: number; ucretTipi: "GUNLUK" | "TEK_SEFER" };
export type SinifSonucu = {
  id: number; ad: string; ornekler: string; ozellikler: string; musait: number; gunlukFiyat: number; kiraBrut: number; indirim: number;
  sezon: number; toplam: number; kapora: number; depozito: number; kmHakki: number; kmAsimUcreti: number; minYas: number; minEhliyetYili: number;
};
export type AramaYaniti = { alis: string; iade: string; gun: number; siniflar: SinifSonucu[] };
export type FiyatDokumu = {
  gun: number; gunlukFiyat: number; kiraBrut: number; indirim: number; kira: number; toplam: number; kapora: number; depozito: number; kmHakki: number;
  hizmetler: { ad: string; tutar: number; aciklama: string }[];
};
export type Rezervasyon = {
  no: string; durum: string; kanal: string; musteri: string;
  sinif: { id: number; ad: string; ornekler: string };
  alis: { sube: string; adres: string; telefon: string | null; zaman: string };
  iade: { sube: string; adres: string; zaman: string };
  plaka: string | null; tutar: number; kapora: number; depozito: number; kmHakki: number; gun: number;
  hizmetler: { ad: string; tutar: number; aciklama: string }[]; odenenKapora: number; iadeEdilen: number;
  odemeSonZamani: string | null; iptalEdilebilir: boolean; iptalUcreti: number; iptalNedeni: string | null;
};
export type Mesaj = { id: number; kanal: "SMS" | "EPOSTA"; konu: string; icerik: string; zaman: string };
export type Personel = { id: number; adSoyad: string; rol: string; rolAd: string; subeId: number; subeAd: string };
export type HasarNoktasi = { id?: number; bolge: string; tur: string; x: number; y: number };
export type Foto = { aciklama: string; veri: string };
export type BugunYaniti = {
  simdi: string; subeId: number | null; subeler: { id: number; ad: string }[];
  teslimler: { rezervasyonId: number; no: string; zaman: string; musteri: string; sinif: string; gun: number; hizmetler: string[]; plaka: string | null; kiralamaId: number | null; durum: "TESLIM_EDILDI" | "ATAMA_GEREKLI" | "MUSTERI_BEKLENIYOR" | "TESLIME_HAZIR" }[];
  iadeler: { kiralamaId: number; sozlesmeNo: string; zaman: string; musteri: string; sinif: string; iadeSube: string; plaka: string | null; teslimKm: number | null; teslimYakit: number | null; gecikti: boolean }[];
};
export type TeslimBilgisi = {
  rezervasyon: { id: number; no: string; durum: string; alis: string; iade: string; alisSube: string; iadeSube: string; musteri: string; surucu: string; sinif: string; adresEksik: boolean };
  arac: { id: number; plaka: string; markaModel: string; modelYili: number; renk: string | null; km: number } | null;
  mevcutHasarlar: HasarNoktasi[]; depozito: number; kalan: number; kabisMetni: string;
  uygunAraclar: { id: number; plaka: string; markaModel: string; km: number; durum: string; sube: string }[];
  teslimeUygun: boolean; enErkenTeslim: string;
};
export type EkUcret = { yapilanKm: number; kalemler: { ad: string; tutar: number; aciklama: string }[]; toplam: number };
export type IadeBilgisi = {
  kiralama: { id: number; sozlesmeNo: string; durum: string };
  rezervasyon: { no: string; alis: string; iade: string; iadeSube: string; musteri: string; sinif: string };
  arac: { id: number; plaka: string; markaModel: string } | null;
  teslim: { km: number; yakit: number; zaman: string } | null;
  kmHakki: number; kmAsimUcreti: number; gunlukFiyat: number; mevcutHasarlar: HasarNoktasi[]; onizleme: EkUcret | null;
};
