"use server";

import { refresh } from "next/cache";
import { db } from "@/lib/db";
import { gunlugeYaz, kullaniciGetir, yetkiIste } from "@/lib/yetki";

/** Durum diyagramındaki (Şekil 11.8) geçişler: HAZIRLIKTA → MUSAIT, BAKIMDA → MUSAIT, MUSAIT → BAKIMDA. */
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
  const tarih = (s: FormDataEntryValue | null) => (s && String(s) ? new Date(`${s}T00:00:00Z`) : null);
  const islem = tarih(fd.get("islemTarihi"));
  if (!islem) return;
  await db.bakim.create({ data: {
    aracId, tur: String(fd.get("tur")) as never, islemTarihi: islem, km: Number(fd.get("km") || 0),
    tutar: fd.get("tutar") ? Number(fd.get("tutar")) : null, gecerlilikBitis: tarih(fd.get("gecerlilikBitis")),
    sonrakiKm: fd.get("sonrakiKm") ? Number(fd.get("sonrakiKm")) : null, aciklama: String(fd.get("aciklama") ?? "") || null,
  } });
  await gunlugeYaz(k.id, "BAKIM", `Araç #${aracId} için ${fd.get("tur")} kaydı`);
  refresh();
}

export async function hasarGuncelle(hasarId: number, fd: FormData) {
  const k = await yetkiIste("OPERASYON");
  const ekspertiz = String(fd.get("ekspertiz") ?? "").trim();
  const onarildi = fd.get("onarildi") === "on";
  await db.hasar.update({ where: { id: hasarId }, data: { ekspertizRaporNo: ekspertiz || null, ...(onarildi ? { durum: "ONARILDI" } : {}) } });
  await gunlugeYaz(k.id, "HASAR", `Hasar #${hasarId} güncellendi${onarildi ? " (onarıldı)" : ""}`);
  refresh();
}
