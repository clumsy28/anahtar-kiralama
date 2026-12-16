import { z } from "zod";

/** "YYYY-MM-DD" biçiminde, takvimde gerçekten var olan ve bugünden ileri olmayan bir gün (doğum, ehliyet tarihi). */
export const gunAlani = (mesaj: string) =>
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, mesaj).refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && s >= "1900-01-01" && d.getTime() <= Date.now();
  }, "Geçerli bir tarih girin.");
