import { Tabs } from "expo-router";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { renk, yazi } from "@/lib/tema";

function Ikon({ ad, aktif }: { ad: "kirala" | "rezervasyon" | "personel"; aktif: boolean }) {
  const r = aktif ? renk.mavi : renk.gri;
  if (ad === "kirala") {
    return (
      <Svg width={26} height={26} viewBox="0 0 26 26" fill="none">
        <Path d="M4 16v-3.5l2.4-5.2A2 2 0 0 1 8.2 6h9.6a2 2 0 0 1 1.8 1.3l2.4 5.2V16" stroke={r} strokeWidth={2} />
        <Rect x="3" y="12.5" width="20" height="6.5" rx="2" stroke={r} strokeWidth={2} fill={aktif ? renk.maviAcik : "none"} />
        <Circle cx="7.5" cy="20.5" r="1.8" fill={r} /><Circle cx="18.5" cy="20.5" r="1.8" fill={r} />
      </Svg>
    );
  }
  if (ad === "rezervasyon") {
    return (
      <Svg width={26} height={26} viewBox="0 0 26 26" fill="none">
        <Path d="M4 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a3 3 0 0 0 0 6v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a3 3 0 0 0 0-6V7z" stroke={r} strokeWidth={2} fill={aktif ? renk.maviAcik : "none"} />
        <Path d="M15 6v14" stroke={r} strokeWidth={1.6} strokeDasharray="2 2" />
      </Svg>
    );
  }
  return (
    <Svg width={26} height={26} viewBox="0 0 26 26" fill="none">
      <Rect x="4" y="5" width="18" height="16" rx="2.5" stroke={r} strokeWidth={2} fill={aktif ? renk.maviAcik : "none"} />
      <Circle cx="10" cy="11.5" r="2.4" stroke={r} strokeWidth={1.8} />
      <Path d="M6.8 17.5c.6-1.8 1.8-2.7 3.2-2.7s2.6.9 3.2 2.7M15.5 10.5h4M15.5 14h3" stroke={r} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

export default function SekmeDuzeni() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: renk.mavi,
      tabBarInactiveTintColor: renk.gri,
      tabBarLabelStyle: { fontFamily: yazi.kalin, fontSize: 12 },
      tabBarStyle: { borderTopColor: renk.cizgi, backgroundColor: renk.beyaz },
    }}>
      <Tabs.Screen name="kirala" options={{ title: "Araç kirala", tabBarButtonTestID: "sekme-kirala", tabBarIcon: ({ focused }) => <Ikon ad="kirala" aktif={focused} /> }} />
      <Tabs.Screen name="rezervasyonlarim" options={{ title: "Rezervasyonlarım", tabBarButtonTestID: "sekme-rezervasyonlar", tabBarIcon: ({ focused }) => <Ikon ad="rezervasyon" aktif={focused} /> }} />
      <Tabs.Screen name="personel" options={{ title: "Personel", tabBarButtonTestID: "sekme-personel", tabBarIcon: ({ focused }) => <Ikon ad="personel" aktif={focused} /> }} />
    </Tabs>
  );
}
