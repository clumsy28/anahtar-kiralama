import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Dugme, Kart, Kutu, ortak, Satir, Yukleniyor } from "@/bilesenler/temel";
import { hataMetni, istek, type Rezervasyon } from "@/lib/api";
import { rezervasyonlariOku } from "@/lib/depo";
import { renk, tl, yazi } from "@/lib/tema";
import { yaz } from "@/lib/zaman";

/** Kapora ödemesi (test POS). Gerçek sanal POS yerine sonuç seçilir; 30 dakika içinde ödenmeyen rezervasyon iptal olur. */
export default function Odeme() {
  const { no } = useLocalSearchParams<{ no: string }>();
  const [jeton, setJeton] = useState<string | null>(null);
  const [rz, setRz] = useState<Rezervasyon | null>(null);
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState<"" | "tamam" | "hata">("");
  const [kalan, setKalan] = useState(0);

  useEffect(() => {
    (async () => {
      const kayit = (await rezervasyonlariOku()).find((r) => r.no === no);
      if (!kayit) { setHata("Rezervasyon bu cihazda bulunamadı."); return; }
      setJeton(kayit.jeton);
      try {
        setRz((await istek<{ rezervasyon: Rezervasyon }>(`/rezervasyonlar/${no}`, { jeton: kayit.jeton })).rezervasyon);
      } catch (e) { setHata(hataMetni(e)); }
    })();
  }, [no]);

  useEffect(() => {
    if (!rz?.odemeSonZamani) return;
    const bitis = new Date(rz.odemeSonZamani).getTime();
    const guncelle = () => setKalan(Math.max(0, Math.round((bitis - Date.now()) / 1000)));
    guncelle();
    const t = setInterval(guncelle, 1000);
    return () => clearInterval(t);
  }, [rz?.odemeSonZamani]);

  async function ode(basarili: boolean) {
    setBekliyor(basarili ? "tamam" : "hata");
    setHata("");
    try {
      const y = await istek<{ sonuc: string; rezervasyon: Rezervasyon }>(`/rezervasyonlar/${no}/odeme`, { yontem: "POST", govde: { basarili }, jeton });
      router.dismissAll();
      router.navigate({ pathname: "/rezervasyonlarim/[no]", params: { no, odeme: y.sonuc } }, { withAnchor: true });
    } catch (e) {
      setHata(hataMetni(e));
    } finally {
      setBekliyor("");
    }
  }

  return (
    <ScrollView style={ortak.ekran} contentContainerStyle={ortak.icerik}>
      <Stack.Screen options={{ title: "Kapora ödemesi", headerBackVisible: false, gestureEnabled: false }} />
      {!rz && !hata && <Yukleniyor />}
      {rz && (
        <>
          <View style={s.ust}>
            <Text style={s.ustEtiket}>Rezervasyon numaranız</Text>
            <Text testID="rezervasyon-no" style={s.no}>{rz.no}</Text>
            <Text style={s.ustMetin}>{rz.sinif.ad}, {rz.alis.sube}, {yaz.uzun(rz.alis.zaman)}</Text>
          </View>
          <Kart baslik="Ödenecek kapora">
            <Text style={s.tutar}>{tl(rz.kapora)}</Text>
            <Satir sol="Kiralama toplamı" sag={tl(rz.tutar)} />
            <Satir sol="Teslimde ödenecek" sag={tl(rz.tutar - rz.kapora)} />
            {rz.odemeSonZamani && (
              <Text style={[ortak.soluk, kalan < 300 && { color: renk.kirmizi }]}>
                Araç sizin için {Math.floor(kalan / 60)} dk {String(kalan % 60).padStart(2, "0")} sn ayrılmış durumda. Bu sürede ödenmezse rezervasyon iptal edilir.
              </Text>
            )}
          </Kart>
          <Kutu tur="bilgi">Prototipte gerçek kart bilgisi alınmaz. Sanal POS yerine ödemenin sonucunu aşağıdan seçin; ikisi de sistemde gerçek akışı çalıştırır.</Kutu>
          <Dugme testID="ode" bekliyor={bekliyor === "tamam"} pasif={!!bekliyor || rz.durum !== "BEKLEMEDE"} onPress={() => ode(true)}>Kaporayı öde (test kartı)</Dugme>
          <Dugme tur="ikincil" bekliyor={bekliyor === "hata"} pasif={!!bekliyor || rz.durum !== "BEKLEMEDE"} onPress={() => ode(false)}>Başarısız ödemeyi dene</Dugme>
        </>
      )}
      {hata ? <Kutu tur="hata">{hata}</Kutu> : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  ust: { backgroundColor: renk.mavi, borderRadius: 12, padding: 18, gap: 4 },
  ustEtiket: { fontFamily: yazi.orta, fontSize: 13.5, color: renk.maviYazi },
  no: { fontFamily: yazi.siyah, fontSize: 32, color: renk.beyaz, letterSpacing: 1 },
  ustMetin: { fontFamily: yazi.orta, fontSize: 14.5, color: renk.beyaz },
  tutar: { fontFamily: yazi.siyah, fontSize: 30, color: renk.asfalt },
});
