"use server";

import { redirect } from "next/navigation";
import { fotolariDogrula, hasarlariDogrula } from "@/lib/hizmet/belge";
import { HizmetHatasi } from "@/lib/hizmet/ortak";
import { teslimKoduGonder, teslimTamamla as teslimKaydet } from "@/lib/hizmet/teslim";
import { kullaniciGetir } from "@/lib/yetki";

export type TeslimDurumu = { hata?: string; kodGonderildi?: boolean };

export async function onayKoduGonder(rezervasyonId: number): Promise<TeslimDurumu> {
  await kullaniciGetir();
  try {
    await teslimKoduGonder(rezervasyonId);
  } catch (e) {
    if (e instanceof HizmetHatasi) return { hata: e.message };
    throw e;
  }
  return { kodGonderildi: true };
}

/** UC-07 Aracı Teslim Et (UC-08 teslim belgesi ve UC-09 KABİS bildirimi dahil). Kurallar: lib/hizmet/teslim.ts */
export async function teslimTamamla(rezervasyonId: number, _o: TeslimDurumu, fd: FormData): Promise<TeslimDurumu> {
  const k = await kullaniciGetir();
  let kiralamaId: number;
  try {
    ({ kiralamaId } = await teslimKaydet(rezervasyonId, {
      km: Number(fd.get("km")), yakit: Number(fd.get("yakit")), kabisNo: String(fd.get("kabisNo") ?? ""), kod: String(fd.get("kod") ?? ""),
      kimlikGoruldu: fd.get("kimlikGoruldu") === "on", provizyon: fd.get("provizyon") === "on",
      hasarlar: hasarlariDogrula(fd.get("hasarlar")), fotolar: fotolariDogrula(fd.get("fotolar")),
    }, k.id, "web"));
  } catch (e) {
    if (e instanceof HizmetHatasi) return { hata: e.message };
    throw e;
  }
  redirect(`/panel/kiralamalar/${kiralamaId}?islem=teslim`);
}
