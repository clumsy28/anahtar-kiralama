import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { HizmetHatasi } from "./hizmet/ortak";
import { musteriJetonuDogrula } from "./oturum";
import { kullaniciJetondan, type Kullanici } from "./yetki";

/**
 * Mobil uygulama için REST API yardımcıları. Yanıtlar JSON'dur; hata yanıtlarının biçimi her uç noktada
 * aynıdır: { hata: "kullanıcıya gösterilecek mesaj" }. Ayrıntılı belge: docs/API.md
 */
export const API_SURUMU = 1;

export function yanit(veri: unknown, durum = 200) {
  return Response.json(veri, { status: durum, headers: { "Cache-Control": "no-store" } });
}

export function hataYaniti(hata: string, durum = 400) {
  return yanit({ hata }, durum);
}

/** Uç noktanın gövdesini çalıştırır; iş kuralı hatalarını uygun durum koduyla, beklenmeyenleri 500 ile döndürür. */
export async function islem(govde: () => Promise<Response>): Promise<Response> {
  try {
    return await govde();
  } catch (e) {
    if (e instanceof HizmetHatasi) return hataYaniti(e.message, e.durum);
    if (e instanceof SyntaxError) return hataYaniti("İstek gövdesi geçerli bir JSON değil.", 400);
    if (e instanceof Prisma.PrismaClientKnownRequestError && (e.code === "P2002" || e.code === "P2004")) {
      return hataYaniti("Kayıt başka bir işlemle çakıştı; lütfen yeniden deneyin.", 409);
    }
    console.error("[api]", e);
    return hataYaniti("Sunucuda beklenmeyen bir hata oluştu.", 500);
  }
}

export async function jsonOku(req: Request): Promise<Record<string, unknown>> {
  const metin = await req.text();
  if (!metin) return {};
  const v = JSON.parse(metin);
  if (typeof v !== "object" || v === null || Array.isArray(v)) throw new HizmetHatasi("İstek gövdesi bir nesne olmalı.", 400);
  return v as Record<string, unknown>;
}

function bearer(req: Request): string | undefined {
  return req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
}

/** Personel uç noktaları: Authorization: Bearer <oturum jetonu>. Personel her istekte veritabanından doğrulanır. */
export async function apiPersonel(req: Request): Promise<Kullanici> {
  const k = await kullaniciJetondan(bearer(req));
  if (!k) throw new HizmetHatasi("Oturumunuzun süresi doldu. Lütfen yeniden giriş yapın.", 401);
  return k;
}

/** Müşteri uç noktaları: jeton yalnızca adı geçen rezervasyon için geçerlidir. */
export async function apiMusteri(req: Request, no: string): Promise<string> {
  const jetonNo = await musteriJetonuDogrula(bearer(req));
  if (!jetonNo || jetonNo !== no.trim().toUpperCase()) throw new HizmetHatasi("Bu rezervasyonu görüntüleme yetkiniz yok.", 401);
  return jetonNo;
}

/** Arama uç noktaları için sorgu dizgesini aramaCoz'un beklediği nesneye çevirir. */
export function sorgu(req: Request): Record<string, string> {
  return Object.fromEntries(new URL(req.url).searchParams.entries());
}

export function sayiListesi(v: unknown): number[] {
  const dizi = Array.isArray(v) ? v : String(v ?? "").split(",");
  return dizi.map(Number).filter((n) => Number.isInteger(n) && n > 0);
}
