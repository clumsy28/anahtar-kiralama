import * as Clipboard from "expo-clipboard";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { FotoYuvalari, fotoVerisi, KabisKopyala, Kroki, YakitSecici, type BelgeFotosu } from "@/bilesenler/belge";
import { Alan, Dugme, Kart, Kutu, Onay, ortak, Plaka, Yukleniyor } from "@/bilesenler/temel";
import { ApiHatasi, hataMetni, type HasarNoktasi, type TeslimBilgisi } from "@/lib/api";
import { taslakOku, taslakSil, taslakYaz } from "@/lib/depo";
import { useOturum } from "@/lib/oturum";
import { renk, tl, yazi } from "@/lib/tema";
import { yaz } from "@/lib/zaman";

type Taslak = { km: string; yakit: number; hasarlar: HasarNoktasi[]; fotolar: BelgeFotosu[]; kabis: string; kimlik: boolean; provizyon: boolean };
const YUVALAR = ["Ön", "Arka", "Sol", "Sağ", "İç mekân", "Gösterge", "Hasar 1", "Hasar 2"];

/** UC-07 Aracı Teslim Et (UC-08 teslim belgesi, UC-09 KABİS). Vale araç başında, telefonla doldurur. */
export default function Teslim() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const rzId = Number(id);
  const { personelIstegi } = useOturum();
  const [b, setB] = useState<TeslimBilgisi | null>(null);
  const [hata, setHata] = useState("");
  const [t, setT] = useState<Taslak>({ km: "", yakit: 8, hasarlar: [], fotolar: [], kabis: "", kimlik: false, provizyon: false });
  const [taslakVardi, setTaslakVardi] = useState(false);
  const [kod, setKod] = useState("");
  const [kodGitti, setKodGitti] = useState(false);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [bitti, setBitti] = useState<{ sozlesmeNo: string } | null>(null);
  const yuklendi = useRef(false);
  const dokunuldu = useRef(false); // taslak yalnızca personel bir alanı değiştirdikten sonra kaydedilir

  const yukle = useCallback(async () => {
    try {
      const y = await personelIstegi<TeslimBilgisi>(`/personel/teslim/${rzId}`);
      setB(y);
      if (!yuklendi.current) {
        yuklendi.current = true;
        const eski = await taslakOku<Taslak>("teslim", rzId);
        if (eski) { setT(eski); setTaslakVardi(true); } else setT((x) => ({ ...x, km: String(y.arac?.km ?? "") }));
      } else if (y.arac) {
        setT((x) => (x.km ? x : { ...x, km: String(y.arac!.km) }));
      }
      setHata("");
    } catch (e) { setHata(hataMetni(e)); }
  }, [personelIstegi, rzId]);
  useFocusEffect(useCallback(() => { yukle(); }, [yukle]));

  // Her değişiklik cihaza yazılır; fotoğrafların yalnızca dosya yolu saklanır (bağlantı koparsa belge kaybolmaz).
  useEffect(() => {
    if (!yuklendi.current || !dokunuldu.current || bitti) return;
    const z = setTimeout(() => taslakYaz("teslim", rzId, { ...t, fotolar: t.fotolar.map((f) => ({ aciklama: f.aciklama, veri: "", uri: f.uri })) }), 400);
    return () => clearTimeout(z);
  }, [t, rzId, bitti]);

  const guncelle = (k: Partial<Taslak>) => { dokunuldu.current = true; setT((x) => ({ ...x, ...k })); };

  async function aracAta(aracId: number) {
    try {
      await personelIstegi(`/personel/teslim/${rzId}/arac`, { yontem: "POST", govde: { aracId } });
      await yukle();
    } catch (e) { setHata(hataMetni(e)); }
  }
  async function kodGonder() {
    try {
      await personelIstegi(`/personel/teslim/${rzId}/kod`, { yontem: "POST" });
      setKodGitti(true);
    } catch (e) { setHata(hataMetni(e)); }
  }
  async function tamamla() {
    setGonderiliyor(true); setHata("");
    try {
      const fotolar = await Promise.all(t.fotolar.map(fotoVerisi));
      const y = await personelIstegi<{ kiralamaId: number; sozlesmeNo: string }>(`/personel/teslim/${rzId}`, {
        yontem: "POST",
        govde: { km: Number(t.km), yakit: t.yakit, kabisNo: t.kabis, kod, kimlikGoruldu: t.kimlik, provizyon: t.provizyon, hasarlar: t.hasarlar, fotolar },
      });
      await taslakSil("teslim", rzId);
      setBitti(y);
    } catch (e) {
      setHata(e instanceof ApiHatasi && e.durum === 0 ? "Bağlantı yok. Belge bu cihazda saklandı; bağlantı gelince yeniden gönderin." : hataMetni(e));
    } finally { setGonderiliyor(false); }
  }

  if (bitti) {
    return (
      <ScrollView style={ortak.ekran} contentContainerStyle={ortak.icerik}>
        <Stack.Screen options={{ title: "Teslim tamamlandı" }} />
        <Kutu tur="basari" testID="teslim-tamam">Araç teslim edildi. Sözleşme {bitti.sozlesmeNo} oluşturuldu; sözleşme ve teslim belgesi müşteriye e-postayla gönderildi.</Kutu>
        <Dugme onPress={() => router.back()}>Bugün listesine dön</Dugme>
      </ScrollView>
    );
  }

  const hazir = t.kabis.trim().length >= 5 && kod.length === 6 && t.kimlik && t.provizyon && Number(t.km) >= (b?.arac?.km ?? 0);
  return (
    <ScrollView style={ortak.ekran} contentContainerStyle={ortak.icerik} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: "Teslim belgesi" }} />
      {!b && !hata && <Yukleniyor />}
      {b && (
        <>
          <View style={s.bas}>
            {b.arac ? <Plaka plaka={b.arac.plaka} buyuk /> : null}
            <Text style={ortak.altBaslik}>{b.arac ? `${b.arac.markaModel}, ${b.arac.modelYili}` : b.rezervasyon.sinif}</Text>
            <Text style={ortak.soluk}>{b.rezervasyon.no}, {b.rezervasyon.surucu}. Alış {yaz.uzun(b.rezervasyon.alis)}, iade {yaz.kisa(b.rezervasyon.iade)} {b.rezervasyon.iadeSube}.</Text>
          </View>
          {taslakVardi && <Kutu tur="bilgi">Bu belge için cihazda kayıtlı bir taslak bulundu ve geri yüklendi.</Kutu>}
          {b.rezervasyon.adresEksik && <Kutu tur="uyari">Müşterinin tebligat adresi eksik. Adres olmadan trafik cezaları kiracıya yönlendirilemez; teslimden önce adresi alın.</Kutu>}

          {!b.arac && (
            <Kart baslik="Araç ata">
              <Text style={ortak.soluk}>Bu rezervasyona henüz araç atanmadı. Bu tarihlerde boşta olan araçlar:</Text>
              {b.uygunAraclar.length === 0 && <Kutu tur="hata">Bu sınıfta boşta araç yok. Operasyon sorumlusuyla görüşün.</Kutu>}
              {b.uygunAraclar.slice(0, 6).map((a) => (
                <View key={a.id} style={s.arac}>
                  <View style={{ flex: 1, gap: 4 }}><Plaka plaka={a.plaka} /><Text style={ortak.soluk}>{a.markaModel}, {a.km.toLocaleString("tr-TR")} km, {a.sube}</Text></View>
                  <Dugme kucuk tur="ikincil" testID={`ata-${a.id}`} onPress={() => aracAta(a.id)}>Ata</Dugme>
                </View>
              ))}
            </Kart>
          )}
          {b.arac && !b.teslimeUygun && <Kutu tur="uyari">Bu rezervasyon teslime uygun değil (durum: {b.rezervasyon.durum}).</Kutu>}

          {b.arac && b.teslimeUygun && (
            <>
              <Kart baslik="Kilometre ve yakıt">
                <Alan etiket="Kilometre" testID="km" keyboardType="number-pad" value={t.km} onChangeText={(x) => guncelle({ km: x.replace(/\D/g, "") })}
                  ipucu={`Son kayıt ${b.arac.km.toLocaleString("tr-TR")} km.`} hata={!!t.km && Number(t.km) < b.arac.km} />
                <Text style={s.alanBaslik}>Yakıt / şarj seviyesi</Text>
                <YakitSecici deger={t.yakit} degisti={(n) => guncelle({ yakit: n })} />
              </Kart>
              <Kart baslik="Fotoğraflar" sag={<Text style={ortak.soluk}>{t.fotolar.length}/{YUVALAR.length}</Text>}>
                <FotoYuvalari fotolar={t.fotolar} degisti={(f) => guncelle({ fotolar: f })} yuvalar={YUVALAR} />
              </Kart>
              <Kart baslik="Hasar krokisi">
                <Text style={ortak.soluk}>Önceki kiralamalardan kalan açık hasarlar gri, bu teslimde eklenenler kırmızıdır.</Text>
                <Kroki mevcut={b.mevcutHasarlar} yeniler={t.hasarlar} degisti={(h) => guncelle({ hasarlar: h })} />
              </Kart>
              <Kart baslik="KABİS bildirimi">
                <Text style={ortak.soluk}>Bildirim yapılmadan teslim tamamlanamaz. Sürücü bilgilerini kopyalayıp KABİS ekranına yapıştırabilirsiniz.</Text>
                <KabisKopyala metin={b.kabisMetni} kopyala={() => Clipboard.setStringAsync(b.kabisMetni)} />
                <Alan etiket="KABİS bildirim numarası" testID="kabis" keyboardType="number-pad" value={t.kabis} onChangeText={(x) => guncelle({ kabis: x })} />
              </Kart>
              <Kart baslik="Teslim öncesi kontrol">
                <Onay testID="kimlik" secili={t.kimlik} degisti={(v) => guncelle({ kimlik: v })}>Kimlik ve ehliyet görüldü, bilgiler eşleşiyor (fotokopi alınmadı).</Onay>
                <Onay testID="provizyon" secili={t.provizyon} degisti={(v) => guncelle({ provizyon: v })}>Depozito provizyonu alındı: {tl(b.depozito)} (test POS). Teslimde tahsil edilecek kalan: {tl(b.kalan)}.</Onay>
                <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-end" }}>
                  <View style={{ flex: 1 }}><Alan etiket="Sözleşme onay kodu" testID="kod" placeholder="6 haneli kod" keyboardType="number-pad" maxLength={6} value={kod} onChangeText={(x) => setKod(x.replace(/\D/g, ""))} /></View>
                  <Dugme tur="ikincil" testID="kod-gonder" onPress={kodGonder} style={{ minHeight: 48 }}>{kodGitti ? "Yeniden gönder" : "Kod gönder"}</Dugme>
                </View>
                {kodGitti && <Text style={[ortak.soluk, { color: renk.yesil }]}>Kod müşterinin telefonuna gönderildi; müşteri kodu uygulamadaki Mesajlar bölümünde de görür.</Text>}
              </Kart>
              {hata ? <Kutu tur="hata" testID="hata">{hata}</Kutu> : null}
              {!hazir && <Text style={ortak.soluk}>Teslim için km, KABİS numarası, onay kodu ve iki kontrol gerekli.</Text>}
              <Dugme testID="teslim-et" pasif={!hazir} bekliyor={gonderiliyor} onPress={tamamla}>{gonderiliyor ? "Kaydediliyor…" : "Teslimi tamamla"}</Dugme>
            </>
          )}
        </>
      )}
      {!b && hata ? <Kutu tur="hata">{hata}</Kutu> : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  bas: { backgroundColor: renk.beyaz, borderRadius: 10, borderWidth: 1, borderColor: renk.cizgi, borderTopWidth: 5, borderTopColor: renk.mavi, padding: 16, gap: 8 },
  arac: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: renk.cizgi, paddingTop: 10 },
  alanBaslik: { fontFamily: yazi.kalin, fontSize: 13.5, color: renk.asfalt },
});
