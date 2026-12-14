import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Dugme, Etiket, Kart, Kutu, ortak, Plaka, Satir, Yukleniyor } from "@/bilesenler/temel";
import { ApiHatasi, hataMetni, istek, type Mesaj, type Rezervasyon } from "@/lib/api";
import { rezervasyonlariOku, rezervasyonSil } from "@/lib/depo";
import { renk, REZERVASYON_DURUMU, tl, yazi } from "@/lib/tema";
import { yaz } from "@/lib/zaman";

export default function RezervasyonDetayi() {
  const { no, odeme } = useLocalSearchParams<{ no: string; odeme?: string }>();
  const [jeton, setJeton] = useState<string | null>(null);
  const [rz, setRz] = useState<Rezervasyon | null>(null);
  const [mesajlar, setMesajlar] = useState<Mesaj[]>([]);
  const [hata, setHata] = useState("");
  const [bulunamadi, setBulunamadi] = useState(false);
  const [bilgi, setBilgi] = useState("");
  const [yenileniyor, setYenileniyor] = useState(false);
  const [iptalEdiliyor, setIptalEdiliyor] = useState(false);

  const yukle = useCallback(async () => {
    const kayit = (await rezervasyonlariOku()).find((r) => r.no === no);
    if (!kayit) { setHata("Bu rezervasyon cihazda kayıtlı değil."); return; }
    setJeton(kayit.jeton);
    try {
      const [a, b] = await Promise.all([
        istek<{ rezervasyon: Rezervasyon }>(`/rezervasyonlar/${no}`, { jeton: kayit.jeton }),
        istek<{ mesajlar: Mesaj[] }>(`/rezervasyonlar/${no}/mesajlar`, { jeton: kayit.jeton }),
      ]);
      setRz(a.rezervasyon); setMesajlar(b.mesajlar); setHata("");
    } catch (e) {
      if (e instanceof ApiHatasi && e.durum === 404) setBulunamadi(true);
      setHata(hataMetni(e));
    }
  }, [no]);
  useFocusEffect(useCallback(() => { yukle(); }, [yukle]));

  function iptalSor() {
    if (!rz) return;
    Alert.alert("Rezervasyonu iptal et", rz.iptalUcreti === 0
      ? "Alışa 24 saatten fazla olduğu için iptal ücretsizdir. Ödediğiniz kapora kartınıza iade edilir."
      : `Alışa 24 saatten az kaldığı için ${tl(rz.iptalUcreti)} (1 günlük kira) kesinti uygulanır.`, [
      { text: "Vazgeç", style: "cancel" },
      { text: "İptal et", style: "destructive", onPress: iptalEt },
    ]);
  }
  async function iptalEt() {
    setIptalEdiliyor(true);
    try {
      const y = await istek<{ iade: number; rezervasyon: Rezervasyon }>(`/rezervasyonlar/${no}/iptal`, { yontem: "POST", jeton });
      setRz(y.rezervasyon);
      setBilgi(y.iade > 0 ? `Rezervasyon iptal edildi. ${tl(y.iade)} kartınıza 7 gün içinde iade edilecek.` : "Rezervasyon iptal edildi.");
      await yukle();
    } catch (e) {
      setHata(hataMetni(e));
    } finally {
      setIptalEdiliyor(false);
    }
  }

  const d = rz ? REZERVASYON_DURUMU[rz.durum] : null;
  return (
    <ScrollView style={ortak.ekran} contentContainerStyle={ortak.icerik}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={async () => { setYenileniyor(true); await yukle(); setYenileniyor(false); }} />}>
      <Stack.Screen options={{ title: no }} />
      {odeme === "tamam" && <Kutu tur="basari" testID="odeme-tamam">Kapora ödendi, rezervasyonunuz onaylandı. Onay mesajı telefonunuza ve e-postanıza gönderildi.</Kutu>}
      {odeme === "basarisiz" && <Kutu tur="hata">Ödeme alınamadı; rezervasyon iptal edildi. Yeniden arama yaparak tekrar deneyebilirsiniz.</Kutu>}
      {bilgi ? <Kutu tur="basari">{bilgi}</Kutu> : null}
      {hata ? <Kutu tur="hata">{bulunamadi ? "Bu rezervasyon sunucuda bulunamadı. Örnek veriler yenilenmiş olabilir." : hata}</Kutu> : null}
      {bulunamadi && <Dugme tur="ikincil" onPress={async () => { await rezervasyonSil(no); router.back(); }}>Listeden kaldır</Dugme>}
      {!rz && !hata && <Yukleniyor />}
      {rz && d && (
        <>
          <View style={s.ust}>
            <View style={[ortak.yatay, { justifyContent: "space-between" }]}>
              <Text style={s.no}>{rz.no}</Text>
              <Etiket renk={d[1]}>{d[0]}</Etiket>
            </View>
            <Text style={ortak.metin}>{rz.sinif.ad} <Text style={ortak.soluk}>({rz.sinif.ornekler})</Text></Text>
            {rz.plaka && <Plaka plaka={rz.plaka} />}
          </View>
          <Kart>
            <Bilgi baslik="Alış" deger={`${rz.alis.sube}, ${yaz.uzun(rz.alis.zaman)}`} alt={rz.alis.adres} />
            <Bilgi baslik="İade" deger={`${rz.iade.sube}, ${yaz.uzun(rz.iade.zaman)}`} alt={rz.iade.adres} />
            <Bilgi baslik="Km hakkı" deger={`${rz.kmHakki.toLocaleString("tr-TR")} km (${rz.gun} gün)`} />
          </Kart>
          <Kart baslik="Ödeme">
            <Satir sol="Kiralama toplamı" sag={tl(rz.tutar)} />
            {rz.hizmetler.length > 0 && <Text style={ortak.soluk}>Ek hizmetler dahil: {rz.hizmetler.map((h) => `${h.ad} (${tl(h.tutar)})`).join(", ")}.</Text>}
            <Satir sol="Ödenen kapora" sag={tl(rz.odenenKapora)} />
            {rz.iadeEdilen > 0 && <Satir sol="İade edilen" sag={tl(rz.iadeEdilen)} />}
            {["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum) && <Satir kalin sol="Teslimde ödenecek" sag={tl(rz.tutar - rz.odenenKapora)} />}
            {["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum) && <Text style={ortak.soluk}>Teslimde kartınızdan {tl(rz.depozito)} depozito provizyonu alınır; iadeden sonra en geç 7 gün içinde kaldırılır.</Text>}
          </Kart>
          {rz.durum === "BEKLEMEDE" && <Dugme onPress={() => router.push({ pathname: "/kirala/odeme", params: { no: rz.no } })}>Kapora ödemesini tamamla</Dugme>}

          <Kart baslik="Mesajlar" sag={<Text style={ortak.soluk}>{mesajlar.length}</Text>}>
            <Text style={ortak.soluk}>Telefonunuza ve e-postanıza giden bildirimlerin kopyası. Teslimde istenen sözleşme onay kodu da burada görünür.</Text>
            {mesajlar.length === 0 && <Text style={ortak.soluk}>Henüz mesaj yok.</Text>}
            {mesajlar.map((m) => (
              <View key={m.id} testID="mesaj" style={s.mesaj}>
                <View style={[ortak.yatay, { justifyContent: "space-between" }]}>
                  <Text style={[ortak.metin, ortak.kalin, { flex: 1 }]}>{m.konu}</Text>
                  <Text style={ortak.soluk}>{m.kanal === "SMS" ? "SMS" : "E-posta"}, {yaz.kisa(m.zaman)} {yaz.saat(m.zaman)}</Text>
                </View>
                <Text style={ortak.metin}>{m.icerik}</Text>
              </View>
            ))}
          </Kart>

          {rz.iptalEdilebilir && (
            <Dugme tur="tehlike" testID="iptal" bekliyor={iptalEdiliyor} onPress={iptalSor}>Rezervasyonu iptal et</Dugme>
          )}
          {rz.iptalNedeni && <Text style={ortak.soluk}>İptal nedeni: {rz.iptalNedeni}</Text>}
        </>
      )}
    </ScrollView>
  );
}

function Bilgi({ baslik, deger, alt }: { baslik: string; deger: string; alt?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={s.bilgiBaslik}>{baslik}</Text>
      <Text style={ortak.metin}>{deger}</Text>
      {alt ? <Text style={ortak.soluk}>{alt}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  ust: { backgroundColor: renk.beyaz, borderRadius: 10, borderWidth: 1, borderColor: renk.cizgi, borderTopWidth: 5, borderTopColor: renk.mavi, padding: 16, gap: 8 },
  no: { fontFamily: yazi.siyah, fontSize: 26, color: renk.asfalt, letterSpacing: 0.8 },
  bilgiBaslik: { fontFamily: yazi.kalin, fontSize: 12.5, color: renk.gri },
  mesaj: { borderTopWidth: 1, borderTopColor: renk.cizgi, paddingTop: 10, gap: 4 },
});
