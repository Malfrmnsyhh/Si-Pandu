-- CreateEnum
CREATE TYPE "StatusPeriode" AS ENUM ('AKTIF', 'DITUTUP');

-- AlterTable
ALTER TABLE "penarikan_saldos" ADD COLUMN     "periode_id" INTEGER;

-- AlterTable
ALTER TABLE "penjualan_pengepuls" ADD COLUMN     "periode_id" INTEGER;

-- AlterTable
ALTER TABLE "setorans" ADD COLUMN     "periode_id" INTEGER;

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "nama" SET DEFAULT 'Admin Bank Sampah';

-- CreateTable
CREATE TABLE "periodes" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "tanggal_mulai" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tanggal_selesai" TIMESTAMP(3),
    "status" "StatusPeriode" NOT NULL DEFAULT 'AKTIF',
    "catatan" TEXT,
    "total_kg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_unit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_nilai_setor" INTEGER NOT NULL DEFAULT 0,
    "total_penarikan" INTEGER NOT NULL DEFAULT 0,
    "total_penjualan" INTEGER NOT NULL DEFAULT 0,
    "total_saldo_carry_over" INTEGER NOT NULL DEFAULT 0,
    "ditutup_oleh_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "periodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ringkasan_periode_nasabahs" (
    "id" SERIAL NOT NULL,
    "periode_id" INTEGER NOT NULL,
    "nasabah_id" INTEGER NOT NULL,
    "total_sampah_kg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_sampah_unit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_nilai_setor" INTEGER NOT NULL DEFAULT 0,
    "total_penarikan" INTEGER NOT NULL DEFAULT 0,
    "saldo_akhir" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ringkasan_periode_nasabahs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "periodes_kode_key" ON "periodes"("kode");

-- CreateIndex
CREATE INDEX "periodes_status_idx" ON "periodes"("status");

-- CreateIndex
CREATE INDEX "ringkasan_periode_nasabahs_nasabah_id_idx" ON "ringkasan_periode_nasabahs"("nasabah_id");

-- CreateIndex
CREATE UNIQUE INDEX "ringkasan_periode_nasabahs_periode_id_nasabah_id_key" ON "ringkasan_periode_nasabahs"("periode_id", "nasabah_id");

-- CreateIndex
CREATE INDEX "penarikan_saldos_periode_id_idx" ON "penarikan_saldos"("periode_id");

-- CreateIndex
CREATE INDEX "penjualan_pengepuls_periode_id_idx" ON "penjualan_pengepuls"("periode_id");

-- CreateIndex
CREATE INDEX "setorans_periode_id_idx" ON "setorans"("periode_id");

-- AddForeignKey
ALTER TABLE "setorans" ADD CONSTRAINT "setorans_periode_id_fkey" FOREIGN KEY ("periode_id") REFERENCES "periodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penarikan_saldos" ADD CONSTRAINT "penarikan_saldos_periode_id_fkey" FOREIGN KEY ("periode_id") REFERENCES "periodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penjualan_pengepuls" ADD CONSTRAINT "penjualan_pengepuls_periode_id_fkey" FOREIGN KEY ("periode_id") REFERENCES "periodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "periodes" ADD CONSTRAINT "periodes_ditutup_oleh_id_fkey" FOREIGN KEY ("ditutup_oleh_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ringkasan_periode_nasabahs" ADD CONSTRAINT "ringkasan_periode_nasabahs_periode_id_fkey" FOREIGN KEY ("periode_id") REFERENCES "periodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ringkasan_periode_nasabahs" ADD CONSTRAINT "ringkasan_periode_nasabahs_nasabah_id_fkey" FOREIGN KEY ("nasabah_id") REFERENCES "nasabahs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
