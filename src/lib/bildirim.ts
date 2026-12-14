import type { Prisma, PrismaClient } from "@/generated/prisma/client";

type Istemci = PrismaClient | Prisma.TransactionClient;

/**
 * Prototipte SMS ve e-posta gerçekten gönderilmez; gönderilecek ileti "bildirim" tablosuna yazılır ve
 * panelde "Giden iletiler" sayfasında gösterilir. Gerçek sistemde bu fonksiyon SMS sağlayıcısının API'sini çağırır.
 */
export async function bildir(
  c: Istemci,
  p: { musteriId?: number | null; telefon?: string | null; eposta?: string | null; konu: string; icerik: string },
) {
  const kayitlar = [];
  if (p.telefon) kayitlar.push({ musteriId: p.musteriId ?? null, kanal: "SMS" as const, alici: p.telefon, konu: p.konu, icerik: p.icerik });
  if (p.eposta) kayitlar.push({ musteriId: p.musteriId ?? null, kanal: "EPOSTA" as const, alici: p.eposta, konu: p.konu, icerik: p.icerik });
  if (kayitlar.length) await c.bildirim.createMany({ data: kayitlar });
}
