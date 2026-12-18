// src/app/(portal)/portal/page.tsx
// Dashboard Portal Mandiri Nasabah / Warga (Read-only keuangan + cetak struk pribadi + kelola akun)

import { redirect } from 'next/navigation';
import { Info, MessageCircle, Package, Scale, Wallet } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { ensureActivePeriode } from '@/lib/periode';
import { getSessionUser } from '@/lib/rbac';
import { buildAdminWaHref, formatAngka, formatRupiah } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import PortalClientView from '@/components/features/PortalClientView';

export const dynamic = 'force-dynamic';

export default async function PortalPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect('/login');
  if (sessionUser.role !== 'NASABAH') redirect('/dashboard');

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      username: true,
      nama: true,
      email: true,
      role: true,
      nasabahId: true,
    },
  });

  if (!dbUser || !dbUser.nasabahId) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Akun portal Anda belum dihubungkan ke data nasabah. Silakan hubungi Pengurus Bank Sampah.
        </CardContent>
      </Card>
    );
  }

  const [activePeriode, allPeriodes, nasabah] = await Promise.all([
    ensureActivePeriode(),
    prisma.periode.findMany({
      orderBy: [{ tanggalMulai: 'desc' }, { id: 'desc' }],
      select: { id: true, kode: true, nama: true, status: true },
    }),
    prisma.nasabah.findUnique({
      where: { id: dbUser.nasabahId },
      include: {
        setoran: {
          orderBy: { tanggal: 'desc' },
          take: 100,
          include: {
            petugas: { select: { nama: true } },
            periode: { select: { id: true, nama: true } },
            items: { include: { kategori: { select: { nama: true } } } },
          },
        },
        penarikan: {
          orderBy: { tanggal: 'desc' },
          take: 30,
          include: { petugas: { select: { nama: true } } },
        },
        ringkasanPeriode: {
          orderBy: { periodeId: 'desc' },
          include: {
            periode: { select: { id: true, kode: true, nama: true } },
          },
        },
      },
    }),
  ]);

  if (!nasabah) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Data nasabah tidak ditemukan.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Kartu Saldo — Si Pandu v2.0 Brand Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-baltic-blue-500 to-tropical-teal-500 p-6 text-white shadow-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-light-green-500/20 blur-2xl"
        />
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-brand-emerald-900">
              Saldo Tabungan Sampah Anda
            </div>
            <div className="mt-1.5 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {formatRupiah(nasabah.saldo)}
            </div>
            <div className="mt-2 text-xs text-baltic-blue-900">
              {nasabah.nama} • Kode Warga:{' '}
              <strong className="font-mono text-white">{nasabah.kodeNasabah}</strong>
              {nasabah.rt || nasabah.rw ? ` • RT ${nasabah.rt ?? '-'}/RW ${nasabah.rw ?? '-'}` : ''}
            </div>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
            <Wallet className="h-6 w-6 text-light-green-500" />
          </div>
        </div>

        <div className="relative z-10 mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
          <div className="flex items-center gap-2.5">
            <Scale className="h-4 w-4 text-light-green-500" />
            <div>
              <div className="text-[11px] text-baltic-blue-900">
                Total Sampah ({activePeriode.nama})
              </div>
              <div className="text-sm font-bold">{formatAngka(nasabah.totalSampahKg, 2)} Kg</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Package className="h-4 w-4 text-light-green-500" />
            <div>
              <div className="text-[11px] text-baltic-blue-900">
                Item ({activePeriode.nama})
              </div>
              <div className="text-sm font-bold">{formatAngka(nasabah.totalSampahUnit, 1)} Buah</div>
            </div>
          </div>
        </div>
      </div>

      {/* Info Pencairan Fisik + Tautan Cepat WA Pengurus */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-tea-green-700 bg-tea-green-900 px-4 py-3.5 text-xs text-baltic-blue-200 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-tropical-teal-400" />
          <span>
            Untuk pencairan saldo tabungan, datang langsung ke <strong>Sekretariat Bank Sampah</strong>{' '}
            (setiap Rabu, 08.00–11.30 WIB) dengan menyebutkan kode warga{' '}
            <strong className="font-mono text-baltic-blue-100">{nasabah.kodeNasabah}</strong>.
          </span>
        </div>
        <a
          href={buildAdminWaHref(
            `Halo Pengurus Bank Sampah Si Pandu, saya ${nasabah.nama} (${nasabah.kodeNasabah}) ingin menanyakan jadwal pencairan tabungan.`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-baltic-blue-100 px-3.5 py-2 text-xs font-bold text-light-green-500 transition-colors hover:bg-baltic-blue-200"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Hubungi Pengurus</span>
        </a>
      </div>

      {/* Tabs Riwayat & Akun */}
      <PortalClientView
        namaNasabah={nasabah.nama}
        kodeNasabah={nasabah.kodeNasabah}
        rtRw={nasabah.rt || nasabah.rw ? `RT ${nasabah.rt ?? '-'}/RW ${nasabah.rw ?? '-'}` : null}
        saldo={nasabah.saldo}
        totalSampahKg={nasabah.totalSampahKg}
        totalSampahUnit={nasabah.totalSampahUnit}
        periodeOptions={allPeriodes}
        ringkasanPeriode={nasabah.ringkasanPeriode.map((rp) => ({
          id: rp.id,
          periodeNama: rp.periode.nama,
          periodeKode: rp.periode.kode,
          totalSampahKg: rp.totalSampahKg,
          totalSampahUnit: rp.totalSampahUnit,
          totalNilaiSetor: rp.totalNilaiSetor,
          saldoAkhir: rp.saldoAkhir,
        }))}
        setoranList={nasabah.setoran.map((s) => ({
          id: s.id,
          kodeNota: s.kodeNota,
          tanggal: s.tanggal.toISOString(),
          periodeId: s.periodeId,
          periodeNama: s.periode?.nama ?? null,
          petugasNama: s.petugas.nama,
          metode: s.metode,
          status: s.status,
          alasanBatal: s.alasanBatal,
          totalKg: s.totalKg,
          totalUnit: s.totalUnit,
          totalRupiah: s.totalRupiah,
          items: s.items.map((it) => ({
            id: it.id,
            namaKategori: it.kategori.nama,
            jumlah: it.jumlah,
            satuan: it.satuan,
            hargaSatuan: it.hargaSatuan,
            subtotalRupiah: it.subtotalRupiah,
          })),
        }))}
        penarikanList={nasabah.penarikan.map((p) => ({
          id: p.id,
          kodePenarikan: p.kodePenarikan,
          tanggal: p.tanggal.toISOString(),
          nominal: p.nominal,
          catatan: p.catatan,
          status: p.status,
          petugasNama: p.petugas.nama,
        }))}
        accountUser={{
          username: dbUser.username,
          nama: dbUser.nama,
          email: dbUser.email,
          role: dbUser.role,
        }}
      />
    </div>
  );
}
