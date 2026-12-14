"use server";

import { redirect } from "next/navigation";
import { HizmetHatasi } from "@/lib/hizmet/ortak";
import { cevrimiciRezervasyon } from "@/lib/hizmet/rezervasyon";

export type FormDurumu = { hata?: string; alanlar?: Record<string, string> };

/** UC-02 (web sitesi). Kurallar mobil uygulamayla ortak hizmet katmanındadır (lib/hizmet/rezervasyon.ts). */
export async function rezervasyonOlustur(_onceki: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const ham = Object.fromEntries(fd.entries()) as Record<string, string>;
  const hizmetIdleri = Object.keys(ham).filter((k) => k.startsWith("hizmet_") && ham[k] === "on").map((k) => Number(k.slice(7)));
  let no: string;
  try {
    ({ no } = await cevrimiciRezervasyon(ham, hizmetIdleri, "WEB"));
  } catch (e) {
    if (e instanceof HizmetHatasi) return { hata: e.message, alanlar: ham };
    throw e;
  }
  redirect(`/odeme/${no}`);
}
