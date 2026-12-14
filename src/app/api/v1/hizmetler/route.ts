import { connection } from "next/server";
import { islem, yanit } from "@/lib/api";
import { db } from "@/lib/db";

/** GET /api/v1/hizmetler: rezervasyona eklenebilecek ek hizmetler (bebek koltuğu, ek sürücü vb.). */
export async function GET() {
  return islem(async () => {
    await connection();
    const hizmetler = await db.ekHizmet.findMany({ orderBy: { id: "asc" } });
    return yanit({ hizmetler: hizmetler.map((h) => ({ id: h.id, ad: h.ad, aciklama: h.aciklama, fiyat: Number(h.fiyat), ucretTipi: h.ucretTipi })) });
  });
}
