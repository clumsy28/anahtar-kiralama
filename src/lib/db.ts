import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const kuresel = globalThis as unknown as { prisma?: PrismaClient };

function olustur() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

// Geliştirme sırasında sıcak yeniden yüklemede bağlantı havuzunun çoğalmaması için tek örnek.
export const db = kuresel.prisma ?? olustur();
if (process.env.NODE_ENV !== "production") kuresel.prisma = db;
