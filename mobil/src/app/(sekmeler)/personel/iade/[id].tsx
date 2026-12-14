import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { FotoYuvalari, fotoVerisi, Kroki, YakitSecici, type BelgeFotosu } from "@/bilesenler/belge";
import { Alan, Dugme, Kart, Kutu, Onay, ortak, Plaka, Satir, Yukleniyor } from "@/bilesenler/temel";
import { ApiHatasi, hataMetni, type EkUcret, type HasarNoktasi, type IadeBilgisi } from "@/lib/api";
import { taslakOku, taslakSil, taslakYaz } from "@/lib/depo";
import { useOturum } from "@/lib/oturum";
import { renk, tl, yazi } from "@/lib/tema";
import { yaz } from "@/lib/zaman";

type Taslak = { km: string; yakit: number; hasarlar: HasarNoktasi[]; fotolar: BelgeFotosu[]; musteriOnay: boolean };
const YUVALAR = ["Ön", "Arka", "Gösterge", "Hasar"];

/** UC-10 Aracı İade Al (UC-11 hasar kaydı, UC-12 ek ücret). Ek ücret dökümü sunucudaki kuralla anlık hesaplanır. */
export default function Iade() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const kirId = Number(id);
  const { personelIstegi } = useOturum();
  const [b, setB] = useState<IadeBilgisi | null>(null);
  const [hata, setHata] = useState("");
  const [t, setT] = useState<Taslak>({ km: "", yakit: 8, hasarlar: [], fotolar: [], musteriOnay: false });
  const [onizleme, setOnizleme] = useState<EkUcret | null>(null);
  const [taslakVardi, setTaslakVardi] = useState(false);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [bitti, setBitti] = useState<{ sozlesmeNo: string; ekUcret: EkUcret } | null>(null);
  const yuklendi = useRef(false);
  const dokunuldu = useRef(false); // taslak yalnızca personel bir alanı değiştirdikten sonra kaydedilir

  const yukle = useCallback(async () => {
    try {
      const y = await personelIstegi<IadeBilgisi>(`/personel/iade/${kirId}`);
      setB(y);
      setOnizleme(y.onizleme);
      if (!yuklendi.current) {
        yuklendi.current = true;
        const eski = await taslakOku<Taslak>("iade", kirId);
        if (eski) { setT(eski); setTaslakVardi(true); } else setT((x) => ({ ...x, km: String(y.teslim?.km ?? ""), yakit: y.teslim?.yakit ?? 8 }));
      }
      setHata("");
    } catch (e) { setHata(hataMetni(e)); }
  }, [personelIstegi, kirId]);
  useFocusEffect(useCallback(() => { yukle(); }, [yukle]));

  useEffect(() => {
    if (!yuklendi.current || !dokunuldu.current || bitti) return;
    const z = setTimeout(() => taslakYaz("iade", kirId, { ...t, fotolar: t.fotolar.map((f) => ({ aciklama: f.aciklama, veri: "", uri: f.uri })) }), 400);
    return () => clearTimeout(z);
  }, [t, kirId, bitti]);

  // Km veya yakıt değiştikçe ek ücret dökümü sunucudan (ekUcretHesapla) alınır.
  useEffect(() => {
    if (!b?.teslim || !t.km || Number(t.km) < b.teslim.km) return;
    const z = setTimeout(() => {
      personelIstegi<{ onizleme: EkUcret }>(`/personel/iade/${kirId}/onizleme`, { yontem: "POST", govde: { km: Number(t.km), yakit: t.yakit } })
        .then((y) => setOnizleme(y.onizleme)).catch(() => {});
    }, 350);
    return () => clearTimeout(z);
  }, [t.km, t.yakit, b?.teslim, kirId, personelIstegi]);

  const guncelle = (k: Partial<Taslak>) => { dokunuldu.current = true; setT((x) => ({ ...x, ...k })); };

  async function tamamla() {
    setGonderiliyor(true); setHata("");
    try {
      const fotolar = await Promise.all(t.fotolar.map(fotoVerisi));
      const y = await personelIstegi<{ sozlesmeNo: string; ekUcret: EkUcret }>(`/personel/iade/${kirId}`, {
        yontem: "POST", govde: { km: Number(t.km), yakit: t.yakit, musteriOnay: t.musteriOnay, hasarlar: t.hasarlar, fotolar },
      });
      await taslakSil("iade", kirId);
      setBitti(y);
    } catch (e) {
      setHata(e instanceof ApiHatasi && e.durum === 0 ? "Bağlantı yok. Belge bu cihazda saklandı; bağlantı gelince yeniden gönderin." : hataMetni(e));
    } finally { setGonderiliyor(false); }
  }

  if (bitti) {
    return (
      <ScrollView style={ortak.ekran} contentContainerStyle={ortak.icerik}>
        <Stack.Screen options={{ title: "İade tamamlandı" }} />
        <Kutu tur="basari" testID="iade-tamam">İade alındı, {bitti.sozlesmeNo} sözleşmesi kapandı. {bitti.ekUcret.toplam > 0 ? `${tl(bitti.ekUcret.toplam)} ek ücret tahsil edildi.` : "Ek ücret yok."} İade belgesi ve hesap dökümü müşteriye gönderildi.</Kutu>
        <Dugme onPress={() => router.back()}>Bugün listesine dön</Dugme>
      </ScrollView>
    );
  }

  const kmGecerli = !!b?.teslim && Number(t.km) >= b.teslim.km;
  return (
    <ScrollView style={ortak.ekran} contentContainerStyle={ortak.icerik} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: "İade belgesi" }} />
      {!b && !hata && <Yukleniyor />}
      {b && b.kiralama.durum !== "ACIK" && <Kutu tur="uyari">Bu kiralama kapanmış.</Kutu>}
      {b && b.teslim && b.kiralama.durum === "ACIK" && (
        <>
          <View style={s.bas}>
            {b.arac ? <Plaka plaka={b.arac.plaka} buyuk /> : null}
            <Text style={ortak.altBaslik}>{b.arac?.markaModel}</Text>
            <Text style={ortak.soluk}>Sözleşme {b.kiralama.sozlesmeNo}, {b.rezervasyon.musteri}. Planlanan iade {yaz.uzun(b.rezervasyon.iade)}, {b.rezervasyon.iadeSube}.</Text>
          </View>
          {taslakVardi && <Kutu tur="bilgi">Bu belge için cihazda kayıtlı bir taslak bulundu ve geri yüklendi.</Kutu>}
          <Kart baslik="Kilometre ve yakıt">
            <Alan etiket="İade kilometresi" testID="km" keyboardType="number-pad" value={t.km} onChangeText={(x) => guncelle({ km: x.replace(/\D/g, "") })}
              ipucu={`Teslimde ${b.teslim.km.toLocaleString("tr-TR")} km, km hakkı ${b.kmHakki.toLocaleString("tr-TR")} km.`} hata={!!t.km && !kmGecerli} />
            <Text style={s.alanBaslik}>Yakıt / şarj seviyesi (teslimde {b.teslim.yakit}/8)</Text>
            <YakitSecici deger={t.yakit} degisti={(n) => guncelle({ yakit: n })} enAz={0} />
          </Kart>
          <Kart baslik="Fotoğraflar">
            <FotoYuvalari fotolar={t.fotolar} degisti={(f) => guncelle({ fotolar: f })} yuvalar={YUVALAR} />
          </Kart>
          <Kart baslik="Yeni hasar">
            <Text style={ortak.soluk}>Yalnızca bu kiralamada oluşan hasarı ekleyin; gri noktalar zaten kayıtlıdır.</Text>
            <Kroki mevcut={b.mevcutHasarlar} yeniler={t.hasarlar} degisti={(h) => guncelle({ hasarlar: h })} />
          </Kart>
          <Kart baslik="Hesap dökümü">
            {onizleme && (
              <>
                <Satir sol="Yapılan km" sag={`${onizleme.yapilanKm.toLocaleString("tr-TR")} km`} />
                {onizleme.kalemler.length === 0 && <Text style={ortak.soluk}>Ek ücret yok.</Text>}
                {onizleme.kalemler.map((k) => <View key={k.ad}><Satir sol={k.ad} sag={tl(k.tutar)} /><Text style={ortak.soluk}>{k.aciklama}</Text></View>)}
                <View style={s.cizgi} />
                <Satir kalin sol="Ek ücret toplamı" sag={tl(onizleme.toplam)} />
              </>
            )}
            {t.hasarlar.length > 0 && <Text style={ortak.soluk}>Yeni hasar kaydedilecek; bağımsız ekspertiz raporu çıkmadan müşteriye bedel yansıtılmaz.</Text>}
            <Onay testID="musteri-onay" secili={t.musteriOnay} degisti={(v) => guncelle({ musteriOnay: v })}>Müşteri iade belgesini ve hesap dökümünü gördü.</Onay>
          </Kart>
          {hata ? <Kutu tur="hata" testID="hata">{hata}</Kutu> : null}
          <Dugme testID="iade-al" pasif={!kmGecerli || !t.musteriOnay} bekliyor={gonderiliyor} onPress={tamamla}>{gonderiliyor ? "Kaydediliyor…" : "İadeyi tamamla"}</Dugme>
        </>
      )}
      {!b && hata ? <Kutu tur="hata">{hata}</Kutu> : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  bas: { backgroundColor: renk.beyaz, borderRadius: 10, borderWidth: 1, borderColor: renk.cizgi, borderTopWidth: 5, borderTopColor: renk.mavi, padding: 16, gap: 8 },
  alanBaslik: { fontFamily: yazi.kalin, fontSize: 13.5, color: renk.asfalt },
  cizgi: { height: 1, backgroundColor: renk.cizgi, marginVertical: 2 },
});
