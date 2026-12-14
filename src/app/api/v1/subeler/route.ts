import { connection } from "next/server";
import { islem, yanit } from "@/lib/api";
import { db } from "@/lib/db";

/** GET /api/v1/subeler: alış ve iade noktaları. */
export async function GET() {
  return islem(async () => {
    await connection();
    const subeler = await db.sube.findMany({ orderBy: { siralama: "asc" } });
    return yanit({ subeler: subeler.map((s) => ({ id: s.id, ad: s.ad, tur: s.tur, adres: s.adres, telefon: s.telefon, saatler: s.saatler })) });
  });
}
