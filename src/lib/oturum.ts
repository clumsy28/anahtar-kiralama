import { jwtVerify, SignJWT } from "jose";

// Personel oturumu: imzalı JWT, httpOnly çerez. Proxy (iyimser kontrol) ve sunucu (kesin kontrol) aynı fonksiyonu kullanır.
export const OTURUM_CEREZI = "akys_oturum";
export const OTURUM_SURESI_SN = 10 * 60 * 60; // bir vardiya

export type OturumVerisi = { personelId: number; rol: string; ad: string };

function gizli() {
  const s = process.env.OTURUM_ANAHTARI;
  if (!s) throw new Error("OTURUM_ANAHTARI tanımlı değil");
  return new TextEncoder().encode(s);
}

export async function oturumImzala(v: OturumVerisi): Promise<string> {
  return new SignJWT({ ...v })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${OTURUM_SURESI_SN}s`)
    .sign(gizli());
}

export async function oturumDogrula(jeton: string | undefined): Promise<OturumVerisi | null> {
  if (!jeton) return null;
  try {
    const { payload } = await jwtVerify(jeton, gizli(), { algorithms: ["HS256"] });
    // Müşteri jetonu (amac: "musteri") personel oturumu yerine kullanılamaz.
    if (payload.amac !== undefined || !Number.isInteger(Number(payload.personelId))) return null;
    return { personelId: Number(payload.personelId), rol: String(payload.rol), ad: String(payload.ad) };
  } catch {
    return null;
  }
}

/**
 * Mobil uygulamada müşteri hesabı yoktur. Rezervasyon oluşturulduğunda ya da numara ve telefonun son 4 hanesiyle
 * bulunduğunda, yalnızca o rezervasyonu görmeye, ödemeye ve iptal etmeye yetkili bir jeton verilir.
 */
export const MUSTERI_JETONU_SURESI_SN = 180 * 24 * 60 * 60;

export async function musteriJetonuImzala(rezervasyonNo: string): Promise<string> {
  return new SignJWT({ amac: "musteri", no: rezervasyonNo })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MUSTERI_JETONU_SURESI_SN}s`)
    .sign(gizli());
}

export async function musteriJetonuDogrula(jeton: string | undefined): Promise<string | null> {
  if (!jeton) return null;
  try {
    const { payload } = await jwtVerify(jeton, gizli(), { algorithms: ["HS256"] });
    return payload.amac === "musteri" && typeof payload.no === "string" ? payload.no : null;
  } catch {
    return null;
  }
}
