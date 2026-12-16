"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { bildir } from "@/lib/bildirim";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { kimlikOzeti, kimlikSifrele, normalleKimlik, tcknGecerliMi } from "@/lib/kimlik";
import { iptalUcreti } from "@/lib/kurallar";
import { MUSTERI_CEREZI, MUSTERI_SURESI_SN, musteriImzala } from "@/lib/oturum";
import { aktifUye, guvenliYol, soyadUyar } from "@/lib/uyelik";

export type FormDurumu = { hata?: string; tamam?: string; alanlar?: Record<string, string> };

const SAHTE_OZET = bcrypt.hashSync("uye-yok", 10);

async function oturumAc(musteriId: number, ad: string) {
  (await cookies()).set(MUSTERI_CEREZI, await musteriImzala({ musteriId, ad }), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MUSTERI_SURESI_SN,
  });
}

const uyeBul = (eposta: string) =>
  db.musteri.findFirst({ where: { eposta: { equals: eposta, mode: "insensitive" }, parolaOzeti: { not: null } } });

export async function uyeGirisi(_o: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const eposta = String(fd.get("eposta") ?? "").trim().toLowerCase();
  const parola = String(fd.get("parola") ?? "");
  const m = await uyeBul(eposta);
  // Üye yoksa da karşılaştırma yapılır; yanıt süresinden e-postanın kayıtlı olup olmadığı anlaşılmasın.
  const dogru = await bcrypt.compare(parola, m?.parolaOzeti ?? SAHTE_OZET);
  if (!m || !dogru) return { hata: "E-posta adresi veya parola hatalı.", alanlar: { eposta } };
  await oturumAc(m.id, m.adUnvan);
  redirect(guvenliYol(String(fd.get("sonra") ?? "")));
}

const UyeSemasi = z.object({
  adSoyad: z.string().trim().min(5, "Adınızı ve soyadınızı yazın.").max(80),
  kimlik: z.string().trim().min(6, "T.C. kimlik numaranızı girin.").max(20),
  telefon: z.string().trim().regex(/^0?5\d{2}\s?\d{3}\s?\d{2}\s?\d{2}$/, "Cep telefonunu 05xx xxx xx xx biçiminde girin."),
  eposta: z.string().trim().toLowerCase().max(120, "E-posta adresi en fazla 120 karakter olabilir.").email("Geçerli bir e-posta adresi girin."),
  parola: z.string().min(8, "Parola en az 8 karakter olmalı.").max(72, "Parola en fazla 72 karakter olabilir."),
  parola2: z.string(),
  aydinlatma: z.literal("on", { message: "Üyelik için aydınlatma metnini okuduğunuzu onaylayın." }),
  kampanya: z.string().optional(),
});

export async function uyeOl(_o: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const ham = Object.fromEntries(fd.entries()) as Record<string, string>;
  const alanlar = { ...ham, parola: "", parola2: "" };
  const s = UyeSemasi.safeParse(ham);
  if (!s.success) return { hata: s.error.issues[0]?.message, alanlar };
  const v = s.data;
  if (v.parola !== v.parola2) return { hata: "Parolalar birbirini tutmuyor.", alanlar };
  if (!tcknGecerliMi(v.kimlik)) return { hata: "T.C. kimlik numarası geçerli görünmüyor.", alanlar };
  if (await uyeBul(v.eposta)) return { hata: "Bu e-posta adresiyle zaten üye olunmuş. Giriş yapabilirsiniz.", alanlar };

  const telefon = v.telefon.replace(/\s+/g, "").replace(/^5/, "05").replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
  const ozet = kimlikOzeti(v.kimlik);
  const parolaOzeti = await bcrypt.hash(v.parola, 10);
  const simdi = new Date();
  const mevcut = await db.musteri.findUnique({ where: { kimlikOzeti: ozet } });
  let musteriId: number;
  if (mevcut) {
    // Daha önce üye olmadan rezervasyon yapmış müşteri: aynı e-postayla üye olursa eski rezervasyonları hesabına gelir.
    if (mevcut.parolaOzeti) return { hata: "Bu kimlik numarasıyla açılmış bir üyelik zaten var. Giriş yapmayı deneyin.", alanlar };
    // Kayıt, ancak daha önce verilen e-posta (e-posta yoksa cep telefonu) bilinirse hesaba bağlanır;
    // yalnızca kimlik numarasını bilen biri başkasının rezervasyonlarını göremez.
    const rakam = (s: string | null) => (s ?? "").replace(/\D/g, "").slice(-10);
    if (mevcut.eposta) {
      if (mevcut.eposta.toLowerCase() !== v.eposta) {
        return { hata: "Bu kimlik numarasıyla daha önce başka bir e-posta adresi kullanılarak rezervasyon yapılmış. Lütfen o e-posta adresiyle üye olun.", alanlar };
      }
    } else if (rakam(mevcut.telefon) !== rakam(telefon)) {
      return { hata: "Bu kimlik numarasıyla daha önce şubemizden kiralama yapılmış. Üye olmak için o kiralamada verdiğiniz cep telefonunu girin ya da şubemizle görüşün.", alanlar };
    }
    await db.musteri.update({ where: { id: mevcut.id }, data: { parolaOzeti, uyelikZamani: simdi, eposta: v.eposta, telefon, kvkkOnayZamani: simdi, kampanyaOnayi: v.kampanya === "on" } });
    musteriId = mevcut.id;
  } else {
    const m = await db.musteri.create({ data: {
      tur: "BIREYSEL", adUnvan: v.adSoyad, kimlikVergiNo: kimlikSifrele(v.kimlik), kimlikOzeti: ozet,
      kimlikSon4: normalleKimlik(v.kimlik).slice(-4), telefon, eposta: v.eposta,
      kvkkOnayZamani: simdi, kampanyaOnayi: v.kampanya === "on", parolaOzeti, uyelikZamani: simdi,
    } });
    musteriId = m.id;
  }
  await bildir(db, { musteriId, eposta: v.eposta, konu: "Anahtar Araç Kiralama üyeliğiniz açıldı",
    icerik: `Merhaba ${v.adSoyad}, üyeliğiniz açıldı. Rezervasyonlarınızı "Hesabım" sayfasından görebilir, iptal edebilirsiniz.` });
  await oturumAc(musteriId, mevcut?.adUnvan ?? v.adSoyad);
  const sonra = guvenliYol(String(fd.get("sonra") ?? ""));
  redirect(sonra === "/hesap" ? "/hesap?yeni=1" : sonra);
}

export async function cikisYap() {
  (await cookies()).delete(MUSTERI_CEREZI);
  redirect("/");
}

const BilgiSemasi = z.object({
  telefon: UyeSemasi.shape.telefon,
  eposta: UyeSemasi.shape.eposta,
  adres: z.string().trim().max(200).optional(),
  kampanya: z.string().optional(),
});

export async function bilgileriGuncelle(_o: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const u = await aktifUye();
  if (!u) redirect("/hesap/giris?sonra=/hesap/bilgiler");
  const s = BilgiSemasi.safeParse(Object.fromEntries(fd.entries()));
  if (!s.success) return { hata: s.error.issues[0]?.message };
  const v = s.data;
  const baska = await uyeBul(v.eposta);
  if (baska && baska.id !== u.id) return { hata: "Bu e-posta adresi başka bir üyelikte kullanılıyor." };
  const telefon = v.telefon.replace(/\s+/g, "").replace(/^5/, "05").replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
  await db.musteri.update({ where: { id: u.id }, data: { telefon, eposta: v.eposta, adres: v.adres || null, kampanyaOnayi: v.kampanya === "on" } });
  return { tamam: "Bilgileriniz kaydedildi." };
}

export async function parolaDegistir(_o: FormDurumu, fd: FormData): Promise<FormDurumu> {
  const u = await aktifUye();
  if (!u) redirect("/hesap/giris?sonra=/hesap/bilgiler");
  const eski = String(fd.get("eskiParola") ?? ""), yeni = String(fd.get("yeniParola") ?? ""), yeni2 = String(fd.get("yeniParola2") ?? "");
  const m = await db.musteri.findUnique({ where: { id: u.id } });
  if (!m?.parolaOzeti || !(await bcrypt.compare(eski, m.parolaOzeti))) return { hata: "Mevcut parolanız hatalı." };
  if (yeni.length < 8) return { hata: "Yeni parola en az 8 karakter olmalı." };
  if (yeni !== yeni2) return { hata: "Yeni parolalar birbirini tutmuyor." };
  await db.musteri.update({ where: { id: u.id }, data: { parolaOzeti: await bcrypt.hash(yeni, 10) } });
  return { tamam: "Parolanız değiştirildi." };
}

/** UC-05: müşteri rezervasyonunu iptal eder. Erişim, üyelik oturumuyla ya da rezervasyon no + soyadla doğrulanır (İG-06). */
export async function rezervasyonIptal(fd: FormData) {
  const no = String(fd.get("no") ?? "").trim().toUpperCase();
  const soyad = String(fd.get("soyad") ?? "");
  const donus = guvenliYol(String(fd.get("donus") ?? ""), "/");
  const rz = await db.rezervasyon.findUnique({ where: { rezervasyonNo: no }, include: { musteri: true, surucu: true, sinif: true, odemeler: true } });
  const u = await aktifUye();
  const erisim = rz && ((u && rz.musteriId === u.id) || soyadUyar([rz.musteri.adUnvan, rz.surucu?.adSoyad], soyad));
  if (!rz || !erisim) redirect(donus);
  if (!["ONAYLANDI", "BEKLEMEDE"].includes(rz.durum) || rz.alisZamani.getTime() < Date.now()) redirect(donus);
  const gunluk = fiyatHesapla({ gunlukFiyat: Number(rz.sinif.gunlukFiyat), depozito: 0, gunlukKmLimiti: 150 }, rz.alisZamani, rz.iadeZamani).gunlukFiyat;
  const ucret = iptalUcreti(rz.alisZamani, gunluk);
  const kapora = rz.odemeler.filter((o) => o.tur === "KAPORA" && o.durum === "BASARILI").reduce((t, o) => t + Number(o.tutar), 0);
  const iade = Math.max(0, kapora - ucret);
  await db.$transaction(async (tx) => {
    // Çift tıklamada iade iki kez yazılmasın: yalnızca hâlâ iptal edilebilir durumdaki kayıt güncellenir.
    const g = await tx.rezervasyon.updateMany({ where: { id: rz.id, durum: { in: ["ONAYLANDI", "BEKLEMEDE"] } }, data: { durum: "IPTAL", iptalZamani: new Date(), iptalNedeni: ucret && kapora ? `Müşteri iptali (son 24 saat, ${tl(Math.min(ucret, kapora))} kesinti)` : "Müşteri iptali (ücretsiz)" } });
    if (g.count === 0) return;
    if (iade > 0) await tx.odeme.create({ data: { rezervasyonId: rz.id, tur: "KAPORA", tutar: iade, yontem: "KART", durum: "IADE", posReferans: "IADE-TEST" } });
    await bildir(tx, { musteriId: rz.musteriId, telefon: rz.musteri.telefon, eposta: rz.musteri.eposta, konu: `Rezervasyon iptal edildi: ${no}`,
      icerik: `${no} numaralı rezervasyonunuz iptal edildi.${iade > 0 ? ` ${tl(iade)} kartınıza 7 gün içinde iade edilecektir.` : ""}` });
  });
  redirect(`${donus}${donus.includes("?") ? "&" : "?"}iptal=1`);
}
