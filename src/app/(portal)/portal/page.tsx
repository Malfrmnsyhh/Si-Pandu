// src/app/(portal)/portal/page.tsx
// Dashboard Portal Mandiri Nasabah / Warga (Read-only keuangan + cetak struk pribadi + kelola akun)

import { redirect } from 'next/navigation';
import { Info, Package, Scale, Wallet } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { ensureActivePeriode } from '@/lib/periode';
import { getSessionUser } from '@/lib/rbac';
import { formatAngka, formatRupiah } from '@/lib/utils';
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
      emailVerifiedAt: true,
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
      {/* Hero Kartu Saldo */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-700 p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
              Saldo Tabungan Sampah Anda
            </div>
            <div className="mt-1.5 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {formatRupiah(nasabah.saldo)}
            </div>
            <div className="mt-2 text-xs text-emerald-100/90">
              {nasabah.nama} • Kode Warga: <strong className="font-mono">{nasabah.kodeNasabah}</strong>
              {nasabah.rt || nasabah.rw ? ` • RT ${nasabah.rt ?? '-'}/RW ${nasabah.rw ?? '-'}` : ''}
            </div>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
            <Wallet className="h-6 w-6" />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
          <div className="flex items-center gap-2.5">
            <Scale className="h-4 w-4 text-emerald-200" />
            <div>
              <div className="text-[11px] text-emerald-200">
                Total Sampah ({activePeriode.nama})
              </div>
              <div className="text-sm font-bold">{formatAngka(nasabah.totalSampahKg, 2)} Kg</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Package className="h-4 w-4 text-emerald-200" />
            <div>
              <div className="text-[11px] text-emerald-200">
                Item ({activePeriode.nama})
              </div>
              <div className="text-sm font-bold">{formatAngka(nasabah.totalSampahUnit, 1)} Buah</div>
            </div>
          </div>
        </div>
      </div>

      {/* Info Pencairan Fisik */}
      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        <span>
          Untuk pencairan saldo tabungan, silakan datang langsung ke <strong>Sekretariat Bank Sampah</strong>{' '}
          dengan menyebutkan kode warga <strong>{nasabah.kodeNasabah}</strong>.
        </span>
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
          emailVerifiedAt: dbUser.emailVerifiedAt ? dbUser.emailVerifiedAt.toISOString() : null,
          role: dbUser.role,
        }}
      />
    </div>
  );
}
