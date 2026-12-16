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
    // Müşteri jetonu personel paneline girmek için kullanılamaz.
    if (typeof payload.personelId !== "number" || payload.aud) return null;
    return { personelId: payload.personelId, rol: String(payload.rol), ad: String(payload.ad) };
  } catch {
    return null;
  }
}

// Müşteri (web sitesi üyesi) oturumu: aynı anahtarla imzalanır ama "musteri" hedef kitlesiyle ayrılır.
export const MUSTERI_CEREZI = "akys_musteri";
export const MUSTERI_SURESI_SN = 30 * 24 * 60 * 60;

export type MusteriOturumu = { musteriId: number; ad: string };

export async function musteriImzala(v: MusteriOturumu): Promise<string> {
  return new SignJWT({ ...v })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience("musteri")
    .setIssuedAt()
    .setExpirationTime(`${MUSTERI_SURESI_SN}s`)
    .sign(gizli());
}

export async function musteriDogrula(jeton: string | undefined): Promise<MusteriOturumu | null> {
  if (!jeton) return null;
  try {
    const { payload } = await jwtVerify(jeton, gizli(), { algorithms: ["HS256"], audience: "musteri" });
    if (typeof payload.musteriId !== "number") return null;
    return { musteriId: payload.musteriId, ad: String(payload.ad) };
  } catch {
    return null;
  }
}
