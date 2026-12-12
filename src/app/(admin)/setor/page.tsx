// src/app/(admin)/setor/page.tsx
// Halaman Pengumpulan / Setor Sampah

import { prisma } from '@/lib/prisma';
import { formatRupiah, formatTanggalPendek } from '@/lib/utils';
import ModalSetorSampah from '@/components/ModalSetorSampah';
import StrukActions from '@/components/StrukActions';
import { TransaksiSampah, Nasabah, KategoriSampah } from '@prisma/client';

type TransaksiWithRelations = TransaksiSampah & {
  nasabah: Pick<Nasabah, 'nama' | 'kodeNasabah' | 'rt' | 'rw'> | null;
  kategori: Pick<KategoriSampah, 'nama' | 'satuan' | 'kategori'> | null;
};

async function getSetorData(q: string, tanggal: string) {
  const where: Record<string, unknown> = {};

  if (q) {
    where.OR = [
      { kodeTrx: { contains: q, mode: 'insensitive' } },
      { nasabah: { nama: { contains: q, mode: 'insensitive' } } },
    ];
  }

  if (tanggal) {
    const tgl = new Date(tanggal);
    const nextDay = new Date(tgl);
    nextDay.setDate(nextDay.getDate() + 1);
    where.tanggal = { gte: tgl, lt: nextDay };
  }

  const [transaksiList, nasabahList, katalogList] = await Promise.all([
    prisma.transaksiSampah.findMany({
      where,
      orderBy: { tanggal: 'desc' },
      take: 50,
      include: {
        nasabah: { select: { nama: true, kodeNasabah: true, rt: true, rw: true } },
        kategori: { select: { nama: true, satuan: true, kategori: true } },
      },
    }) as Promise<TransaksiWithRelations[]>,
    prisma.nasabah.findMany({ orderBy: { nama: 'asc' }, select: { id: true, nama: true, kodeNasabah: true } }),
    prisma.kategoriSampah.findMany({ where: { aktif: true }, orderBy: [{ kategori: 'asc' }, { nama: 'asc' }] }),
  ]);

  return { transaksiList, nasabahList, katalogList };
}

export default async function SetorPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tanggal?: string }>;
}) {
  const params = await searchParams;
  const q = params.q ?? '';
  const tanggal = params.tanggal ?? '';
  const { transaksiList, nasabahList, katalogList } = await getSetorData(q, tanggal);

  return (
    <>
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h4 className="fw-bold text-dark mb-1">
            <i className="bi bi-trash3-fill text-success me-2"></i>Pencatatan Setor Sampah
          </h4>
          <p className="text-muted mb-0">
            Input penimbangan sampah warga, kalkulasi nominal otomatis, dan kelola riwayat setoran.
          </p>
        </div>
        <div className="d-flex gap-2">
          <a href="/api/setor/export" className="btn btn-outline-secondary">
            <i className="bi bi-file-earmark-excel me-1"></i>Ekspor CSV
          </a>
          <button className="btn btn-success fw-bold" data-bs-toggle="modal" data-bs-target="#modalSetorSampah">
            <i className="bi bi-plus-circle me-1"></i>Input Setor Sampah
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="content-card mb-4">
        <form method="GET">
          <div className="row g-3">
            <div className="col-md-5">
              <label className="form-label small fw-semibold text-muted">Pencarian Cepat</label>
              <div className="input-group">
                <span className="input-group-text bg-white"><i className="bi bi-search"></i></span>
                <input type="text" name="q" defaultValue={q} className="form-control" placeholder="Cari nama warga / ID transaksi..." />
              </div>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold text-muted">Filter Tanggal</label>
              <input type="date" name="tanggal" defaultValue={tanggal} className="form-control" />
            </div>
            <div className="col-md-2 d-flex align-items-end gap-2">
              <button type="submit" className="btn btn-success w-100">
                <i className="bi bi-filter me-1"></i>Filter
              </button>
              <a href="/setor" className="btn btn-light border">
                <i className="bi bi-arrow-counterclockwise"></i>
              </a>
            </div>
          </div>
        </form>
      </div>

      {/* Tabel Riwayat */}
      <div className="content-card">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bold text-dark mb-0">Riwayat Seluruh Setoran Sampah</h6>
          <span className="badge bg-light text-dark border">Total: {transaksiList.length} Data</span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th style={{ width: 50 }}>No</th>
                <th>ID / Tanggal</th>
                <th>Nama Warga</th>
                <th>Jenis Sampah</th>
                <th>Berat</th>
                <th>Total Nilai (Rp)</th>
                <th style={{ width: 100 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {transaksiList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    <i className="bi bi-inbox fs-2 text-muted d-block mb-1"></i>
                    Belum ada riwayat setoran sampah.
                  </td>
                </tr>
              ) : (
                transaksiList.map((t, idx) => (
                  <tr key={t.id}>
                    <td>{idx + 1}</td>
                    <td>
                      <div className="fw-bold">{t.kodeTrx}</div>
                      <small className="text-muted">
                        <i className="bi bi-calendar3 me-1"></i>
                        {formatTanggalPendek(t.tanggal)}
                      </small>
                    </td>
                    <td>
                      <div className="fw-semibold text-dark">{t.nasabah?.nama ?? '-'}</div>
                      <small className="text-muted">
                        {t.nasabah?.kodeNasabah} | RT {t.nasabah?.rt}/{t.nasabah?.rw}
                      </small>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">
                        <i className="bi bi-recycle me-1 text-success"></i>
                        {t.kategori?.nama ?? '-'}
                      </span>
                      <div className="small text-muted mt-1">
                        @ {formatRupiah(t.hargaSatuan)}/{t.kategori?.satuan ?? 'kg'}
                      </div>
                    </td>
                    <td>
                      <strong className="fs-6 text-success">
                        {t.berat} {t.kategori?.satuan ?? 'kg'}
                      </strong>
                    </td>
                    <td>
                      <div className="fw-bold text-dark">{formatRupiah(t.totalRupiah)}</div>
                      <span className={`badge ${t.metode === 'tabungan' ? 'bg-success' : 'bg-primary'} bg-opacity-10 text-${t.metode === 'tabungan' ? 'success' : 'primary'}`}>
                        {t.metode === 'tabungan' ? 'Tabungan' : 'Tunai'}
                      </span>
                    </td>
                    <td>
                      <StrukActions
                        transaksiId={t.id}
                        kodeTrx={t.kodeTrx}
                        tanggal={formatTanggalPendek(t.tanggal)}
                        namaNasabah={t.nasabah?.nama ?? '-'}
                        jenisSampah={t.kategori?.nama ?? '-'}
                        berat={`${t.berat} ${t.kategori?.satuan ?? 'kg'}`}
                        hargaSatuan={formatRupiah(t.hargaSatuan)}
                        totalRupiah={formatRupiah(t.totalRupiah)}
                        metode={t.metode === 'tabungan' ? 'Masuk ke Tabungan Warga' : 'Dibayar Tunai Langsung'}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Setor (Client Component) */}
      <ModalSetorSampah
        nasabahList={nasabahList}
        katalogList={katalogList}
      />
    </>
  );
}
