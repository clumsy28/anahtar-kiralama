import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useState } from "react";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import type { Foto, HasarNoktasi } from "@/lib/api";
import { HASAR_TURLERI, renk, yazi } from "@/lib/tema";
import { Cip, Dugme, KLAVYE } from "./temel";

/** Krokideki konumdan bölge adı tahmini (web panelindeki teslim belgesiyle aynı kural). */
export function bolgeTahmini(x: number, y: number): string {
  const yan = x < 40 ? "sol" : x > 60 ? "sağ" : "";
  const Yan = yan === "sol" ? "Sol" : "Sağ";
  if (y < 16) return `Ön tampon${yan ? " " + yan : ""}`;
  if (y < 32) return yan ? `${Yan} ön çamurluk` : "Kaput";
  if (y < 52) return yan ? `${Yan} ön kapı` : "Tavan";
  if (y < 72) return yan ? `${Yan} arka kapı` : "Tavan";
  if (y < 86) return yan ? `${Yan} arka çamurluk` : "Bagaj kapağı";
  return `Arka tampon${yan ? " " + yan : ""}`;
}

/** Aracın üstten görünüşü: gri noktalar önceki açık hasarlar, kırmızılar bu belgede eklenenler. */
export function Kroki({ mevcut, yeniler, degisti }: { mevcut: HasarNoktasi[]; yeniler: HasarNoktasi[]; degisti: (h: HasarNoktasi[]) => void }) {
  const [olcu, setOlcu] = useState({ w: 0, h: 0 });
  const tur = (k: string) => HASAR_TURLERI.find((t) => t[0] === k)?.[1].toLocaleLowerCase("tr-TR") ?? k;
  return (
    <View style={{ gap: 12 }}>
      <View style={s.krokiCerceve}>
        <Pressable testID="kroki" accessibilityLabel="Hasar eklemek için araç krokisine dokunun" style={s.kroki}
          onLayout={(e) => setOlcu({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
          onPress={(e) => {
            if (!olcu.w) return;
            const x = Math.max(0, Math.min(100, Math.round((e.nativeEvent.locationX / olcu.w) * 100)));
            const y = Math.max(0, Math.min(100, Math.round((e.nativeEvent.locationY / olcu.h) * 100)));
            degisti([...yeniler, { bolge: bolgeTahmini(x, y), tur: "CIZIK", x, y }]);
          }}>
          <Svg viewBox="0 0 300 470" width="100%" height="100%">
            <Rect x="58" y="20" width="184" height="430" rx="70" fill="#F4F7FA" stroke={renk.asfalt} strokeWidth="3" />
            <Path d="M78 140 Q150 108 222 140 L214 200 Q150 186 86 200 Z" fill="#DCE5EF" stroke={renk.asfalt} strokeWidth="2.5" />
            <Path d="M86 330 Q150 344 214 330 L222 380 Q150 404 78 380 Z" fill="#DCE5EF" stroke={renk.asfalt} strokeWidth="2.5" />
            <Rect x="88" y="206" width="124" height="118" rx="10" fill="#fff" stroke={renk.asfalt} strokeWidth="2" />
            <Line x1="58" y1="265" x2="88" y2="265" stroke={renk.asfalt} strokeWidth="2" />
            <Line x1="212" y1="265" x2="242" y2="265" stroke={renk.asfalt} strokeWidth="2" />
            <Rect x="40" y="95" width="18" height="52" rx="6" fill={renk.asfalt} /><Rect x="242" y="95" width="18" height="52" rx="6" fill={renk.asfalt} />
            <Rect x="40" y="320" width="18" height="52" rx="6" fill={renk.asfalt} /><Rect x="242" y="320" width="18" height="52" rx="6" fill={renk.asfalt} />
            <SvgText x="150" y="14" textAnchor="middle" fontSize="13" fill={renk.gri}>ön</SvgText>
            <SvgText x="150" y="466" textAnchor="middle" fontSize="13" fill={renk.gri}>arka</SvgText>
          </Svg>
          {mevcut.map((h, i) => <Nokta key={`m${i}`} h={h} no={i + 1} />)}
          {yeniler.map((h, i) => <Nokta key={`y${i}`} h={h} no={mevcut.length + i + 1} yeni />)}
        </Pressable>
      </View>
      {mevcut.length === 0 && yeniler.length === 0 && <Text style={s.soluk}>Kayıtlı açık hasar yok. Hasar eklemek için krokide ilgili yere dokunun.</Text>}
      {mevcut.map((h, i) => (
        <View key={`m${i}`} style={s.hasar}><Text style={s.hasarNo}>{i + 1}</Text><View style={{ flex: 1 }}><Text style={s.hasarAd}>{h.bolge}, {tur(h.tur)}</Text><Text style={s.soluk}>Önceden kayıtlı açık hasar</Text></View></View>
      ))}
      {yeniler.map((h, i) => (
        <View key={`y${i}`} style={[s.hasar, s.hasarYeni]}>
          <Text style={[s.hasarNo, { backgroundColor: renk.kirmizi }]}>{mevcut.length + i + 1}</Text>
          <View style={{ flex: 1, gap: 8 }}>
            <TextInput value={h.bolge} accessibilityLabel="Hasar bölgesi" {...KLAVYE} style={s.hasarGirdi}
              onChangeText={(t) => degisti(yeniler.map((x, j) => (j === i ? { ...x, bolge: t } : x)))} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {HASAR_TURLERI.map(([k, ad]) => (
                <Cip key={k} secili={h.tur === k} onPress={() => degisti(yeniler.map((x, j) => (j === i ? { ...x, tur: k } : x)))}>{ad}</Cip>
              ))}
            </ScrollView>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Hasarı kaldır" onPress={() => degisti(yeniler.filter((_, j) => j !== i))} style={s.sil}>
            <Text style={s.silYazi}>Sil</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

function Nokta({ h, no, yeni }: { h: HasarNoktasi; no: number; yeni?: boolean }) {
  return (
    <View pointerEvents="none" style={[s.nokta, { left: `${h.x}%`, top: `${h.y}%` }, yeni && { backgroundColor: renk.kirmizi }]}>
      <Text style={s.noktaYazi}>{no}</Text>
    </View>
  );
}

/** Yakıt / şarj seviyesi: 8 parçalı gösterge (sekizde bir). */
export function YakitSecici({ deger, degisti, enAz = 1 }: { deger: number; degisti: (n: number) => void; enAz?: 0 | 1 }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={s.yakit} accessibilityRole="adjustable" accessibilityLabel={`Yakıt seviyesi ${deger}/8`}>
        {Array.from({ length: 8 }, (_, i) => (
          <Pressable key={i} testID={`yakit-${i + 1}`} accessibilityLabel={`${i + 1}/8`} onPress={() => degisti(enAz === 0 && deger === i + 1 && i === 0 ? 0 : i + 1)}
            style={[s.yakitParca, i < deger && s.yakitDolu, i === 0 && { borderTopLeftRadius: 6, borderBottomLeftRadius: 6 }, i === 7 && { borderTopRightRadius: 6, borderBottomRightRadius: 6 }]} />
        ))}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={s.soluk}>Boş</Text><Text style={[s.soluk, { fontFamily: yazi.kalin, color: renk.asfalt }]}>{deger}/8</Text><Text style={s.soluk}>Dolu</Text></View>
    </View>
  );
}

/** Fotoğraf 900 piksele küçültülüp JPEG olarak saklanır (web panelindeki teslim belgesiyle aynı boyut ve kalite). */
async function hazirla(uri: string): Promise<{ veri: string; uri: string }> {
  const ref = await ImageManipulator.manipulate(uri, { maxWidth: 900, maxHeight: 900 }).renderAsync();
  const sonuc = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.62, base64: true });
  return { veri: `data:image/jpeg;base64,${sonuc.base64}`, uri: sonuc.uri };
}

/** Taslaktan geri yüklenen fotoğrafın base64 verisi yoksa dosyadan yeniden üretilir. */
export async function fotoVerisi(f: Foto & { uri?: string }): Promise<Foto> {
  if (f.veri) return { aciklama: f.aciklama, veri: f.veri };
  if (!f.uri) throw new Error("Fotoğraf bulunamadı");
  return { aciklama: f.aciklama, veri: (await hazirla(f.uri)).veri };
}

export type BelgeFotosu = Foto & { uri?: string };

export function FotoYuvalari({ fotolar, degisti, yuvalar }: { fotolar: BelgeFotosu[]; degisti: (f: BelgeFotosu[]) => void; yuvalar: string[] }) {
  const [isleniyor, setIsleniyor] = useState<string | null>(null);
  async function ekle(aciklama: string, kaynak: "kamera" | "galeri") {
    try {
      const izin = kaynak === "kamera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!izin.granted) {
        Alert.alert("İzin gerekli", kaynak === "kamera" ? "Fotoğraf çekmek için kamera izni verin." : "Fotoğraf seçmek için galeri izni verin.");
        return;
      }
      const secim = kaynak === "kamera"
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
      if (secim.canceled || !secim.assets[0]) return;
      setIsleniyor(aciklama);
      const h = await hazirla(secim.assets[0].uri);
      degisti([...fotolar.filter((f) => f.aciklama !== aciklama), { aciklama, ...h }]);
    } catch {
      Alert.alert("Fotoğraf eklenemedi", "Fotoğraf okunamadı. Yeniden deneyin.");
    } finally {
      setIsleniyor(null);
    }
  }
  function sor(aciklama: string) {
    Alert.alert(`${aciklama} fotoğrafı`, undefined, [
      { text: "Fotoğraf çek", onPress: () => ekle(aciklama, "kamera") },
      { text: "Galeriden seç", onPress: () => ekle(aciklama, "galeri") },
      ...(fotolar.some((f) => f.aciklama === aciklama) ? [{ text: "Kaldır", style: "destructive" as const, onPress: () => degisti(fotolar.filter((f) => f.aciklama !== aciklama)) }] : []),
      { text: "Vazgeç", style: "cancel" as const },
    ]);
  }
  return (
    <View style={s.fotolar}>
      {yuvalar.map((y) => {
        const f = fotolar.find((x) => x.aciklama === y);
        const kaynak = f?.uri ?? (f?.veri || undefined);
        return (
          <Pressable key={y} testID={`foto-${y}`} accessibilityRole="button" accessibilityLabel={`${y} fotoğrafı ${f ? "eklendi" : "ekle"}`} onPress={() => sor(y)} style={[s.foto, f && { borderStyle: "solid", borderColor: renk.yesil }]}>
            {kaynak ? <Image source={{ uri: kaynak }} alt={`${y} fotoğrafı`} style={StyleSheet.absoluteFill} /> : null}
            <View style={[s.fotoEtiket, f && { backgroundColor: "rgba(31,122,77,0.92)" }]}>
              <Text style={[s.fotoYazi, f && { color: renk.beyaz }]} numberOfLines={1}>{isleniyor === y ? "İşleniyor…" : f ? `✓ ${y}` : `+ ${y}`}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Araç sınıfı silueti (web sitesindeki sonuç listesiyle aynı çizim). */
export function AracSilueti({ tip, soluk, genislik = 110 }: { tip: string; soluk?: boolean; genislik?: number }) {
  const cizgi = soluk ? renk.gri : renk.asfalt;
  const dolgu = soluk ? "#EEF0F2" : "#DCE5EF";
  const suv = /SUV|Ticari/.test(tip);
  const govde = suv
    ? "M12 46V34c0-5 3-8 8-9l14-11c4-3 9-5 15-5h40c6 0 10 2 14 5l14 12c8 1 15 4 17 9v11H12z"
    : "M12 44c0-6 3-9 9-11l17-12c5-3 10-5 17-5h30c7 0 12 2 17 6l14 11c9 1 18 4 20 9v6H12z";
  return (
    <Svg viewBox="0 0 150 62" width={genislik} height={(genislik * 62) / 150}>
      <Path d={govde} fill={dolgu} stroke={cizgi} strokeWidth="2" />
      <Circle cx="41" cy="48" r={suv ? 9 : 8} fill="#fff" stroke={cizgi} strokeWidth="2.5" />
      <Circle cx="112" cy="48" r={suv ? 9 : 8} fill="#fff" stroke={cizgi} strokeWidth="2.5" />
    </Svg>
  );
}

export function KabisKopyala({ metin, kopyala }: { metin: string; kopyala: () => void }) {
  const [tamam, setTamam] = useState(false);
  return <Dugme kucuk tur="ikincil" pasif={!metin} onPress={() => { kopyala(); setTamam(true); }}>{tamam ? "Kopyalandı" : "Sürücü bilgilerini kopyala"}</Dugme>;
}

const s = StyleSheet.create({
  krokiCerceve: { alignItems: "center", backgroundColor: renk.zemin, borderRadius: 10, paddingVertical: 10 },
  kroki: { width: 210, aspectRatio: 300 / 470 },
  nokta: { position: "absolute", width: 26, height: 26, marginLeft: -13, marginTop: -13, borderRadius: 13, backgroundColor: renk.gri, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#fff" },
  noktaYazi: { color: "#fff", fontFamily: yazi.siyah, fontSize: 12, paddingTop: 2 },
  hasar: { flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 8, borderTopWidth: 1, borderTopColor: renk.cizgi },
  hasarYeni: { backgroundColor: "#FFF8F7", marginHorizontal: -16, paddingHorizontal: 16 },
  hasarNo: { width: 24, height: 24, borderRadius: 12, backgroundColor: renk.gri, color: "#fff", textAlign: "center", fontFamily: yazi.siyah, fontSize: 12, paddingTop: 5, overflow: "hidden" },
  hasarAd: { fontFamily: yazi.orta, fontSize: 14.5, color: renk.asfalt },
  hasarGirdi: { minHeight: 44, borderWidth: 1.5, borderColor: renk.cizgi, borderRadius: 8, paddingHorizontal: 10, paddingTop: 10, paddingBottom: 6, fontFamily: yazi.normal, fontSize: 15, backgroundColor: "#fff", color: renk.asfalt },
  sil: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  silYazi: { fontFamily: yazi.kalin, color: renk.kirmizi, fontSize: 14 },
  soluk: { fontFamily: yazi.normal, fontSize: 13, color: renk.gri },
  yakit: { flexDirection: "row", gap: 3 },
  yakitParca: { flex: 1, height: 44, backgroundColor: "#E4E8EC" },
  yakitDolu: { backgroundColor: renk.mavi },
  fotolar: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  foto: { width: "31.5%", aspectRatio: 1, borderRadius: 8, borderWidth: 1.5, borderStyle: "dashed", borderColor: renk.cizgi, backgroundColor: renk.zemin, overflow: "hidden", justifyContent: "flex-end" },
  fotoEtiket: { paddingHorizontal: 6, paddingTop: 5, paddingBottom: 3, backgroundColor: "rgba(255,255,255,0.88)" },
  fotoYazi: { fontFamily: yazi.kalin, fontSize: 12.5, color: renk.asfalt },
});
