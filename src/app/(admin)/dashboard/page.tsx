// src/app/(admin)/dashboard/page.tsx
// Halaman Dashboard Utama - Server Component

import { prisma } from '@/lib/prisma';
import { formatRupiah } from '@/lib/utils';
import DashboardCharts from '@/components/DashboardCharts';
import ModalTambahNasabah from '@/components/ModalTambahNasabah';
import ModalSetorSampah from '@/components/ModalSetorSampah';
import { TransaksiSampah, Nasabah, KategoriSampah } from '@prisma/client';

export const dynamic = 'force-dynamic';

type TransaksiWithRelations = TransaksiSampah & {
  nasabah: Pick<Nasabah, 'nama' | 'kodeNasabah'> | null;
  kategori: Pick<KategoriSampah, 'nama' | 'satuan'> | null;
};

async function getDashboardData() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalNasabah,
    sumSampah,
    sumSaldo,
    sumNilaiBulanIni,
    transaksiTerbaru,
    nasabahList,
    kategoriList,
    tren7Hari,
    distribusiKategori,
  ] = await Promise.all([
    prisma.nasabah.count(),
    prisma.nasabah.aggregate({ _sum: { totalSampah: true } }),
    prisma.nasabah.aggregate({ _sum: { saldo: true } }),
    prisma.transaksiSampah.aggregate({
      _sum: { totalRupiah: true },
      where: { tanggal: { gte: startOfMonth } },
    }),
    prisma.transaksiSampah.findMany({
      take: 5,
      orderBy: { tanggal: 'desc' },
      include: {
        nasabah: { select: { nama: true, kodeNasabah: true } },
        kategori: { select: { nama: true, satuan: true } },
      },
    }) as Promise<TransaksiWithRelations[]>,
    prisma.nasabah.findMany({
      orderBy: { nama: 'asc' },
      select: { id: true, nama: true, kodeNasabah: true },
    }),
    prisma.kategoriSampah.findMany({ where: { aktif: true }, orderBy: { kode: 'asc' } }),
    prisma.$queryRaw<{ tanggal: string; totalBerat: number; totalNilai: number }[]>`
      SELECT
        TO_CHAR((tanggal AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS tanggal,
        CAST(COALESCE(SUM(berat), 0) AS DOUBLE PRECISION) AS "totalBerat",
        CAST(COALESCE(SUM(total_rupiah), 0) AS DOUBLE PRECISION) AS "totalNilai"
      FROM transaksi_sampahs
      WHERE tanggal >= NOW() - INTERVAL '7 days'
      GROUP BY TO_CHAR((tanggal AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')
      ORDER BY tanggal ASC
    `,
    prisma.$queryRaw<{ kategori: string; totalBerat: number }[]>`
      SELECT
        ks.kategori,
        CAST(COALESCE(SUM(ts.berat), 0) AS DOUBLE PRECISION) AS "totalBerat"
      FROM transaksi_sampahs ts
      JOIN kategori_sampahs ks ON ts.kategori_id = ks.id
      GROUP BY ks.kategori
      ORDER BY "totalBerat" DESC
      LIMIT 6
    `,
  ]);

  return {
    totalNasabah,
    totalSampahKg: sumSampah._sum.totalSampah ?? 0,
    totalSaldoWarga: sumSaldo._sum.saldo ?? 0,
    totalNilaiBulanIni: sumNilaiBulanIni._sum.totalRupiah ?? 0,
    transaksiTerbaru,
    nasabahList,
    kategoriList,
    tren7Hari: tren7Hari.map((t) => ({
      tanggal: t.tanggal,
      totalBerat: Number(t.totalBerat),
      totalNilai: Number(t.totalNilai),
    })),
    distribusiKategori: distribusiKategori.map((d) => ({
      kategori: d.kategori,
      totalBerat: Number(d.totalBerat),
    })),
  };
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  const metrikCards = [
    {
      label: 'Total Sampah',
      value: `${data.totalSampahKg.toFixed(1)} Kg`,
      sub: 'Terkumpul',
      icon: 'bi-recycle',
      colorClass: 'stat-icon-green',
      textColor: 'text-success',
    },
    {
      label: 'Tabungan Warga',
      value: formatRupiah(data.totalSaldoWarga),
      sub: 'Saldo Nasabah',
      icon: 'bi-piggy-bank',
      colorClass: 'stat-icon-blue',
      textColor: 'text-primary',
    },
    {
      label: 'Nilai Sampah Bulan Ini',
      value: formatRupiah(data.totalNilaiBulanIni),
      sub: 'Nilai Setoran Warga',
      icon: 'bi-cash-coin',
      colorClass: 'stat-icon-orange',
      textColor: 'text-warning',
    },
    {
      label: 'Warga Terdaftar',
      value: `${data.totalNasabah} Warga`,
      sub: 'Nasabah Aktif',
      icon: 'bi-people',
      colorClass: 'stat-icon-purple',
      textColor: 'text-secondary',
    },
  ];

  return (
    <>
      {/* Banner Sambutan */}
      <div className="alert alert-success border-0 shadow-sm d-flex flex-wrap align-items-center justify-content-between p-3 mb-4 rounded-4">
        <div className="d-flex align-items-center gap-3">
          <div className="fs-1 text-success"><i className="bi bi-tree-fill"></i></div>
          <div>
            <h5 className="alert-heading fw-bold mb-1">Selamat Datang di Portal Admin PKK!</h5>
            <p className="mb-0 text-secondary small">
              {data.totalNasabah === 0
                ? 'Silakan daftarkan warga dan catat setoran sampah pertama.'
                : `${data.totalNasabah} warga terdaftar, ${data.totalSampahKg.toFixed(1)} kg sampah terkumpul.`}
            </p>
          </div>
        </div>
        <div className="mt-2 mt-md-0 d-flex gap-2">
          <button className="btn btn-outline-success bg-white fw-bold shadow-sm" data-bs-toggle="modal" data-bs-target="#modalTambahNasabah">
            <i className="bi bi-person-plus-fill me-1"></i>+ Tambah Warga
          </button>
          <button className="btn btn-success fw-bold shadow-sm" data-bs-toggle="modal" data-bs-target="#modalSetorSampah">
            <i className="bi bi-plus-lg me-1"></i>Input Setor Sampah
          </button>
        </div>
      </div>

      {/* Metrik Cards */}
      <div className="row g-3 mb-4">
        {metrikCards.map((card) => (
          <div key={card.label} className="col-sm-6 col-xl-3">
            <div className="card stat-card p-3 h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted small fw-semibold text-uppercase">{card.label}</div>
                  <h3 className="fw-bold mb-0 text-dark mt-1">{card.value}</h3>
                  <small className={card.textColor}>
                    <i className={`bi ${card.icon} me-1`}></i>{card.sub}
                  </small>
                </div>
                <div className={`stat-icon-badge ${card.colorClass}`}>
                  <i className={`bi ${card.icon}`}></i>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts (Client Component) */}
      <DashboardCharts
        tren7Hari={data.tren7Hari}
        distribusiKategori={data.distribusiKategori}
      />

      {/* Transaksi Terbaru */}
      <div className="content-card mt-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h6 className="fw-bold text-dark mb-0">
            <i className="bi bi-clock-history text-success me-2"></i>5 Transaksi Terbaru
          </h6>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle small">
            <thead>
              <tr>
                <th>ID Transaksi</th>
                <th>Nama Warga</th>
                <th>Jenis Sampah</th>
                <th>Berat</th>
                <th>Total Nilai</th>
                <th>Metode</th>
              </tr>
            </thead>
            <tbody>
              {data.transaksiTerbaru.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-4">
                    <i className="bi bi-inbox fs-2 d-block mb-1"></i>
                    Belum ada transaksi. Mulai dengan input setoran sampah.
                  </td>
                </tr>
              ) : (
                data.transaksiTerbaru.map((t) => (
                  <tr key={t.id}>
                    <td><code className="text-success">{t.kodeTrx}</code></td>
                    <td className="fw-semibold">{t.nasabah?.nama ?? '-'}</td>
                    <td>
                      <span className="badge bg-light text-dark border">
                        {t.kategori?.nama ?? '-'}
                      </span>
                    </td>
                    <td className="fw-bold text-success">{t.berat} {t.kategori?.satuan ?? 'kg'}</td>
                    <td className="fw-bold">{formatRupiah(t.totalRupiah)}</td>
                    <td>
                      <span className={`badge ${t.metode === 'tabungan' ? 'bg-success' : 'bg-primary'}`}>
                        {t.metode === 'tabungan' ? 'Tabungan' : 'Tunai'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <ModalTambahNasabah />
      <ModalSetorSampah
        nasabahList={data.nasabahList}
        katalogList={data.kategoriList}
      />
    </>
  );
}
