"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { BAKIM_TURU } from "@/lib/etiketler";
import { gunlugeYaz, kullaniciGetir, yetkiIste } from "@/lib/yetki";

/** Durum diyagramındaki (Şekil 11.7) geçişler: HAZIRLIKTA → MUSAIT, BAKIMDA → MUSAIT, MUSAIT → BAKIMDA. */
export async function aracDurumu(aracId: number, yeni: "MUSAIT" | "BAKIMDA") {
  const k = await kullaniciGetir();
  const a = await db.arac.findUnique({ where: { id: aracId } });
  if (!a) return;
  const izinli = (a.durum === "HAZIRLIKTA" && yeni === "MUSAIT") || (a.durum === "BAKIMDA" && yeni === "MUSAIT") || (a.durum === "MUSAIT" && yeni === "BAKIMDA");
  if (!izinli) return;
  await db.arac.update({ where: { id: a.id }, data: { durum: yeni } });
  await gunlugeYaz(k.id, "ARAC_DURUM", `${a.plaka}: ${a.durum} → ${yeni}`);
  refresh();
}

/** UC-17 Bakım / muayene / sigorta kaydı gir. */
export async function bakimEkle(aracId: number, fd: FormData) {
  const k = await yetkiIste("OPERASYON");
  const tarih = (s: FormDataEntryValue | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(String(s)) ? new Date(`${s}T00:00:00Z`) : null);
  const islem = tarih(fd.get("islemTarihi"));
  const tur = String(fd.get("tur"));
  if (!islem || Number.isNaN(islem.getTime()) || !(tur in BAKIM_TURU)) return;
  const bitis = tarih(fd.get("gecerlilikBitis"));
  // Boş ya da akla yatkın aralığın dışındaki sayılar kaydedilmez
  const sayi = (v: FormDataEntryValue | null, ust: number) => {
    const n = Number(v);
    return v !== null && String(v) !== "" && Number.isFinite(n) && n >= 0 && n <= ust ? n : null;
  };
  await db.bakim.create({ data: {
    aracId, tur: tur as never, islemTarihi: islem, km: Math.round(sayi(fd.get("km"), 2_000_000) ?? 0),
    tutar: sayi(fd.get("tutar"), 10_000_000), gecerlilikBitis: bitis && !Number.isNaN(bitis.getTime()) ? bitis : null,
    sonrakiKm: sayi(fd.get("sonrakiKm"), 2_000_000) === null ? null : Math.round(Number(fd.get("sonrakiKm"))),
    aciklama: String(fd.get("aciklama") ?? "").trim().slice(0, 500) || null,
  } });
  await gunlugeYaz(k.id, "BAKIM", `Araç #${aracId} için ${fd.get("tur")} kaydı`);
  refresh();
}

export async function hasarGuncelle(hasarId: number, fd: FormData) {
  const k = await yetkiIste("OPERASYON");
  const ekspertiz = String(fd.get("ekspertiz") ?? "").trim().slice(0, 30);
  const onarildi = fd.get("onarildi") === "on";
  await db.hasar.update({ where: { id: hasarId }, data: { ekspertizRaporNo: ekspertiz || null, ...(onarildi ? { durum: "ONARILDI" } : {}) } });
  await gunlugeYaz(k.id, "HASAR", `Hasar #${hasarId} güncellendi${onarildi ? " (onarıldı)" : ""}`);
  refresh();
}
