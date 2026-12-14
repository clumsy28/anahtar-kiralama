import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiHatasi, istek, type Personel } from "./api";
import { oturumOku, oturumYaz, type PersonelOturumu } from "./depo";

type Deger = {
  oturum: PersonelOturumu | null;
  hazir: boolean;
  giris: (eposta: string, parola: string) => Promise<void>;
  cikis: () => Promise<void>;
  /** Personel uç noktalarına jetonla istek; 401 gelirse oturum kapanır ve giriş ekranı görünür. */
  personelIstegi: <T>(yol: string, secenek?: { yontem?: "GET" | "POST"; govde?: unknown }) => Promise<T>;
};

const Baglam = createContext<Deger | null>(null);

export function OturumSaglayici({ children }: { children: ReactNode }) {
  const [oturum, setOturum] = useState<PersonelOturumu | null>(null);
  const [hazir, setHazir] = useState(false);

  useEffect(() => {
    oturumOku().then((o) => { setOturum(o); setHazir(true); });
  }, []);

  const giris = useCallback(async (eposta: string, parola: string) => {
    const y = await istek<{ jeton: string; gecerlilikSn: number; personel: Personel }>("/oturum", { yontem: "POST", govde: { eposta, parola } });
    const o = { jeton: y.jeton, personel: y.personel, bitis: Date.now() + y.gecerlilikSn * 1000 };
    await oturumYaz(o);
    setOturum(o);
  }, []);

  const cikis = useCallback(async () => {
    await oturumYaz(null);
    setOturum(null);
  }, []);

  const personelIstegi = useCallback(async <T,>(yol: string, secenek: { yontem?: "GET" | "POST"; govde?: unknown } = {}) => {
    try {
      return await istek<T>(yol, { ...secenek, jeton: oturum?.jeton, zamanAsimi: secenek.govde ? 60000 : 20000 });
    } catch (e) {
      if (e instanceof ApiHatasi && e.durum === 401) await cikis();
      throw e;
    }
  }, [oturum, cikis]);

  const deger = useMemo(() => ({ oturum, hazir, giris, cikis, personelIstegi }), [oturum, hazir, giris, cikis, personelIstegi]);
  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useOturum() {
  const d = useContext(Baglam);
  if (!d) throw new Error("OturumSaglayici eksik");
  return d;
}
