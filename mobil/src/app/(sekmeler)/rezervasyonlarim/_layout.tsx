import { Stack } from "expo-router";
import { renk, yazi } from "@/lib/tema";

// Başka bir sekmeden doğrudan ayrıntı ekranına gelindiğinde listenin altta kalması (geri ok ve sekme dokunuşu) için.
export const unstable_settings = { initialRouteName: "index" };

export default function Duzen() {
  return (
    <Stack screenOptions={{
      headerTitleStyle: { fontFamily: yazi.siyah, fontSize: 17, color: renk.asfalt },
      headerTintColor: renk.mavi,
      headerBackButtonDisplayMode: "minimal",
      headerStyle: { backgroundColor: renk.beyaz },
      headerShadowVisible: false,
      contentStyle: { backgroundColor: renk.zemin },
    }} />
  );
}
