-- AlterTable
ALTER TABLE "musteri" ADD COLUMN     "parola_ozeti" VARCHAR(100),
ADD COLUMN     "uyelik_zamani" TIMESTAMPTZ(6);

-- CreateIndex
CREATE INDEX "musteri_eposta_idx" ON "musteri"("eposta");
