"use server";

import { redirect } from "next/navigation";
import { kaporaOde } from "@/lib/hizmet/musteri";

/** Test ödemesi: gerçek bir sanal POS çağrılmaz; sonuç kullanıcının seçimine göre belirlenir (Şekil 11.5). */
export async function odemeyiSonuclandir(no: string, basarili: boolean) {
  const sonuc = await kaporaOde(no, basarili);
  if (sonuc === "basarisiz") redirect(`/rezervasyon/${no}?odeme=basarisiz`);
  if (sonuc === "tamam") redirect(`/rezervasyon/${no}?odeme=tamam`);
  redirect(`/rezervasyon/${no}`);
}
