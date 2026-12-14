import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { AracSilueti } from "@/bilesenler/belge";
import { Dugme, Kutu, ortak, Yukleniyor } from "@/bilesenler/temel";
import { hataMetni, istek, type AramaYaniti } from "@/lib/api";
import { renk, tl, yazi } from "@/lib/tema";
import { yaz } from "@/lib/zaman";

export default function Sonuclar() {
  const p = useLocalSearchParams<Record<string, string>>();
  const [veri, setVeri] = useState<AramaYaniti | null>(null);
  const [hata, setHata] = useState("");
  const [yenileniyor, setYenileniyor] = useState(false);
  const sorgu = new URLSearchParams({ alisSube: p.alisSube, iadeSube: p.iadeSube, alisTarih: p.alisTarih, alisSaat: p.alisSaat, iadeTarih: p.iadeTarih, iadeSaat: p.iadeSaat }).toString();

  const yukle = useCallback(async () => {
    try {
      setVeri(await istek<AramaYaniti>(`/arama?${sorgu}`));
      setHata("");
    } catch (e) {
      setHata(hataMetni(e));
    }
  }, [sorgu]);
  useFocusEffect(useCallback(() => { yukle(); }, [yukle]));

  return (
    <ScrollView style={ortak.ekran} contentContainerStyle={ortak.icerik}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={async () => { setYenileniyor(true); await yukle(); setYenileniyor(false); }} />}>
      <Stack.Screen options={{ title: "Müsait araçlar" }} />
      {hata ? <Kutu tur="hata">{hata}</Kutu> : null}
      {!veri && !hata && <Yukleniyor metin="Müsait araçlar hesaplanıyor…" />}
      {veri && (
        <>
          <View>
            <Text style={ortak.baslik}>{yaz.kisa(veri.alis)} – {yaz.kisa(veri.iade)}, {veri.gun} gün</Text>
            <Text style={ortak.soluk}>Fiyatlar {veri.gun} günlük kira toplamıdır; ek hizmetler bir sonraki adımda seçilir.</Text>
          </View>
          {veri.siniflar.map((x) => {
            const yok = x.musait === 0;
            return (
              <View key={x.id} testID={`sinif-${x.id}`} style={[s.kart, yok && { opacity: 0.7 }]}>
                <View style={[ortak.yatay, { alignItems: "flex-start" }]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={ortak.altBaslik}>{x.ad}</Text>
                    <Text style={ortak.soluk}>{x.ornekler}</Text>
                  </View>
                  <AracSilueti tip={x.ad} soluk={yok} genislik={96} />
                </View>
                <Text style={[ortak.soluk, { color: renk.asfalt }]}>{x.ozellikler}</Text>
                {yok ? (
                  <Text style={ortak.soluk}>Bu tarihlerde bu sınıfta boşta araç kalmadı. Başka bir sınıfı ya da farklı tarihleri deneyin.</Text>
                ) : (
                  <Text style={ortak.soluk}>
                    {x.kmHakki.toLocaleString("tr-TR")} km dahil, aşan km başına {x.kmAsimUcreti} TL. Depozito {tl(x.depozito)}. Sürücü en az {x.minYas} yaşında, ehliyet {x.minEhliyetYili} yıllık.
                  </Text>
                )}
                {x.musait > 0 && x.musait <= 2 && <Text style={s.son}>Bu sınıfta son {x.musait} araç.</Text>}
                <View style={s.alt}>
                  <View style={{ flex: 1 }}>
                    {!yok && <Text style={s.fiyat}>{tl(x.toplam)}</Text>}
                    <Text style={ortak.soluk}>günlük {tl(x.gunlukFiyat)}{x.indirim > 0 ? `, %${Math.round((x.indirim / x.kiraBrut) * 100)} indirim` : ""}{x.sezon > 1 ? ", yaz sezonu" : ""}</Text>
                  </View>
                  <Dugme testID={`sec-${x.id}`} pasif={yok} onPress={() => router.push({ pathname: "/kirala/rezervasyon", params: { ...p, sinif: String(x.id) } })}>
                    {yok ? "Dolu" : "Seç"}
                  </Dugme>
                </View>
              </View>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  kart: { backgroundColor: renk.beyaz, borderRadius: 10, borderWidth: 1, borderColor: renk.cizgi, padding: 16, gap: 8 },
  alt: { flexDirection: "row", alignItems: "center", gap: 12, borderTopWidth: 1, borderTopColor: renk.cizgi, paddingTop: 12, marginTop: 4 },
  fiyat: { fontFamily: yazi.siyah, fontSize: 22, color: renk.asfalt },
  son: { fontFamily: yazi.kalin, fontSize: 13.5, color: renk.kirmizi },
});
