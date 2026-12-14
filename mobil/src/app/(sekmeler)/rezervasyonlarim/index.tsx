import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Alan, Dugme, Etiket, Kart, Kutu, ortak } from "@/bilesenler/temel";
import { ApiHatasi, hataMetni, istek, type Rezervasyon } from "@/lib/api";
import { rezervasyonEkle, rezervasyonlariOku } from "@/lib/depo";
import { renk, REZERVASYON_DURUMU, yazi } from "@/lib/tema";
import { yaz } from "@/lib/zaman";

type Satir = { no: string; rz: Rezervasyon | null; hata?: string };

/** UC-05 Rezervasyonu Görüntüle/İptal Et: cihazdaki rezervasyonlar ve web sitesinden yapılanı ekleme. */
export default function Rezervasyonlarim() {
  const [liste, setListe] = useState<Satir[] | null>(null);
  const [no, setNo] = useState("");
  const [tel, setTel] = useState("");
  const [hata, setHata] = useState("");
  const [ekleniyor, setEkleniyor] = useState(false);
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(async () => {
    const kayitlar = await rezervasyonlariOku();
    setListe(await Promise.all(kayitlar.map(async (k) => {
      try {
        return { no: k.no, rz: (await istek<{ rezervasyon: Rezervasyon }>(`/rezervasyonlar/${k.no}`, { jeton: k.jeton })).rezervasyon };
      } catch (e) {
        return { no: k.no, rz: null, hata: e instanceof ApiHatasi && e.durum === 404 ? "Bulunamadı" : "Güncellenemedi" };
      }
    })));
  }, []);
  useFocusEffect(useCallback(() => { yukle(); }, [yukle]));

  async function ekle() {
    setEkleniyor(true);
    setHata("");
    try {
      const y = await istek<{ no: string; jeton: string }>("/rezervasyonlar/bul", { yontem: "POST", govde: { no, tel } });
      await rezervasyonEkle(y.no, y.jeton);
      setNo(""); setTel("");
      await yukle();
    } catch (e) {
      setHata(hataMetni(e));
    } finally {
      setEkleniyor(false);
    }
  }

  return (
    <ScrollView style={ortak.ekran} contentContainerStyle={ortak.icerik} keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={async () => { setYenileniyor(true); await yukle(); setYenileniyor(false); }} />}>
      <Stack.Screen options={{ title: "Rezervasyonlarım" }} />
      {liste?.length === 0 && (
        <Kart>
          <Text style={ortak.altBaslik}>Henüz rezervasyon yok</Text>
          <Text style={ortak.soluk}>Bu cihazdan yaptığınız rezervasyonlar burada görünür. Web sitesinden ya da telefonla yaptığınız bir rezervasyonu aşağıdan ekleyebilirsiniz.</Text>
          <Dugme tur="ikincil" onPress={() => router.navigate("/kirala")}>Araç ara</Dugme>
        </Kart>
      )}
      {liste?.map((x) => {
        const d = x.rz ? REZERVASYON_DURUMU[x.rz.durum] : null;
        return (
          <Pressable key={x.no} testID={`rez-${x.no}`} accessibilityRole="button" onPress={() => router.push({ pathname: "/rezervasyonlarim/[no]", params: { no: x.no } })}
            style={({ pressed }) => [s.satir, pressed && { backgroundColor: renk.maviAcik }]}>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={ortak.yatay}><Text style={s.no}>{x.no}</Text>{d ? <Etiket renk={d[1]}>{d[0]}</Etiket> : <Etiket renk="gri">{x.hata ?? ""}</Etiket>}</View>
              {x.rz && <Text style={ortak.soluk}>{x.rz.sinif.ad}, {x.rz.alis.sube}, {yaz.uzun(x.rz.alis.zaman)}</Text>}
            </View>
            <Text style={s.ok}>›</Text>
          </Pressable>
        );
      })}
      <Kart baslik="Rezervasyon ekle">
        <Text style={ortak.soluk}>Web sitesinden, telefonla ya da şubede yaptığınız rezervasyonu numarası ve telefonunuzun son 4 hanesiyle ekleyin.</Text>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1.4 }}><Alan etiket="Rezervasyon no" placeholder="A26-XXXXX" autoCapitalize="characters" value={no} onChangeText={setNo} /></View>
          <View style={{ flex: 1 }}><Alan etiket="Telefon son 4" keyboardType="number-pad" maxLength={4} value={tel} onChangeText={(t) => setTel(t.replace(/\D/g, ""))} /></View>
        </View>
        {hata ? <Kutu tur="hata">{hata}</Kutu> : null}
        <Dugme tur="ikincil" bekliyor={ekleniyor} pasif={no.trim().length < 6 || tel.length !== 4} onPress={ekle}>Ekle</Dugme>
      </Kart>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  satir: { backgroundColor: renk.beyaz, borderRadius: 10, borderWidth: 1, borderColor: renk.cizgi, padding: 14, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 64 },
  no: { fontFamily: yazi.siyah, fontSize: 17, color: renk.asfalt, letterSpacing: 0.5 },
  ok: { fontFamily: yazi.kalin, fontSize: 28, color: renk.gri },
});
