import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import type { Personel } from "./api";

/**
 * Cihazda saklanan veriler:
 * - Müşterinin bu cihazdan yaptığı ya da eklediği rezervasyonlar (numara + yalnızca o rezervasyona yetkili jeton).
 * - Personel oturumu (şifreli depoda, SecureStore).
 * - Teslim ve iade belgelerinin taslakları: bağlantı koparsa belge kaybolmaz, "Gönder" yeniden denenebilir.
 */
const REZ = "anahtar.rezervasyonlar";
const OTURUM = "anahtar.personel";
const TASLAK = (tur: "teslim" | "iade", id: number) => `anahtar.taslak.${tur}.${id}`;

export type KayitliRezervasyon = { no: string; jeton: string; eklenme: string };

export async function rezervasyonlariOku(): Promise<KayitliRezervasyon[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(REZ)) ?? "[]");
  } catch {
    return [];
  }
}

export async function rezervasyonEkle(no: string, jeton: string) {
  const liste = (await rezervasyonlariOku()).filter((r) => r.no !== no);
  liste.unshift({ no, jeton, eklenme: new Date().toISOString() });
  await AsyncStorage.setItem(REZ, JSON.stringify(liste.slice(0, 30)));
}

export async function rezervasyonSil(no: string) {
  await AsyncStorage.setItem(REZ, JSON.stringify((await rezervasyonlariOku()).filter((r) => r.no !== no)));
}

export type PersonelOturumu = { jeton: string; personel: Personel; bitis: number };

export async function oturumOku(): Promise<PersonelOturumu | null> {
  try {
    const o = JSON.parse((await SecureStore.getItemAsync(OTURUM)) ?? "null") as PersonelOturumu | null;
    return o && o.bitis > Date.now() ? o : null;
  } catch {
    return null;
  }
}

export async function oturumYaz(o: PersonelOturumu | null) {
  if (o) await SecureStore.setItemAsync(OTURUM, JSON.stringify(o));
  else await SecureStore.deleteItemAsync(OTURUM);
}

export async function taslakOku<T>(tur: "teslim" | "iade", id: number): Promise<T | null> {
  try {
    return JSON.parse((await AsyncStorage.getItem(TASLAK(tur, id))) ?? "null");
  } catch {
    return null;
  }
}

export async function taslakYaz(tur: "teslim" | "iade", id: number, veri: unknown) {
  await AsyncStorage.setItem(TASLAK(tur, id), JSON.stringify(veri));
}

export async function taslakSil(tur: "teslim" | "iade", id: number) {
  await AsyncStorage.removeItem(TASLAK(tur, id));
}
