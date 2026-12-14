import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Alan, Cip, Dugme, Etiket, Kart, Kutu, Logo, ortak, Plaka, Yukleniyor } from "@/bilesenler/temel";
import { hataMetni, SUNUCU, type BugunYaniti } from "@/lib/api";
import { useOturum } from "@/lib/oturum";
import { renk, yazi, type EtiketRengi } from "@/lib/tema";
import { yaz } from "@/lib/zaman";

export default function Personel() {
  const { oturum, hazir } = useOturum();
  if (!hazir) return <Yukleniyor />;
  return oturum ? <Bugun /> : <Giris />;
}

function Giris() {
  const { giris } = useOturum();
  const [eposta, setEposta] = useState("");
  const [parola, setParola] = useState("");
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);
  async function gonder() {
    setBekliyor(true); setHata("");
    try { await giris(eposta, parola); } catch (e) { setHata(hataMetni(e)); } finally { setBekliyor(false); }
  }
  return (
    <KeyboardAvoidingView style={ortak.ekran} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: "Personel girişi" }} />
      <ScrollView contentContainerStyle={ortak.icerik} keyboardShouldPersistTaps="handled">
        <View style={[ortak.yatay, { marginVertical: 8 }]}>
          <Logo boyut={40} />
          <View style={{ flex: 1 }}>
            <Text style={ortak.altBaslik}>Şube ve vale ekranı</Text>
            <Text style={ortak.soluk}>Teslim ve iade belgelerini araç başında doldurun. Belge, bağlantı koparsa cihazda saklanır.</Text>
          </View>
        </View>
        <Kart>
          <Alan etiket="E-posta" testID="eposta" keyboardType="email-address" autoCapitalize="none" autoComplete="email" value={eposta} onChangeText={setEposta} />
          <Alan etiket="Parola" testID="parola" secureTextEntry autoComplete="password" value={parola} onChangeText={setParola} onSubmitEditing={gonder} />
          {hata ? <Kutu tur="hata">{hata}</Kutu> : null}
          <Dugme testID="giris" bekliyor={bekliyor} pasif={!eposta || !parola} onPress={gonder}>Giriş yap</Dugme>
        </Kart>
        <Kutu tur="bilgi">Ders prototipi demo hesapları: danisman@anahtar.test, vale@anahtar.test (parola Anahtar2027). Filo, ceza ve raporlar web panelindedir.</Kutu>
        <Text style={[ortak.soluk, { textAlign: "center" }]}>Sunucu: {SUNUCU.replace(/^https?:\/\//, "")}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const TESLIM_DURUMU: Record<BugunYaniti["teslimler"][number]["durum"], [string, EtiketRengi]> = {
  TESLIM_EDILDI: ["Teslim edildi", "yesil"],
  ATAMA_GEREKLI: ["Atama gerekli", "kirmizi"],
  MUSTERI_BEKLENIYOR: ["Müşteri bekleniyor", "sari"],
  TESLIME_HAZIR: ["Teslime hazır", "mavi"],
};

function Bugun() {
  const { oturum, cikis, personelIstegi } = useOturum();
  const [sube, setSube] = useState<string>(String(oturum!.personel.subeId));
  const [veri, setVeri] = useState<BugunYaniti | null>(null);
  const [hata, setHata] = useState("");
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(async () => {
    try {
      setVeri(await personelIstegi<BugunYaniti>(`/personel/bugun?sube=${sube}`));
      setHata("");
    } catch (e) { setHata(hataMetni(e)); }
  }, [personelIstegi, sube]);
  useFocusEffect(useCallback(() => { yukle(); }, [yukle]));

  const bekleyen = veri?.teslimler.filter((t) => t.durum !== "TESLIM_EDILDI").length ?? 0;
  return (
    <ScrollView style={ortak.ekran} contentContainerStyle={ortak.icerik}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={async () => { setYenileniyor(true); await yukle(); setYenileniyor(false); }} />}>
      <Stack.Screen options={{ title: "Bugün", headerRight: () => <Pressable onPress={cikis} hitSlop={10}><Text style={s.cikis}>Çıkış</Text></Pressable> }} />
      <View>
        <Text style={ortak.baslik}>Merhaba {oturum!.personel.adSoyad.split(" ")[0]}</Text>
        <Text style={ortak.soluk}>{oturum!.personel.rolAd}, {oturum!.personel.subeAd}. {veri ? yaz.uzun(veri.simdi).split(",")[0] : ""}</Text>
      </View>
      {veri && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Cip testID="sube-tumu" secili={sube === "tumu"} onPress={() => setSube("tumu")}>Tümü</Cip>
          {veri.subeler.map((x) => <Cip key={x.id} secili={sube === String(x.id)} onPress={() => setSube(String(x.id))}>{x.ad}</Cip>)}
        </ScrollView>
      )}
      {hata ? <Kutu tur="hata">{hata}</Kutu> : null}
      {!veri && !hata && <Yukleniyor />}
      {veri && (
        <>
          <View style={s.sayilar}>
            <View style={s.sayi}><Text style={s.sayiDeger}>{bekleyen}</Text><Text style={ortak.soluk}>teslim yapılacak</Text></View>
            <View style={s.sayi}><Text style={s.sayiDeger}>{veri.iadeler.length}</Text><Text style={ortak.soluk}>iade alınacak</Text></View>
          </View>
          <Text style={ortak.altBaslik}>Teslim edilecekler</Text>
          {veri.teslimler.length === 0 && <Text style={ortak.soluk}>Bugün bu noktadan teslim yok.</Text>}
          {veri.teslimler.map((t) => {
            const d = TESLIM_DURUMU[t.durum];
            return (
              <Pressable key={t.rezervasyonId} testID={`teslim-${t.no}`} accessibilityRole="button" disabled={t.durum === "TESLIM_EDILDI"}
                onPress={() => router.push({ pathname: "/personel/teslim/[id]", params: { id: String(t.rezervasyonId) } })}
                style={({ pressed }) => [s.is, pressed && { backgroundColor: renk.maviAcik }, t.durum === "MUSTERI_BEKLENIYOR" && s.vurgu]}>
                <Text style={s.saat}>{yaz.saat(t.zaman)}</Text>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[ortak.metin, ortak.kalin]}>{t.musteri}</Text>
                  <Text style={ortak.soluk}>{t.sinif}, {t.gun} gün{t.hizmetler.length ? `, ${t.hizmetler.join(", ").toLocaleLowerCase("tr-TR")}` : ""}</Text>
                  <View style={ortak.yatay}>{t.plaka ? <Plaka plaka={t.plaka} /> : null}<Etiket renk={d[1]}>{d[0]}</Etiket></View>
                </View>
                {t.durum !== "TESLIM_EDILDI" && <Text style={s.ok}>›</Text>}
              </Pressable>
            );
          })}
          <Text style={[ortak.altBaslik, { marginTop: 8 }]}>İade alınacaklar</Text>
          {veri.iadeler.length === 0 && <Text style={ortak.soluk}>Bugün bu noktaya iade yok.</Text>}
          {veri.iadeler.map((k) => (
            <Pressable key={k.kiralamaId} testID={`iade-${k.sozlesmeNo}`} accessibilityRole="button"
              onPress={() => router.push({ pathname: "/personel/iade/[id]", params: { id: String(k.kiralamaId) } })}
              style={({ pressed }) => [s.is, pressed && { backgroundColor: renk.maviAcik }, k.gecikti && s.vurgu]}>
              <Text style={s.saat}>{yaz.saat(k.zaman)}</Text>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[ortak.metin, ortak.kalin]}>{k.musteri}</Text>
                <Text style={ortak.soluk}>{k.sinif}, teslimde {k.teslimKm?.toLocaleString("tr-TR")} km, yakıt {k.teslimYakit}/8</Text>
                <View style={ortak.yatay}>{k.plaka ? <Plaka plaka={k.plaka} /> : null}{k.gecikti ? <Etiket renk="kirmizi">Gecikti</Etiket> : <Etiket renk="mavi">Bekleniyor</Etiket>}</View>
              </View>
              <Text style={s.ok}>›</Text>
            </Pressable>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  cikis: { fontFamily: yazi.kalin, color: renk.mavi, fontSize: 15 },
  sayilar: { flexDirection: "row", gap: 10 },
  sayi: { flex: 1, backgroundColor: renk.beyaz, borderRadius: 10, borderWidth: 1, borderColor: renk.cizgi, padding: 14 },
  sayiDeger: { fontFamily: yazi.siyah, fontSize: 30, color: renk.mavi },
  is: { backgroundColor: renk.beyaz, borderRadius: 10, borderWidth: 1, borderColor: renk.cizgi, padding: 14, flexDirection: "row", gap: 12, alignItems: "center" },
  vurgu: { borderLeftWidth: 4, borderLeftColor: renk.sinyal },
  saat: { fontFamily: yazi.siyah, fontSize: 17, color: renk.asfalt, width: 50, alignSelf: "flex-start", paddingTop: 2 },
  ok: { fontFamily: yazi.kalin, fontSize: 28, color: renk.gri },
});
