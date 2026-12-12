// src/app/(admin)/nasabah/page.tsx
// Halaman Data Warga / Nasabah

import { prisma } from '@/lib/prisma';
import { formatRupiah } from '@/lib/utils';
import NasabahActions from '@/components/NasabahActions';
import ModalTambahNasabah from '@/components/ModalTambahNasabah';
import { Nasabah } from '@prisma/client';

async function getNasabahList(q: string): Promise<Nasabah[]> {
  return prisma.nasabah.findMany({
    where: q
      ? {
          OR: [
            { nama: { contains: q, mode: 'insensitive' } },
            { kodeNasabah: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {},
    orderBy: { nama: 'asc' },
  });
}

export default async function NasabahPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const q = params.q ?? '';
  const nasabahList = await getNasabahList(q);

  return (
    <>
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h4 className="fw-bold text-dark mb-1">
            <i className="bi bi-people-fill text-success me-2"></i>Data Warga / Nasabah PKK
          </h4>
          <p className="text-muted mb-0">
            Kelola informasi anggota PKK dan warga yang aktif menyetorkan sampah.
          </p>
        </div>
        <button className="btn btn-success fw-bold" data-bs-toggle="modal" data-bs-target="#modalTambahNasabah">
          <i className="bi bi-person-plus-fill me-1"></i>Tambah Warga Baru
        </button>
      </div>

      {/* Search & Filter */}
      <div className="content-card mb-4">
        <form method="GET">
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label small fw-semibold text-muted">Pencarian Cepat</label>
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  type="text"
                  name="q"
                  defaultValue={q}
                  className="form-control"
                  placeholder="Cari nama warga / kode nasabah..."
                />
              </div>
            </div>
            <div className="col-md-4 d-flex align-items-end gap-2">
              <button type="submit" className="btn btn-success">
                <i className="bi bi-search me-1"></i>Cari
              </button>
              <a href="/nasabah" className="btn btn-light border">
                <i className="bi bi-arrow-counterclockwise"></i>
              </a>
            </div>
          </div>
        </form>
      </div>

      {/* Tabel Nasabah */}
      <div className="content-card">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bold text-dark mb-0">Daftar Warga Terdaftar</h6>
          <span className="badge bg-light text-dark border">Total: {nasabahList.length} Warga</span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th style={{ width: 50 }}>No</th>
                <th>ID Warga</th>
                <th>Nama Lengkap</th>
                <th>No. WhatsApp</th>
                <th>Akumulasi Sampah</th>
                <th>Saldo Tabungan</th>
                <th style={{ width: 120 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {nasabahList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-4">
                    <i className="bi bi-people fs-2 text-muted d-block mb-1"></i>
                    {q ? `Tidak ada warga dengan nama "${q}".` : 'Belum ada warga terdaftar. Klik tombol Tambah Warga Baru.'}
                  </td>
                </tr>
              ) : (
                nasabahList.map((n, idx) => (
                  <tr key={n.id}>
                    <td>{idx + 1}</td>
                    <td>
                      <span className="badge bg-light text-dark border">{n.kodeNasabah}</span>
                    </td>
                    <td>
                      <div className="fw-bold text-dark">{n.nama}</div>
                      {(n.rt || n.rw) && (
                        <small className="text-muted">
                          <i className="bi bi-geo-alt me-1"></i>RT {n.rt} / RW {n.rw}
                        </small>
                      )}
                    </td>
                    <td>
                      {n.noHp ? (
                        <a
                          href={`https://wa.me/${n.noHp.replace(/[^0-9]/g, '').replace(/^0/, '62')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-decoration-none text-success fw-semibold"
                        >
                          <i className="bi bi-whatsapp me-1"></i>{n.noHp}
                        </a>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td>
                      <strong className="text-dark">{n.totalSampah.toFixed(1)} Kg</strong>
                    </td>
                    <td>
                      <strong className="text-success">{formatRupiah(n.saldo)}</strong>
                    </td>
                    <td>
                      {/* Client Component untuk tombol Tarik Saldo & Hapus */}
                      <NasabahActions nasabahId={n.id} nasabahNama={n.nama} saldo={n.saldo} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah Nasabah (Client Component) */}
      <ModalTambahNasabah />
    </>
  );
}
