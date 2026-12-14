import { Overpass_400Regular, Overpass_600SemiBold, Overpass_700Bold, Overpass_800ExtraBold, useFonts } from "@expo-google-fonts/overpass";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { OturumSaglayici } from "@/lib/oturum";

SplashScreen.preventAutoHideAsync();

export default function KokDuzen() {
  const [yuklendi, hata] = useFonts({ Overpass_400Regular, Overpass_600SemiBold, Overpass_700Bold, Overpass_800ExtraBold });
  useEffect(() => {
    if (yuklendi || hata) SplashScreen.hideAsync();
  }, [yuklendi, hata]);
  if (!yuklendi && !hata) return null;
  return (
    <SafeAreaProvider>
      <OturumSaglayici>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }} />
      </OturumSaglayici>
    </SafeAreaProvider>
  );
}
