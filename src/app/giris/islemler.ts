"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { OTURUM_CEREZI, OTURUM_SURESI_SN, oturumImzala } from "@/lib/oturum";
import { gunlugeYaz } from "@/lib/yetki";

const SAHTE_OZET = bcrypt.hashSync("kullanici-yok", 10);

export async function girisYap(_o: { hata?: string }, fd: FormData): Promise<{ hata?: string }> {
  const eposta = String(fd.get("eposta") ?? "").trim().toLowerCase();
  const parola = String(fd.get("parola") ?? "");
  const sonra = String(fd.get("sonra") ?? "");
  const p = await db.personel.findUnique({ where: { eposta } });
  // Kullanıcı yoksa da karşılaştırma yapılır; böylece yanıt süresinden hesabın varlığı anlaşılmaz.
  const dogru = await bcrypt.compare(parola, p?.parolaOzeti ?? SAHTE_OZET);
  if (!p || !p.aktif || !dogru) return { hata: "E-posta veya parola hatalı." };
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
