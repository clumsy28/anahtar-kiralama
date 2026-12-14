/**
 * Hizmet katmanı: web sitesindeki sunucu işlemleri ile mobil uygulamanın çağırdığı REST API aynı fonksiyonları
 * kullanır. Böylece fiyat, müsaitlik, KABİS ve onay kodu gibi kurallar tek yerde durur.
 */

/** Kullanıcıya gösterilecek iş kuralı hatası. Web işlemleri mesajı forma, API ise JSON yanıta çevirir. */
export class HizmetHatasi extends Error {
  constructor(mesaj: string, public durum = 422) {
    super(mesaj);
    this.name = "HizmetHatasi";
  }
}

export type IslemKaynagi = "web" | "mobil";

/** Prisma'nın Decimal alanlarını fiyat hesabının beklediği sayılara çevirir. */
export function sinifFiyatGirdisi(s: { gunlukFiyat: unknown; depozito: unknown; gunlukKmLimiti: number }) {
  return { gunlukFiyat: Number(s.gunlukFiyat), depozito: Number(s.depozito), gunlukKmLimiti: s.gunlukKmLimiti };
}

/** "5321234567", "0532 123 45 67" gibi girişleri "0532 123 45 67" biçimine getirir. */
export function telefonBicimle(t: string): string {
  return t.replace(/\s+/g, "").replace(/^5/, "05").replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, "$1 $2 $3 $4");
}

export function kaynakNotu(kaynak: IslemKaynagi): string {
  return kaynak === "mobil" ? " (mobil uygulama)" : "";
}
