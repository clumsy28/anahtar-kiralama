import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { etiketRenkleri, renk, yazi, type EtiketRengi } from "@/lib/tema";

/** Logo: mavi bilgi levhası üzerinde beyaz araç anahtarı; gövdedeki kesik çizgi yol şerididir (web sitesiyle aynı). */
export function Logo({ boyut = 30 }: { boyut?: number }) {
  return (
    <Svg viewBox="0 0 30 30" width={boyut} height={boyut}>
      <Rect width="30" height="30" rx="6" fill={renk.mavi} />
      <Circle cx="9" cy="15" r="6" fill="#fff" />
      <Circle cx="9" cy="15" r="2.2" fill={renk.mavi} />
      <Rect x="13.4" y="13.2" width="13.6" height="3.6" rx="0.6" fill="#fff" />
      <Rect x="20.4" y="16.2" width="2.8" height="4.2" rx="0.4" fill="#fff" />
      <Rect x="24.2" y="16.2" width="2.8" height="3" rx="0.4" fill="#fff" />
      <Path d="M15.4 15h10.4" stroke={renk.mavi} strokeWidth="0.9" strokeDasharray="1.6 1.3" />
    </Svg>
  );
}

/** Plaka çipi: soldaki mavi TR şeridi Türk plakalarındaki gibi. */
export function Plaka({ plaka, buyuk }: { plaka: string; buyuk?: boolean }) {
  return (
    <View style={s.plaka}>
      <View style={s.plakaTr}><Text style={s.plakaTrYazi}>TR</Text></View>
      <Text style={[s.plakaYazi, buyuk && { fontSize: 18 }]}>{plaka}</Text>
    </View>
  );
}

export function Etiket({ renk: r, children }: { renk: EtiketRengi; children: ReactNode }) {
  const e = etiketRenkleri[r];
  return <View style={[s.etiket, { backgroundColor: e.zemin }]}><Text style={[s.etiketYazi, { color: e.yazi }]}>{children}</Text></View>;
}

type DugmeTuru = "ana" | "ikincil" | "tehlike" | "sari";
export function Dugme({ children, onPress, tur = "ana", pasif, bekliyor, kucuk, testID, style }: {
  children: ReactNode; onPress?: () => void; tur?: DugmeTuru; pasif?: boolean; bekliyor?: boolean; kucuk?: boolean; testID?: string; style?: ViewStyle;
}) {
  const kapali = pasif || bekliyor;
  const zemin = kapali ? renk.pasif : tur === "ana" ? renk.mavi : tur === "sari" ? renk.sinyal : renk.beyaz;
  const yaziRengi = kapali ? "#6E7781" : tur === "ana" ? renk.beyaz : tur === "tehlike" ? renk.kirmizi : renk.asfalt;
  const kenar = tur === "ikincil" ? renk.cizgi : tur === "tehlike" ? "#E7B9B5" : zemin;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ disabled: !!kapali }} disabled={kapali} onPress={onPress}
      style={({ pressed }) => [s.dugme, kucuk && s.dugmeKucuk, { backgroundColor: pressed && tur === "ana" ? renk.maviKoyu : zemin, borderColor: kenar }, pressed && tur !== "ana" && { opacity: 0.75 }, style]}>
      {bekliyor && <ActivityIndicator color={yaziRengi} size="small" />}
      <Text style={[s.dugmeYazi, kucuk && { fontSize: 14 }, { color: yaziRengi }]}>{children}</Text>
    </Pressable>
  );
}

/**
 * iOS'ta sayı klavyesinde kapat tuşu yoktur. returnKeyType "done" verilince React Native sayı klavyesinin üstüne
 * yerel bir "Bitti" çubuğu ekler; metin klavyelerinde de dönüş tuşu "Bitti" olur ve klavyeyi kapatır.
 */
export const KLAVYE = { returnKeyType: "done", inputAccessoryViewButtonLabel: "Bitti", submitBehavior: "blurAndSubmit" } as const;

export function Alan({ etiket, ipucu, hata, ...p }: TextInputProps & { etiket: string; ipucu?: string; hata?: boolean }) {
  return (
    <View style={s.alan}>
      <Text style={s.alanEtiket}>{etiket}</Text>
      <TextInput placeholderTextColor="#8A939D" {...KLAVYE} {...p} style={[s.girdi, hata && { borderColor: renk.kirmizi }, p.style]} />
      {ipucu ? <Text style={s.ipucu}>{ipucu}</Text> : null}
    </View>
  );
}

export function Kart({ children, style, baslik, sag }: { children: ReactNode; style?: ViewStyle; baslik?: string; sag?: ReactNode }) {
  return (
    <View style={[s.kart, style]}>
      {baslik ? <View style={s.kartBas}><Text style={s.kartBaslik}>{baslik}</Text>{sag}</View> : null}
      {children}
    </View>
  );
}

export function Kutu({ tur, children, testID }: { tur: "hata" | "basari" | "uyari" | "bilgi"; children: ReactNode; testID?: string }) {
  const r = { hata: [renk.kirmiziAcik, renk.kirmizi], basari: [renk.yesilAcik, renk.yesil], uyari: [renk.sinyalAcik, renk.sinyalYazi], bilgi: [renk.maviAcik, renk.maviKoyu] }[tur];
  return <View testID={testID} accessibilityRole={tur === "hata" ? "alert" : undefined} style={[s.kutu, { backgroundColor: r[0], borderLeftColor: r[1] }]}><Text style={[s.kutuYazi, { color: r[1] }]}>{children}</Text></View>;
}

export function Yukleniyor({ metin = "Yükleniyor…" }: { metin?: string }) {
  return <View style={s.yukleniyor}><ActivityIndicator color={renk.mavi} /><Text style={s.ipucu}>{metin}</Text></View>;
}

export function Satir({ sol, sag, kalin }: { sol: string; sag: string; kalin?: boolean }) {
  return (
    <View style={s.satir}>
      <Text style={[s.satirSol, kalin && s.kalin]}>{sol}</Text>
      <Text style={[s.satirSag, kalin && s.kalin]}>{sag}</Text>
    </View>
  );
}

export function Onay({ secili, degisti, children, testID }: { secili: boolean; degisti: (v: boolean) => void; children: ReactNode; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="checkbox" accessibilityState={{ checked: secili }} onPress={() => degisti(!secili)} style={s.onay}>
      <View style={[s.onayKutu, secili && { backgroundColor: renk.mavi, borderColor: renk.mavi }]}>
        {secili && <Svg width={14} height={14} viewBox="0 0 14 14"><Path d="M2.5 7.5l3 3 6-7" stroke="#fff" strokeWidth={2.2} fill="none" /></Svg>}
      </View>
      <Text style={s.onayYazi}>{children}</Text>
    </Pressable>
  );
}

/** Seçenek çipi: şube, saat, hasar türü gibi kısa seçimler için (dokunma hedefi en az 44 pt). */
export function Cip({ secili, onPress, children, testID, koyu }: { secili: boolean; onPress: () => void; children: ReactNode; testID?: string; koyu?: boolean }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ selected: secili }} onPress={onPress}
      style={[s.cip, koyu && s.cipKoyu, secili && (koyu ? s.cipKoyuSecili : s.cipSecili)]}>
      <Text style={[s.cipYazi, koyu && { color: renk.beyaz }, secili && { color: koyu ? renk.mavi : renk.beyaz }]}>{children}</Text>
    </Pressable>
  );
}

export const ortak = StyleSheet.create({
  ekran: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: 16, gap: 14, paddingBottom: 40 },
  baslik: { fontFamily: yazi.siyah, fontSize: 24, color: renk.asfalt, lineHeight: 28 },
  altBaslik: { fontFamily: yazi.siyah, fontSize: 18, color: renk.asfalt },
  metin: { fontFamily: yazi.normal, fontSize: 15, color: renk.asfalt, lineHeight: 21 },
  soluk: { fontFamily: yazi.normal, fontSize: 13.5, color: renk.gri, lineHeight: 19 },
  kalin: { fontFamily: yazi.kalin },
  yatay: { flexDirection: "row", alignItems: "center", gap: 10 },
});

const s = StyleSheet.create({
  plaka: { flexDirection: "row", alignSelf: "flex-start", borderWidth: 1.5, borderColor: renk.asfalt, borderRadius: 3, backgroundColor: renk.beyaz, overflow: "hidden" },
  plakaTr: { backgroundColor: renk.mavi, paddingHorizontal: 4, justifyContent: "flex-end", paddingBottom: 2 },
  plakaTrYazi: { color: renk.beyaz, fontFamily: yazi.kalin, fontSize: 8.5 },
  plakaYazi: { fontFamily: yazi.siyah, fontSize: 14.5, letterSpacing: 0.9, color: renk.asfalt, paddingHorizontal: 7, paddingTop: 5, paddingBottom: 2 },
  etiket: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 9, paddingTop: 3, paddingBottom: 1 },
  etiketYazi: { fontFamily: yazi.kalin, fontSize: 12.5 },
  dugme: { minHeight: 50, borderRadius: 8, borderWidth: 1.5, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  dugmeKucuk: { minHeight: 44, paddingHorizontal: 12 },
  dugmeYazi: { fontFamily: yazi.kalin, fontSize: 16, paddingTop: 3 },
  alan: { gap: 5 },
  alanEtiket: { fontFamily: yazi.kalin, fontSize: 13.5, color: renk.asfalt },
  girdi: { minHeight: 48, borderWidth: 1.5, borderColor: renk.cizgi, borderRadius: 8, backgroundColor: renk.beyaz, paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8, fontFamily: yazi.normal, fontSize: 16, color: renk.asfalt },
  ipucu: { fontFamily: yazi.normal, fontSize: 13, color: renk.gri },
  kart: { backgroundColor: renk.beyaz, borderRadius: 10, borderWidth: 1, borderColor: renk.cizgi, padding: 16, gap: 12 },
  kartBas: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kartBaslik: { fontFamily: yazi.siyah, fontSize: 17, color: renk.asfalt },
  kutu: { borderLeftWidth: 4, borderRadius: 6, paddingHorizontal: 12, paddingTop: 11, paddingBottom: 9 },
  kutuYazi: { fontFamily: yazi.orta, fontSize: 14.5, lineHeight: 20 },
  yukleniyor: { padding: 40, alignItems: "center", gap: 10 },
  satir: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 4 },
  satirSol: { fontFamily: yazi.normal, fontSize: 14.5, color: renk.asfalt, flex: 1 },
  satirSag: { fontFamily: yazi.orta, fontSize: 14.5, color: renk.asfalt },
  kalin: { fontFamily: yazi.siyah, fontSize: 16 },
  onay: { flexDirection: "row", gap: 12, alignItems: "flex-start", minHeight: 44, paddingVertical: 4 },
  onayKutu: { width: 24, height: 24, borderRadius: 5, borderWidth: 2, borderColor: renk.gri, alignItems: "center", justifyContent: "center", marginTop: 1, backgroundColor: renk.beyaz },
  onayYazi: { flex: 1, fontFamily: yazi.normal, fontSize: 14.5, color: renk.asfalt, lineHeight: 20 },
  cip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1.5, borderColor: renk.cizgi, backgroundColor: renk.beyaz, alignItems: "center", justifyContent: "center" },
  cipSecili: { backgroundColor: renk.mavi, borderColor: renk.mavi },
  cipKoyu: { backgroundColor: "transparent", borderColor: "rgba(255,255,255,0.45)" },
  cipKoyuSecili: { backgroundColor: renk.beyaz, borderColor: renk.beyaz },
  cipYazi: { fontFamily: yazi.kalin, fontSize: 14.5, color: renk.asfalt, paddingTop: 2 },
});
