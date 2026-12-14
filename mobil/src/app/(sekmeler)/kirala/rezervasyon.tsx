import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { Alan, Dugme, Kart, Kutu, Onay, ortak, Satir, Yukleniyor } from "@/bilesenler/temel";
import { hataMetni, istek, SUNUCU, type EkHizmet, type FiyatDokumu, type Rezervasyon } from "@/lib/api";
import { rezervasyonEkle } from "@/lib/depo";
import { renk, tl, yazi } from "@/lib/tema";
import { tarihCevir, tarihMaskesi, yaz } from "@/lib/zaman";

type Fiyat = { sinif: { id: number; ad: string; minYas: number; minEhliyetYili: number }; fiyat: FiyatDokumu };

/** UC-02 Rezervasyon Yap (mobil kanal). Doğrulama ve fiyat sunucuda, web sitesiyle aynı kurallarla yapılır. */
export default function RezervasyonFormu() {
  const p = useLocalSearchParams<Record<string, string>>();
  const [hizmetler, setHizmetler] = useState<EkHizmet[]>([]);
  const [secili, setSecili] = useState<number[]>([]);
  const [fiyat, setFiyat] = useState<Fiyat | null>(null);
  const [f, setF] = useState({ adSoyad: "", kimlik: "", dogum: "", ehliyet: "", ehliyetNo: "", telefon: "", eposta: "", adres: "" });
  const [aydinlatma, setAydinlatma] = useState(false);
  const [kampanya, setKampanya] = useState(false);
  const [hata, setHata] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const kaydirma = useRef<ScrollViewInstance>(null);
  const arama = { alisSube: p.alisSube, iadeSube: p.iadeSube, alisTarih: p.alisTarih, alisSaat: p.alisSaat, iadeTarih: p.iadeTarih, iadeSaat: p.iadeSaat };

  useEffect(() => {
    istek<{ hizmetler: EkHizmet[] }>("/hizmetler").then((y) => setHizmetler(y.hizmetler)).catch((e) => setHata(hataMetni(e)));
  }, []);
  useEffect(() => {
    const q = new URLSearchParams({ ...arama, sinif: p.sinif, hizmetler: secili.join(",") }).toString();
    istek<Fiyat>(`/fiyat?${q}`).then(setFiyat).catch((e) => setHata(hataMetni(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secili, p.sinif]);

  // Önceki değer üzerinden güncellenir; hızlı yazımda bir alanın değeri diğerinin üzerine yazılmaz.
  const alan = (k: keyof typeof f) => ({ value: f[k], onChangeText: (t: string) => setF((x) => ({ ...x, [k]: k === "dogum" || k === "ehliyet" ? tarihMaskesi(t) : t })) });

  async function gonder() {
    setHata("");
    const dogumTarihi = tarihCevir(f.dogum), ehliyetTarihi = tarihCevir(f.ehliyet);
    if (!dogumTarihi || !ehliyetTarihi) {
      setHata("Doğum ve ehliyet tarihlerini GG.AA.YYYY biçiminde girin.");
      kaydirma.current?.scrollToEnd();
      return;
    }
    setGonderiliyor(true);
    try {
      const y = await istek<{ no: string; jeton: string; rezervasyon: Rezervasyon }>("/rezervasyonlar", {
        yontem: "POST",
        govde: { ...arama, sinif: Number(p.sinif), adSoyad: f.adSoyad, kimlik: f.kimlik, dogumTarihi, ehliyetTarihi, ehliyetNo: f.ehliyetNo,
          telefon: f.telefon, eposta: f.eposta, adres: f.adres, aydinlatma, kampanya, hizmetler: secili },
      });
      await rezervasyonEkle(y.no, y.jeton);
      router.replace({ pathname: "/kirala/odeme", params: { no: y.no } });
    } catch (e) {
      setHata(hataMetni(e));
      kaydirma.current?.scrollToEnd();
    } finally {
      setGonderiliyor(false);
    }
  }

  const fd = fiyat?.fiyat;
  return (
    <KeyboardAvoidingView style={ortak.ekran} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: "Rezervasyonu tamamla" }} />
      <ScrollView ref={kaydirma} contentContainerStyle={ortak.icerik} keyboardShouldPersistTaps="handled">
        {!fiyat && !hata && <Yukleniyor />}
        {fiyat && (
          <Kart>
            <Text style={ortak.altBaslik}>{fiyat.sinif.ad}</Text>
            <Text style={ortak.soluk}>Alış {yaz.kisa(`${p.alisTarih}T${p.alisSaat}:00+03:00`)} {p.alisSaat}, iade {yaz.kisa(`${p.iadeTarih}T${p.iadeSaat}:00+03:00`)} {p.iadeSaat}. Sürücü en az {fiyat.sinif.minYas} yaşında ve {fiyat.sinif.minEhliyetYili} yıllık ehliyet sahibi olmalı.</Text>
          </Kart>
        )}
        <Kutu tur="uyari">Bu bir ders prototipidir. Gerçek kimlik, telefon ve adres bilgilerinizi girmeyin; denemek için 10000000146 gibi geçerli biçimde bir numara kullanabilirsiniz.</Kutu>

        <Kart baslik="Sürücü">
          <Alan etiket="Ad soyad" testID="adSoyad" autoComplete="name" {...alan("adSoyad")} />
          <Alan etiket="T.C. kimlik / pasaport no" testID="kimlik" keyboardType="number-pad" maxLength={20} {...alan("kimlik")} />
          <View style={s.ikili}>
            <View style={{ flex: 1 }}><Alan etiket="Doğum tarihi" testID="dogum" placeholder="GG.AA.YYYY" keyboardType="number-pad" maxLength={10} {...alan("dogum")} /></View>
            <View style={{ flex: 1 }}><Alan etiket="Ehliyet tarihi" testID="ehliyet" placeholder="GG.AA.YYYY" keyboardType="number-pad" maxLength={10} {...alan("ehliyet")} /></View>
          </View>
          <Alan etiket="Ehliyet no" testID="ehliyetNo" {...alan("ehliyetNo")} />
        </Kart>

        <Kart baslik="İletişim">
          <Alan etiket="Cep telefonu" testID="telefon" placeholder="05xx xxx xx xx" keyboardType="phone-pad" autoComplete="tel" {...alan("telefon")} />
          <Alan etiket="E-posta" testID="eposta" keyboardType="email-address" autoCapitalize="none" autoComplete="email" {...alan("eposta")} />
          <Alan etiket="Tebligat adresi" testID="adres" multiline ipucu="Trafik cezalarının doğru kişiye ulaşması için gereklidir." {...alan("adres")} style={{ minHeight: 70, textAlignVertical: "top" }} />
        </Kart>

        <Kart baslik="Ek hizmetler">
          {hizmetler.map((h) => (
            <Onay key={h.id} testID={`hizmet-${h.id}`} secili={secili.includes(h.id)} degisti={(v) => setSecili(v ? [...secili, h.id] : secili.filter((x) => x !== h.id))}>
              <Text style={ortak.kalin}>{h.ad}</Text>{"  "}<Text style={ortak.soluk}>{tl(h.fiyat)}{h.ucretTipi === "GUNLUK" ? " / gün" : ""}</Text>{"\n"}<Text style={ortak.soluk}>{h.aciklama}</Text>
            </Onay>
          ))}
        </Kart>

        {fd && (
          <Kart baslik="Fiyat">
            <Satir sol={`${fd.gun} gün × ${tl(fd.gunlukFiyat)}`} sag={tl(fd.kiraBrut)} />
            {fd.indirim > 0 && <Satir sol="Uzun kiralama indirimi" sag={`−${tl(fd.indirim)}`} />}
            {fd.hizmetler.map((h) => <Satir key={h.ad} sol={h.ad} sag={tl(h.tutar)} />)}
            <View style={s.cizgi} />
            <Satir kalin sol="Toplam" sag={tl(fd.toplam)} />
            <Text style={ortak.soluk}>Şimdi yalnızca 1 günlük kira ({tl(fd.kapora)}) kapora olarak alınır; kalanı teslimde ödenir. Teslimde kartınızdan {tl(fd.depozito)} depozito provizyonu alınır.</Text>
          </Kart>
        )}

        <Kart>
          <Onay testID="aydinlatma" secili={aydinlatma} degisti={setAydinlatma}>
            Ön bilgilendirme formunu ve kişisel verilerin işlenmesine ilişkin aydınlatma metnini okudum.
          </Onay>
          <Pressable onPress={() => Linking.openURL(`${SUNUCU}/aydinlatma`)}><Text style={s.baglanti}>Aydınlatma metnini aç</Text></Pressable>
          <Onay secili={kampanya} degisti={setKampanya}>Kampanya ve indirimlerden SMS ve e-postayla haberdar olmak istiyorum (isteğe bağlı).</Onay>
        </Kart>

        {hata ? <Kutu tur="hata" testID="hata">{hata}</Kutu> : null}
        <Dugme testID="devam" bekliyor={gonderiliyor} onPress={gonder}>{gonderiliyor ? "Kontrol ediliyor…" : "Devam et ve kaporayı öde"}</Dugme>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  ikili: { flexDirection: "row", gap: 10 },
  cizgi: { height: 1, backgroundColor: renk.cizgi, marginVertical: 2 },
  baglanti: { fontFamily: yazi.kalin, color: renk.mavi, fontSize: 14.5, paddingVertical: 6 },
});
