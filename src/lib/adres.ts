import { notFound } from "next/navigation";

/** Adresteki kayıt numarası: yalnızca pozitif tam sayı kabul edilir; değilse "Kayıt bulunamadı" sayfası açılır. */
export function kayitNo(id: string): number {
  if (!/^\d{1,9}$/.test(id)) notFound();
  return Number(id);
}
