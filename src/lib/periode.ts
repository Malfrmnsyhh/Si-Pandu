// src/lib/periode.ts
// Manajemen Periode & Tutup Buku (Metode A — Saldo Lanjut / Carry-over)
// Menjamin: saat tutup periode, hitungan kiloan/setoran periode baru mulai dari 0,
// sedangkan saldo tabungan warga yang belum dicairkan dan stok fisik gudang TIDAK pernah di-reset.

import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getWibDateKey } from '@/lib/utils';

type DbClient = Prisma.TransactionClient | typeof prisma;

export function suggestNextPeriode(currentKode: string, existingCodes: string[] = []): {
  kode: string;
  nama: string;
} {
  const wibYear = Number.parseInt(getWibDateKey(new Date()).slice(0, 4), 10);
  const match = currentKode.match(/^(\d{4})/);
  const baseYear = match ? Math.max(Number.parseInt(match[1], 10) + 1, wibYear) : wibYear + 1;

  let candidate = String(baseYear);
  if (existingCodes.includes(candidate)) {
    let suffix = 2;
    while (existingCodes.includes(`${wibYear}-${suffix}`)) {
      suffix += 1;
    }
    candidate = `${wibYear}-${suffix}`;
  }

  return {
    kode: candidate,
    nama: `Periode ${candidate}`,
  };
}

/**
 * Ambil periode AKTIF saat ini; jika belum ada (misal pasca migrasi pertama),
 * otomatis buat periode awal berdasarkan tahun WIB saat ini dan hubungkan transaksi lama.
 */
export async function ensureActivePeriode(db: DbClient = prisma) {
  const existing = await db.periode.findFirst({
    where: { status: 'AKTIF' },
    orderBy: { id: 'desc' },
  });
  if (existing) return existing;

  const year = getWibDateKey(new Date()).slice(0, 4);
  const allPeriodes = await db.periode.findMany({ select: { kode: true } });
  const existingCodes = allPeriodes.map((p) => p.kode);

  let kode = year;
  if (existingCodes.includes(kode)) {
    let suffix = 2;
    while (existingCodes.includes(`${year}-${suffix}`)) {
      suffix += 1;
    }
    kode = `${year}-${suffix}`;
  }

  const created = await db.periode.create({
    data: {
      kode,
      nama: `Periode ${kode}`,
      status: 'AKTIF',
      tanggalMulai: new Date(),
    },
  });

  // Backfill transaksi yang belum memiliki periodeId ke periode awal ini
  await Promise.all([
    db.setoran.updateMany({ where: { periodeId: null }, data: { periodeId: created.id } }),
    db.penarikan.updateMany({ where: { periodeId: null }, data: { periodeId: created.id } }),
    db.penjualanPengepul.updateMany({ where: { periodeId: null }, data: { periodeId: created.id } }),
  ]);

  return created;
}

export interface TutupPeriodeInput {
  ditutupOlehId: number;
  kodePeriodeBaru: string;
  namaPeriodeBaru: string;
  catatan?: string;
}

/**
 * Tutup Buku Periode Aktif dengan Metode A (Saldo Lanjut / Carry-over):
 * 1. Simpan snapshot rekap keseluruhan & per warga ke arsip (RingkasanPeriodeNasabah).
 * 2. Kunci periode lama menjadi DITUTUP (transaksi lama tetap utuh sebagai history).
 * 3. Reset HANYA totalSampahKg & totalSampahUnit di Nasabah menjadi 0 untuk periode baru.
 * 4. Nasabah.saldo & KategoriSampah.stokTersedia TIDAK PERNAH diubah / di-reset.
 * 5. Buka periode baru berstatus AKTIF.
 */
export async function tutupPeriodeMetodeA(input: TutupPeriodeInput) {
  const kodeBaru = input.kodePeriodeBaru.trim();
  const namaBaru = input.namaPeriodeBaru.trim();
  const catatan = input.catatan?.trim() || null;

  return prisma.$transaction(
    async (tx) => {
      const [active, duplicate] = await Promise.all([
        ensureActivePeriode(tx),
        tx.periode.findUnique({ where: { kode: kodeBaru }, select: { id: true } }),
      ]);

      if (duplicate) {
        throw new Error(`DUPLICATE_KODE:${kodeBaru}`);
      }

      // Pastikan tidak ada transaksi yatim sebelum snapshot
      await Promise.all([
        tx.setoran.updateMany({ where: { periodeId: null }, data: { periodeId: active.id } }),
        tx.penarikan.updateMany({ where: { periodeId: null }, data: { periodeId: active.id } }),
        tx.penjualanPengepul.updateMany({ where: { periodeId: null }, data: { periodeId: active.id } }),
      ]);

      const [setorByNasabah, tarikByNasabah, penjualanAgg, allNasabah] = await Promise.all([
        tx.setoran.groupBy({
          by: ['nasabahId'],
          where: { periodeId: active.id, status: 'AKTIF' },
          _sum: { totalKg: true, totalUnit: true, totalRupiah: true },
        }),
        tx.penarikan.groupBy({
          by: ['nasabahId'],
          where: { periodeId: active.id, status: 'AKTIF' },
          _sum: { nominal: true },
        }),
        tx.penjualanPengepul.aggregate({
          where: { periodeId: active.id },
          _sum: { totalPendapatan: true },
        }),
        tx.nasabah.findMany({
          select: {
            id: true,
            aktif: true,
            saldo: true,
            totalSampahKg: true,
            totalSampahUnit: true,
          },
        }),
      ]);

      const setorMap = new Map(
        setorByNasabah.map((s) => [
          s.nasabahId,
          {
            totalKg: s._sum.totalKg ?? 0,
            totalUnit: s._sum.totalUnit ?? 0,
            totalRupiah: s._sum.totalRupiah ?? 0,
          },
        ])
      );
      const tarikMap = new Map(tarikByNasabah.map((t) => [t.nasabahId, t._sum.nominal ?? 0]));

      let totalKg = 0;
      let totalUnit = 0;
      let totalNilaiSetor = 0;
      let totalPenarikan = 0;
      let totalSaldoCarryOver = 0;

      const snapshotRows = allNasabah.map((n) => {
        const setor = setorMap.get(n.id);
        const tarik = tarikMap.get(n.id) ?? 0;

        // Gunakan akumulasi periode berjalan (atau fallback dari transaksi jika lebih besar)
        const kgWarga = Number((n.totalSampahKg || setor?.totalKg || 0).toFixed(3));
        const unitWarga = Number((n.totalSampahUnit || setor?.totalUnit || 0).toFixed(3));
        const nilaiSetorWarga = setor?.totalRupiah ?? 0;

        totalKg += kgWarga;
        totalUnit += unitWarga;
        totalNilaiSetor += nilaiSetorWarga;
        totalPenarikan += tarik;
        if (n.aktif) {
          totalSaldoCarryOver += n.saldo;
        }

        return {
          periodeId: active.id,
          nasabahId: n.id,
          totalSampahKg: kgWarga,
          totalSampahUnit: unitWarga,
          totalNilaiSetor: nilaiSetorWarga,
          totalPenarikan: tarik,
          // Snapshot saldo akhir yang tetap tersimpan (carry-over) ke periode berikutnya
          saldoAkhir: n.saldo,
        };
      });

      const now = new Date();
      const totalPenjualan = penjualanAgg._sum.totalPendapatan ?? 0;

      const closed = await tx.periode.updateMany({
        where: { id: active.id, status: 'AKTIF' },
        data: {
          status: 'DITUTUP',
          tanggalSelesai: now,
          ditutupOlehId: input.ditutupOlehId,
          catatan,
          totalKg: Number(totalKg.toFixed(3)),
          totalUnit: Number(totalUnit.toFixed(3)),
          totalNilaiSetor,
          totalPenarikan,
          totalPenjualan,
          totalSaldoCarryOver,
        },
      });

      if (closed.count === 0) {
        throw new Error('CONCURRENT_CLOSE');
      }

      // METODE A: Simpan snapshot, reset HANYA hitungan sampah periode berjalan (totalSampahKg & totalSampahUnit),
      // dan buka periode baru. Nasabah.saldo TIDAK DISENTUH agar saldo tabungan warga tetap tersimpan utuh!
      const [, , newPeriode, closedPeriode] = await Promise.all([
        snapshotRows.length > 0
          ? tx.ringkasanPeriodeNasabah.createMany({
              data: snapshotRows,
              skipDuplicates: true,
            })
          : Promise.resolve(),
        tx.nasabah.updateMany({
          data: {
            totalSampahKg: 0,
            totalSampahUnit: 0,
          },
        }),
        tx.periode.create({
          data: {
            kode: kodeBaru,
            nama: namaBaru,
            status: 'AKTIF',
            tanggalMulai: now,
          },
        }),
        tx.periode.findUnique({ where: { id: active.id } }),
      ]);

      return {
        closedPeriode,
        newPeriode,
        totalSaldoCarryOver,
        jumlahWarga: allNasabah.length,
      };
    },
    { maxWait: 15000, timeout: 45000 }
  );
}
