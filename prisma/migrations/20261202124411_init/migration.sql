-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "nama" TEXT NOT NULL DEFAULT 'Admin PKK',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nasabahs" (
    "id" SERIAL NOT NULL,
    "kode_nasabah" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "nik" TEXT,
    "no_hp" TEXT,
    "rt" TEXT,
    "rw" TEXT,
    "saldo" INTEGER NOT NULL DEFAULT 0,
    "totalSampah" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nasabahs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kategori_sampahs" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "harga" INTEGER NOT NULL,
    "satuan" TEXT NOT NULL DEFAULT 'kg',
    "deskripsi" TEXT,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kategori_sampahs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaksi_sampahs" (
    "id" SERIAL NOT NULL,
    "kode_transaksi" TEXT NOT NULL,
    "nasabah_id" INTEGER NOT NULL,
    "kategori_id" INTEGER NOT NULL,
    "berat" DOUBLE PRECISION NOT NULL,
    "harga_satuan" INTEGER NOT NULL,
    "total_rupiah" INTEGER NOT NULL,
    "metode" TEXT NOT NULL DEFAULT 'tabungan',
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transaksi_sampahs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "penarikan_saldos" (
    "id" SERIAL NOT NULL,
    "kode_penarikan" TEXT NOT NULL,
    "nasabah_id" INTEGER NOT NULL,
    "nominal" INTEGER NOT NULL,
    "catatan" TEXT,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "penarikan_saldos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "nasabahs_kode_nasabah_key" ON "nasabahs"("kode_nasabah");

-- CreateIndex
CREATE UNIQUE INDEX "kategori_sampahs_kode_key" ON "kategori_sampahs"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "transaksi_sampahs_kode_transaksi_key" ON "transaksi_sampahs"("kode_transaksi");

-- CreateIndex
CREATE INDEX "transaksi_sampahs_nasabah_id_idx" ON "transaksi_sampahs"("nasabah_id");

-- CreateIndex
CREATE INDEX "transaksi_sampahs_kategori_id_idx" ON "transaksi_sampahs"("kategori_id");

-- CreateIndex
CREATE INDEX "transaksi_sampahs_tanggal_idx" ON "transaksi_sampahs"("tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "penarikan_saldos_kode_penarikan_key" ON "penarikan_saldos"("kode_penarikan");

-- CreateIndex
CREATE INDEX "penarikan_saldos_nasabah_id_idx" ON "penarikan_saldos"("nasabah_id");

-- AddForeignKey
ALTER TABLE "transaksi_sampahs" ADD CONSTRAINT "transaksi_sampahs_kategori_id_fkey" FOREIGN KEY ("kategori_id") REFERENCES "kategori_sampahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaksi_sampahs" ADD CONSTRAINT "transaksi_sampahs_nasabah_id_fkey" FOREIGN KEY ("nasabah_id") REFERENCES "nasabahs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "penarikan_saldos" ADD CONSTRAINT "penarikan_saldos_nasabah_id_fkey" FOREIGN KEY ("nasabah_id") REFERENCES "nasabahs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
