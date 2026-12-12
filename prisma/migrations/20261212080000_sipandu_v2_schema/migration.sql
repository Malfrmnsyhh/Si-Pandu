-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'PETUGAS', 'NASABAH');

-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('AKTIVASI', 'RESET_PASSWORD', 'UBAH_EMAIL');

-- CreateEnum
CREATE TYPE "MetodeSetor" AS ENUM ('TABUNGAN', 'TUNAI');

-- CreateEnum
CREATE TYPE "StatusTransaksi" AS ENUM ('AKTIF', 'DIBATALKAN');

-- DropForeignKey
ALTER TABLE "transaksi_sampahs" DROP CONSTRAINT "transaksi_sampahs_kategori_id_fkey";

-- DropForeignKey
ALTER TABLE "transaksi_sampahs" DROP CONSTRAINT "transaksi_sampahs_nasabah_id_fkey";

-- DropForeignKey
ALTER TABLE "penarikan_saldos" DROP CONSTRAINT "penarikan_saldos_nasabah_id_fkey";

-- AlterTable users
ALTER TABLE "users" ADD COLUMN     "aktif" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "email_verified_at" TIMESTAMP(3),
ADD COLUMN     "nasabah_id" INTEGER,
ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'PETUGAS';

-- Ensure existing admin account gets ADMIN role
UPDATE "users" SET "role" = 'ADMIN' WHERE "username" = 'admin';

-- AlterTable nasabahs
ALTER TABLE "nasabahs" DROP COLUMN "totalSampah",
ADD COLUMN     "aktif" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "total_sampah_kg" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "total_sampah_unit" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable kategori_sampahs (preserve existing 57 rows by renaming harga -> harga_beli)
ALTER TABLE "kategori_sampahs" RENAME COLUMN "harga" TO "harga_beli";
ALTER TABLE "kategori_sampahs" ADD COLUMN     "harga_jual_est" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "stok_tersedia" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- AlterTable penarikan_saldos
ALTER TABLE "penarikan_saldos" ADD COLUMN     "alasan_batal" TEXT,
ADD COLUMN     "dibatalkan_oleh_id" INTEGER,
ADD COLUMN     "dibatalkan_pada" TIMESTAMP(3),
ADD COLUMN     "petugas_id" INTEGER NOT NULL,
ADD COLUMN     "status" "StatusTransaksi" NOT NULL DEFAULT 'AKTIF';

-- DropTable
DROP TABLE "transaksi_sampahs";

-- CreateTable
CREATE TABLE "email_otps" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "email" TEXT NOT NULL,
    "purpose" "OtpPurpose" NOT NULL,
    "code_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_otps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "setorans" (
    "id" SERIAL NOT NULL,
    "kode_nota" TEXT NOT NULL,
    "nasabah_id" INTEGER NOT NULL,
    "petugas_id" INTEGER NOT NULL,
    "metode" "MetodeSetor" NOT NULL DEFAULT 'TABUNGAN',
    "total_kg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_unit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_rupiah" INTEGER NOT NULL,
    "status" "StatusTransaksi" NOT NULL DEFAULT 'AKTIF',
    "alasan_batal" TEXT,
    "dibatalkan_oleh_id" INTEGER,
    "dibatalkan_pada" TIMESTAMP(3),
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "setorans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "setoran_items" (
    "id" SERIAL NOT NULL,
    "setoran_id" INTEGER NOT NULL,
    "kategori_id" INTEGER NOT NULL,
    "jumlah" DOUBLE PRECISION NOT NULL,
    "satuan" TEXT NOT NULL,
    "harga_satuan" INTEGER NOT NULL,
    "subtotal_rupiah" INTEGER NOT NULL,

    CONSTRAINT "setoran_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penjualan_pengepuls" (
    "id" SERIAL NOT NULL,
    "kode_penjualan" TEXT NOT NULL,
    "nama_pengepul" TEXT NOT NULL,
    "petugas_id" INTEGER NOT NULL,
    "total_kg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_unit" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_pendapatan" INTEGER NOT NULL,
    "catatan" TEXT,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "penjualan_pengepuls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penjualan_pengepul_items" (
    "id" SERIAL NOT NULL,
    "penjualan_id" INTEGER NOT NULL,
    "kategori_id" INTEGER NOT NULL,
    "jumlah" DOUBLE PRECISION NOT NULL,
    "satuan" TEXT NOT NULL,
    "harga_jual" INTEGER NOT NULL,
    "subtotal_rupiah" INTEGER NOT NULL,

    CONSTRAINT "penjualan_pengepul_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "email_otps_user_id_purpose_idx" ON "email_otps"("user_id", "purpose");

-- CreateIndex
CREATE INDEX "email_otps_email_purpose_idx" ON "email_otps"("email", "purpose");

-- CreateIndex
CREATE UNIQUE INDEX "setorans_kode_nota_key" ON "setorans"("kode_nota");

-- CreateIndex
CREATE INDEX "setorans_nasabah_id_idx" ON "setorans"("nasabah_id");

-- CreateIndex
CREATE INDEX "setorans_petugas_id_idx" ON "setorans"("petugas_id");

-- CreateIndex
CREATE INDEX "setorans_tanggal_idx" ON "setorans"("tanggal");

-- CreateIndex
CREATE INDEX "setorans_status_idx" ON "setorans"("status");

-- CreateIndex
CREATE INDEX "setoran_items_setoran_id_idx" ON "setoran_items"("setoran_id");

-- CreateIndex
CREATE INDEX "setoran_items_kategori_id_idx" ON "setoran_items"("kategori_id");

-- CreateIndex
CREATE UNIQUE INDEX "penjualan_pengepuls_kode_penjualan_key" ON "penjualan_pengepuls"("kode_penjualan");

-- CreateIndex
CREATE INDEX "penjualan_pengepuls_petugas_id_idx" ON "penjualan_pengepuls"("petugas_id");

-- CreateIndex
CREATE INDEX "penjualan_pengepuls_tanggal_idx" ON "penjualan_pengepuls"("tanggal");

-- CreateIndex
CREATE INDEX "penjualan_pengepul_items_penjualan_id_idx" ON "penjualan_pengepul_items"("penjualan_id");

-- CreateIndex
CREATE INDEX "penjualan_pengepul_items_kategori_id_idx" ON "penjualan_pengepul_items"("kategori_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_nasabah_id_key" ON "users"("nasabah_id");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "nasabahs_aktif_idx" ON "nasabahs"("aktif");

-- CreateIndex
CREATE INDEX "kategori_sampahs_kategori_idx" ON "kategori_sampahs"("kategori");

-- CreateIndex
CREATE INDEX "kategori_sampahs_aktif_idx" ON "kategori_sampahs"("aktif");

-- CreateIndex
CREATE INDEX "penarikan_saldos_petugas_id_idx" ON "penarikan_saldos"("petugas_id");

-- CreateIndex
CREATE INDEX "penarikan_saldos_tanggal_idx" ON "penarikan_saldos"("tanggal");

-- CreateIndex
CREATE INDEX "penarikan_saldos_status_idx" ON "penarikan_saldos"("status");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_nasabah_id_fkey" FOREIGN KEY ("nasabah_id") REFERENCES "nasabahs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_otps" ADD CONSTRAINT "email_otps_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setorans" ADD CONSTRAINT "setorans_nasabah_id_fkey" FOREIGN KEY ("nasabah_id") REFERENCES "nasabahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setorans" ADD CONSTRAINT "setorans_petugas_id_fkey" FOREIGN KEY ("petugas_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setorans" ADD CONSTRAINT "setorans_dibatalkan_oleh_id_fkey" FOREIGN KEY ("dibatalkan_oleh_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setoran_items" ADD CONSTRAINT "setoran_items_setoran_id_fkey" FOREIGN KEY ("setoran_id") REFERENCES "setorans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "setoran_items" ADD CONSTRAINT "setoran_items_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "kategori_sampahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penarikan_saldos" ADD CONSTRAINT "penarikan_saldos_nasabah_id_fkey" FOREIGN KEY ("nasabah_id") REFERENCES "nasabahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penarikan_saldos" ADD CONSTRAINT "penarikan_saldos_petugas_id_fkey" FOREIGN KEY ("petugas_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penarikan_saldos" ADD CONSTRAINT "penarikan_saldos_dibatalkan_oleh_id_fkey" FOREIGN KEY ("dibatalkan_oleh_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penjualan_pengepuls" ADD CONSTRAINT "penjualan_pengepuls_petugas_id_fkey" FOREIGN KEY ("petugas_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penjualan_pengepul_items" ADD CONSTRAINT "penjualan_pengepul_items_penjualan_id_fkey" FOREIGN KEY ("penjualan_id") REFERENCES "penjualan_pengepuls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penjualan_pengepul_items" ADD CONSTRAINT "penjualan_pengepul_items_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "kategori_sampahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
