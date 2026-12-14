"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { personelDogrula } from "@/lib/hizmet/giris";
import { OTURUM_CEREZI, OTURUM_SURESI_SN, oturumImzala } from "@/lib/oturum";
import { gunlugeYaz } from "@/lib/yetki";

export async function girisYap(_o: { hata?: string }, fd: FormData): Promise<{ hata?: string }> {
  const sonra = String(fd.get("sonra") ?? "");
  const p = await personelDogrula(String(fd.get("eposta") ?? ""), String(fd.get("parola") ?? ""));
  if (!p) return { hata: "E-posta veya parola hatalı." };
  const jeton = await oturumImzala({ personelId: p.id, rol: p.rol, ad: p.adSoyad });
  (await cookies()).set(OTURUM_CEREZI, jeton, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: OTURUM_SURESI_SN,
  });
  await gunlugeYaz(p.id, "GIRIS", `${p.adSoyad} giriş yaptı`);
  redirect(sonra.startsWith("/panel") ? sonra : "/panel");
}

export async function cikisYap() {
  (await cookies()).delete(OTURUM_CEREZI);
  redirect("/giris");
}
