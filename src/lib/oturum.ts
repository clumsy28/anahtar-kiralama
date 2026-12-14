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
    return { personelId: Number(payload.personelId), rol: String(payload.rol), ad: String(payload.ad) };
  } catch {
    return null;
  }
}
