// src/app/(admin)/katalog/page.tsx
// Halaman Master Katalog Harga Sampah (57 Jenis)

import { prisma } from '@/lib/prisma';
import { formatRupiah } from '@/lib/utils';
import ModalUbahHarga from '@/components/ModalUbahHarga';

async function getKatalog(q: string, kategori: string) {
  const where: Record<string, unknown> = {};
  if (q) where.OR = [{ nama: { contains: q, mode: 'insensitive' } }, { kategori: { contains: q, mode: 'insensitive' } }];
  if (kategori) where.kategori = { contains: kategori, mode: 'insensitive' };

  return prisma.kategoriSampah.findMany({
    where,
    orderBy: [{ kategori: 'asc' }, { nama: 'asc' }],
  });
}

export default async function KatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kategori?: string }>;
}) {
  const params = await searchParams;
  const q = params.q ?? '';
  const kategori = params.kategori ?? '';
  const katalogList = await getKatalog(q, kategori);

  // Ambil semua kategori unik untuk tab filter
  const allKategori = await prisma.kategoriSampah.findMany({
    select: { kategori: true },
    distinct: ['kategori'],
    orderBy: { kategori: 'asc' },
  });

  return (
    <>
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h4 className="fw-bold text-dark mb-1">
            <i className="bi bi-tags-fill text-success me-2"></i>Master Katalog Harga Sampah
          </h4>
          <p className="text-muted mb-0">
            Daftar harga beli per satuan/kilogram yang berlaku saat warga menyetorkan sampah.
          </p>
        </div>
      </div>

      <div className="alert alert-info border-0 rounded-4 d-flex align-items-center gap-3 mb-4">
        <i className="bi bi-info-circle-fill fs-3 text-primary"></i>
        <div>
          <strong>Referensi Harga: BSI (Bank Sampah Induk) Surabaya 2023</strong>
          <div className="small text-muted">
            Total {katalogList.length} jenis sampah tercatat. Harga beli dapat diubah sewaktu-waktu sesuai kondisi pasar.
          </div>
        </div>
      </div>

      {/* Search & Filter Tab */}
      <div className="content-card mb-4">
        <form method="GET">
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label small fw-semibold text-muted">Cari Jenis Sampah</label>
              <div className="input-group">
                <span className="input-group-text bg-white"><i className="bi bi-search"></i></span>
                <input type="text" name="q" defaultValue={q} className="form-control" placeholder="Cari nama / kategori sampah..." />
              </div>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold text-muted">Filter Kategori</label>
              <select name="kategori" className="form-select" defaultValue={kategori}>
                <option value="">Semua Kategori</option>
                {allKategori.map((k) => (
                  <option key={k.kategori} value={k.kategori}>{k.kategori}</option>
                ))}
              </select>
            </div>
            <div className="col-md-2 d-flex align-items-end gap-2">
              <button type="submit" className="btn btn-success w-100">
                <i className="bi bi-filter me-1"></i>Filter
              </button>
              <a href="/katalog" className="btn btn-light border">
                <i className="bi bi-x"></i>
              </a>
            </div>
          </div>
        </form>
      </div>

      {/* Tabel Katalog */}
      <div className="content-card">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bold text-dark mb-0">Daftar Harga Sampah Resmi</h6>
          <span className="badge bg-light text-dark border">Total: {katalogList.length} Jenis</span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th style={{ width: 50 }}>No</th>
                <th>Kode</th>
                <th>Kategori</th>
                <th>Nama Jenis Sampah</th>
                <th>Harga Beli</th>
                <th>Satuan</th>
                <th style={{ width: 100 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {katalogList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    <i className="bi bi-tags fs-2 d-block mb-1"></i>
                    Tidak ada data yang cocok.
                  </td>
                </tr>
              ) : (
                katalogList.map((k, idx) => (
                  <tr key={k.id}>
                    <td>{idx + 1}</td>
                    <td><code className="text-muted">{k.kode}</code></td>
                    <td>
                      <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill">
                        {k.kategori}
                      </span>
                    </td>
                    <td>
                      <div className="fw-semibold text-dark">{k.nama}</div>
                      {k.deskripsi && (
                        <small className="text-muted" style={{ maxWidth: 300, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {k.deskripsi}
                        </small>
                      )}
                    </td>
                    <td>
                      <strong className="text-success fs-6">{formatRupiah(k.harga)}</strong>
                    </td>
                    <td>
                      <span className="badge bg-secondary bg-opacity-10 text-secondary">/{k.satuan}</span>
                    </td>
                    <td>
                      <ModalUbahHarga
                        katalogId={k.id}
                        namaKatalog={k.nama}
                        hargaSekarang={k.harga}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
