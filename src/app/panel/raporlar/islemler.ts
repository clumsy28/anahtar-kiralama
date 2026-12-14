"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { ornekVeriOlustur } from "@/lib/ornekVeri";
import { yetkiIste } from "@/lib/yetki";

/** Sunum öncesi: bütün örnek veriler bugünün tarihine göre yeniden oluşturulur (yalnızca yönetici). */
export async function ornekVerileriYenile(fd: FormData) {
  await yetkiIste("YONETICI");
  if (String(fd.get("onay") ?? "").trim().toUpperCase() !== "YENİLE" && String(fd.get("onay") ?? "").trim().toUpperCase() !== "YENILE") {
    redirect("/panel/raporlar?yenile=onay");
  }
  await ornekVeriOlustur(db);
  redirect("/giris?yenilendi=1");
}
