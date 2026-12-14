import { router, Stack } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Cip, Dugme, Kutu, Logo, ortak } from "@/bilesenler/temel";
import { hataMetni, istek, type Sube } from "@/lib/api";
import { renk, yazi } from "@/lib/tema";
import { GUN_MS, gunAnahtari, yaz } from "@/lib/zaman";

const SAATLER = Array.from({ length: 25 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

/** UC-01 Müsait Araç Ara. Web sitesindeki yön levhası, telefonda tek sütun ve dokunmatik seçimlerle. */
export default function Arama() {
  const [subeler, setSubeler] = useState<Sube[]>([]);
  const [hata, setHata] = useState("");
  const [alisSube, setAlisSube] = useState<number | null>(null);
  const [iadeSube, setIadeSube] = useState<number | null>(null);
  const [farkliIade, setFarkliIade] = useState(false);
  const [simdi] = useState(() => new Date());
  const gunler = useMemo(() => Array.from({ length: 30 }, (_, i) => new Date(simdi.getTime() + i * GUN_MS)), [simdi]);
  const [gun, setGun] = useState(1);
  const [saat, setSaat] = useState("10:00");
  const [sure, setSure] = useState(3);

  useEffect(() => {
    istek<{ subeler: Sube[] }>("/subeler")
      .then((y) => { setSubeler(y.subeler); setAlisSube(y.subeler[0]?.id ?? null); setHata(""); })
      .catch((e) => setHata(hataMetni(e)));
  }, []);

  // Bugün seçiliyse en erken 1 saat sonrası seçilebilir (sunucudaki kuralla aynı).
  const t = new Date(simdi.getTime() + 3 * 3600_000);
  const simdiDakika = t.getUTCHours() * 60 + t.getUTCMinutes();
  const uygunSaatler = SAATLER.filter((x) => gun > 0 || Number(x.slice(0, 2)) * 60 + Number(x.slice(3)) >= simdiDakika + 60);
  const secilenSaat = uygunSaatler.includes(saat) ? saat : uygunSaatler[0];
  const alis = gunAnahtari(gunler[gun]);
  const iadeGunu = new Date(gunler[gun].getTime() + sure * GUN_MS);
  const iadeSubeId = farkliIade ? iadeSube ?? alisSube : alisSube;

  function ara() {
    if (!alisSube || !secilenSaat) return;
    router.push({ pathname: "/kirala/sonuclar", params: {
      alisSube: String(alisSube), iadeSube: String(iadeSubeId), alisTarih: alis, alisSaat: secilenSaat, iadeTarih: gunAnahtari(iadeGunu), iadeSaat: secilenSaat,
    } });
  }

  return (
    <SafeAreaView edges={["top"]} style={ortak.ekran}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={ortak.icerik} keyboardShouldPersistTaps="handled">
        <View style={[ortak.yatay, { justifyContent: "space-between" }]}>
          <View style={ortak.yatay}>
            <Logo boyut={34} />
            <View><Text style={s.marka}>Anahtar</Text><Text style={ortak.soluk}>Araç Kiralama</Text></View>
          </View>
        </View>

        <View style={s.levha}>
          <View style={s.levhaIc}>
            <Text style={s.levhaBaslik}>Aracı nereden alacaksınız?</Text>
            {hata ? <Kutu tur="hata">{hata}</Kutu> : null}
            <View style={s.cipler}>
              {subeler.map((x) => <Cip key={x.id} koyu testID={`sube-${x.id}`} secili={alisSube === x.id} onPress={() => setAlisSube(x.id)}>{x.ad}</Cip>)}
            </View>
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: farkliIade }} onPress={() => setFarkliIade(!farkliIade)} style={s.anahtar}>
              <View style={[s.anahtarKutu, farkliIade && s.anahtarAcik]}><View style={[s.anahtarTop, farkliIade && { alignSelf: "flex-end" }]} /></View>
              <Text style={s.levhaMetin}>Farklı bir noktaya iade edeceğim</Text>
            </Pressable>
            {farkliIade && (
              <View style={s.cipler}>
                {subeler.map((x) => <Cip key={x.id} koyu secili={iadeSubeId === x.id} onPress={() => setIadeSube(x.id)}>{x.ad}</Cip>)}
              </View>
            )}

            <Text style={[s.levhaBaslik, s.ayrac]}>Ne zaman?</Text>
            <ScrollView testID="gunler" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {gunler.map((d, i) => (
                <Pressable key={i} testID={`gun-${i}`} accessibilityRole="button" accessibilityState={{ selected: gun === i }} onPress={() => setGun(i)} style={[s.gun, gun === i && s.gunSecili]}>
                  <Text style={[s.gunUst, gun === i && { color: renk.mavi }]}>{i === 0 ? "Bugün" : i === 1 ? "Yarın" : yaz.gunKisa(d)}</Text>
                  <Text style={[s.gunAlt, gun === i && { color: renk.mavi }]}>{yaz.kisa(d)}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {uygunSaatler.map((x) => <Cip key={x} koyu secili={secilenSaat === x} onPress={() => setSaat(x)}>{x}</Cip>)}
            </ScrollView>

            <Text style={[s.levhaBaslik, s.ayrac]}>Kaç gün?</Text>
            <View style={[ortak.yatay, { gap: 14 }]}>
              <Pressable accessibilityLabel="Bir gün azalt" onPress={() => setSure(Math.max(1, sure - 1))} style={s.adim}><Text style={s.adimYazi}>−</Text></Pressable>
              <Text testID="sure" style={s.sure}>{sure}</Text>
              <Pressable accessibilityLabel="Bir gün artır" onPress={() => setSure(Math.min(29, sure + 1))} style={s.adim}><Text style={s.adimYazi}>+</Text></Pressable>
              <Text style={[s.levhaMetin, { flex: 1 }]}>İade {yaz.kisa(iadeGunu)} {yaz.gunKisa(iadeGunu)}, {secilenSaat ?? "–"}</Text>
            </View>

            <Dugme tur="sari" testID="ara" pasif={!alisSube || !secilenSaat} onPress={ara} style={{ marginTop: 8 }}>Müsait araçları göster</Dugme>
          </View>
        </View>

        <View style={s.kurallar}>
          <Kural baslik="Ücretsiz iptal">Alış saatinden 24 saat öncesine kadar. Son 24 saatte en fazla 1 günlük ücret alınır.</Kural>
          <Kural baslik="Geç iadede 1 saat tolerans">İlk 1 saatlik gecikme için ücret alınmaz.</Kural>
          <Kural baslik="Depozito 7 gün içinde iade">Provizyon, araç iade edildikten sonra en geç 7 gün içinde kaldırılır.</Kural>
        </View>
        <Text style={[ortak.soluk, { textAlign: "center" }]}>Bu uygulama bir ders prototipidir; gerçek kiralama yapılmaz.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Kural({ baslik, children }: { baslik: string; children: string }) {
  return (
    <View style={s.kural}>
      <Text style={[ortak.metin, ortak.kalin]}>{baslik}</Text>
      <Text style={ortak.soluk}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  marka: { fontFamily: yazi.siyah, fontSize: 20, color: renk.asfalt, lineHeight: 22 },
  // Yön levhası: mavi zemin, içte beyaz çerçeve (Karayolları bilgi levhaları gibi)
  levha: { backgroundColor: renk.mavi, borderRadius: 12, padding: 4 },
  levhaIc: { borderWidth: 2, borderColor: renk.beyaz, borderRadius: 9, padding: 16, gap: 12 },
  levhaBaslik: { fontFamily: yazi.siyah, fontSize: 19, color: renk.beyaz },
  levhaMetin: { fontFamily: yazi.orta, fontSize: 14, color: renk.maviYazi },
  ayrac: { borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.28)", paddingTop: 14, marginTop: 4 },
  cipler: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  anahtar: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  anahtarKutu: { width: 44, height: 26, borderRadius: 13, backgroundColor: "rgba(255,255,255,0.25)", padding: 3 },
  anahtarAcik: { backgroundColor: renk.sinyal },
  anahtarTop: { width: 20, height: 20, borderRadius: 10, backgroundColor: renk.beyaz },
  gun: { width: 64, minHeight: 58, borderRadius: 8, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.45)", alignItems: "center", justifyContent: "center", paddingTop: 4 },
  gunSecili: { backgroundColor: renk.beyaz, borderColor: renk.beyaz },
  gunUst: { fontFamily: yazi.kalin, fontSize: 13, color: renk.maviYazi },
  gunAlt: { fontFamily: yazi.siyah, fontSize: 15, color: renk.beyaz },
  adim: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: renk.beyaz, alignItems: "center", justifyContent: "center" },
  adimYazi: { fontFamily: yazi.siyah, fontSize: 24, color: renk.beyaz, marginTop: 2 },
  sure: { fontFamily: yazi.siyah, fontSize: 30, color: renk.beyaz, minWidth: 36, textAlign: "center", paddingTop: 6 },
  kurallar: { gap: 10 },
  kural: { borderLeftWidth: 3, borderLeftColor: renk.sinyal, paddingLeft: 12, gap: 2 },
});
