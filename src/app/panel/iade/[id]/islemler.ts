"use server";

import { redirect } from "next/navigation";
import { fotolariDogrula, hasarlariDogrula } from "@/lib/hizmet/belge";
import { iadeTamamla as iadeKaydet } from "@/lib/hizmet/iade";
import { HizmetHatasi } from "@/lib/hizmet/ortak";
import { kullaniciGetir } from "@/lib/yetki";

export type IadeDurumu = { hata?: string };

/** UC-10 Aracı İade Al (UC-11 hasar kaydı ve UC-12 ek ücret hesabı dahil). Kurallar: lib/hizmet/iade.ts */
export async function iadeTamamla(kiralamaId: number, _o: IadeDurumu, fd: FormData): Promise<IadeDurumu> {
  const k = await kullaniciGetir();
  try {
    await iadeKaydet(kiralamaId, {
      km: Number(fd.get("km")), yakit: Number(fd.get("yakit")), musteriOnay: fd.get("musteriOnay") === "on",
      hasarlar: hasarlariDogrula(fd.get("hasarlar")), fotolar: fotolariDogrula(fd.get("fotolar")),
    }, k.id, "web");
  } catch (e) {
    if (e instanceof HizmetHatasi) return { hata: e.message };
    throw e;
  }
  redirect(`/panel/kiralamalar/${kiralamaId}?islem=iade`);
}
