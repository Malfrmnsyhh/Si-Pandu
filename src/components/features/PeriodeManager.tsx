'use client';
// src/components/features/PeriodeManager.tsx
// Manajemen Periode & Tutup Buku Metode A (Saldo Lanjut / Carry-over)

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Archive,
  CalendarCheck2,
  CheckCircle2,
  Eye,
  Lock,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatAngka, formatRupiah, formatTanggalPendek } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export interface PeriodeRow {
  id: number;
  kode: string;
  nama: string;
  tanggalMulai: string;
  tanggalSelesai: string | null;
  status: 'AKTIF' | 'DITUTUP';
  catatan: string | null;
  totalKg: number;
  totalUnit: number;
  totalNilaiSetor: number;
  totalPenarikan: number;
  totalPenjualan: number;
  totalSaldoCarryOver: number;
  ditutupOlehNama: string | null;
  jumlahSetoran: number;
}

export interface PeriodeLiveStats {
  totalKg: number;
  totalUnit: number;
  totalNilaiSetor: number;
  jumlahSetoran: number;
  totalPenarikan: number;
  jumlahPenarikan: number;
  totalPenjualan: number;
  jumlahPenjualan: number;
  totalSaldoWarga: number;
  estimasiNilaiStok: number;
}

interface SnapshotWargaRow {
  id: number;
  totalSampahKg: number;
  totalSampahUnit: number;
  totalNilaiSetor: number;
  totalPenarikan: number;
  saldoAkhir: number;
  nasabah: {
    id: number;
    kodeNasabah: string;
    nama: string;
    rt: string | null;
    rw: string | null;
  };
}

interface PeriodeDetailData {
  id: number;
  kode: string;
  nama: string;
  tanggalMulai: string;
  tanggalSelesai: string | null;
  catatan: string | null;
  totalKg: number;
  totalUnit: number;
  totalNilaiSetor: number;
  totalPenarikan: number;
  totalPenjualan: number;
  totalSaldoCarryOver: number;
  ringkasanNasabah: SnapshotWargaRow[];
}

interface Props {
  activePeriode: PeriodeRow;
  closedPeriodes: PeriodeRow[];
  liveStats: PeriodeLiveStats;
  suggestedNext: { kode: string; nama: string };
}

export default function PeriodeManager({
  activePeriode,
  closedPeriodes,
  liveStats,
  suggestedNext,
}: Props) {
  const router = useRouter();
  const [openCloseModal, setOpenCloseModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [kodeBaru, setKodeBaru] = useState(suggestedNext.kode);
  const [namaBaru, setNamaBaru] = useState(suggestedNext.nama);
  const [catatan, setCatatan] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<PeriodeDetailData | null>(null);

  const handleOpenCloseModal = () => {
    setKodeBaru(suggestedNext.kode);
    setNamaBaru(suggestedNext.nama);
    setCatatan('');
    setKonfirmasi('');
    setOpenCloseModal(true);
  };

  const handleTutupPeriode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (konfirmasi.trim().toUpperCase() !== 'TUTUP PERIODE') {
      toast.error('Ketik "TUTUP PERIODE" untuk mengonfirmasi tutup buku.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/periode/tutup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kodePeriodeBaru: kodeBaru.trim(),
          namaPeriodeBaru: namaBaru.trim(),
          catatan: catatan.trim(),
          konfirmasi: konfirmasi.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal menutup periode.');
        return;
      }

      toast.success(json.message || 'Periode berhasil ditutup dan periode baru telah aktif.');
      setOpenCloseModal(false);
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan saat menutup periode.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (id: number) => {
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/periode/${id}`);
      const json = await res.json();
      if (!res.ok || !json.data) {
        toast.error(json.error || 'Gagal memuat detail arsip periode.');
        return;
      }
      setDetailData(json.data);
    } catch {
      toast.error('Kesalahan jaringan saat memuat detail periode.');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Jaminan Metode A */}
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-950">
        <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
        <div className="space-y-1">
          <div className="font-bold">Kebijakan Tutup Buku: Metode A (Saldo Lanjut / Carry-Over)</div>
          <p className="text-xs leading-relaxed text-emerald-900">
            Saat tutup periode dilakukan, seluruh nota dan total setoran periode ini akan dikunci menjadi{' '}
            <strong>Arsip / History</strong> dan hitungan setoran periode baru kembali mulai dari{' '}
            <strong>0 Kg / 0 Buah</strong>. <strong>Saldo tabungan warga yang belum dicairkan TIDAK akan di-reset</strong>{' '}
            dan tetap tersimpan utuh di periode baru beserta sisa stok fisik gudang (jika ada).
          </p>
        </div>
      </div>

      {/* Periode Aktif Saat Ini */}
      <Card className="border-emerald-200 shadow-sm">
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 space-y-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="success">PERIODE AKTIF</Badge>
              <span className="font-mono text-xs text-muted-foreground">Kode: {activePeriode.kode}</span>
            </div>
            <CardTitle className="text-xl">{activePeriode.nama}</CardTitle>
            <CardDescription>
              Dimulai sejak {formatTanggalPendek(activePeriode.tanggalMulai)}
            </CardDescription>
          </div>

          <Button onClick={handleOpenCloseModal} variant="destructive">
            <Lock className="h-4 w-4" />
            <span>Tutup Periode &amp; Mulai Baru</span>
          </Button>
        </CardHeader>

        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border bg-slate-50/70 p-4">
              <div className="text-[11px] font-bold uppercase text-muted-foreground">
                Sampah Periode Ini
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {formatAngka(liveStats.totalKg, 2)} Kg
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {liveStats.totalUnit > 0
                  ? `+ ${formatAngka(liveStats.totalUnit, 1)} buah • `
                  : ''}
                {liveStats.jumlahSetoran} nota setoran
              </div>
            </div>

            <div className="rounded-xl border bg-slate-50/70 p-4">
              <div className="text-[11px] font-bold uppercase text-muted-foreground">
                Nilai Setoran &amp; Penarikan
              </div>
              <div className="mt-1 text-xl font-extrabold text-sky-700">
                {formatRupiah(liveStats.totalNilaiSetor)}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                Penarikan periode ini: {formatRupiah(liveStats.totalPenarikan)}
              </div>
            </div>

            <div className="rounded-xl border bg-slate-50/70 p-4">
              <div className="text-[11px] font-bold uppercase text-muted-foreground">
                Penjualan ke Pengepul
              </div>
              <div className="mt-1 text-xl font-extrabold text-violet-700">
                {formatRupiah(liveStats.totalPenjualan)}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {liveStats.jumlahPenjualan} transaksi • Est. sisa stok:{' '}
                {formatRupiah(liveStats.estimasiNilaiStok)}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="text-[11px] font-bold uppercase text-emerald-800">
                Saldo Warga Tersimpan (Aman)
              </div>
              <div className="mt-1 text-xl font-extrabold text-emerald-700">
                {formatRupiah(liveStats.totalSaldoWarga)}
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Tetap terbawa ke periode baru</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabel Riwayat / Arsip Periode */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Archive className="h-5 w-5 text-emerald-700" />
            Arsip &amp; Riwayat Periode Sebelumnya
          </CardTitle>
          <CardDescription>
            Rekap capaian periode yang sudah ditutup. Data nota tetap bisa dilihat di menu Setoran, Tabungan, Penjualan, maupun Laporan Kas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {closedPeriodes.length === 0 ? (
            <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
              Belum ada periode yang ditutup. Arsip periode akan muncul di sini setelah Anda melakukan Tutup Periode.
            </div>
          ) : (
            <Table wrapperLabel="Arsip riwayat periode">
              <TableHeader>
                <TableRow>
                  <TableHead>Periode</TableHead>
                  <TableHead>Rentang Tanggal</TableHead>
                  <TableHead>Sampah Terkumpul</TableHead>
                  <TableHead>Setor / Tarik / Jual</TableHead>
                  <TableHead>Saldo Dibawa (Carry-Over)</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {closedPeriodes.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{p.nama}</span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {p.kode}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {p.jumlahSetoran} nota • Ditutup oleh {p.ditutupOlehNama ?? 'Admin'}
                      </div>
                      {p.catatan && (
                        <div className="mt-0.5 text-[11px] italic text-slate-500">{p.catatan}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      <div>Mulai: {formatTanggalPendek(p.tanggalMulai)}</div>
                      {p.tanggalSelesai && (
                        <div>Tutup: {formatTanggalPendek(p.tanggalSelesai)}</div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs font-bold text-emerald-700">
                      <div>{formatAngka(p.totalKg, 2)} Kg</div>
                      {p.totalUnit > 0 && <div>{formatAngka(p.totalUnit, 1)} Buah</div>}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div>Setor: {formatRupiah(p.totalNilaiSetor)}</div>
                      <div className="text-rose-700">Tarik: {formatRupiah(p.totalPenarikan)}</div>
                      <div className="text-violet-700">Jual: {formatRupiah(p.totalPenjualan)}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-bold text-emerald-700">
                        {formatRupiah(p.totalSaldoCarryOver)}
                      </div>
                      <div className="text-[11px] text-muted-foreground">Tetap tersimpan</div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={detailLoading}
                          onClick={() => handleViewDetail(p.id)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Rekap Warga</span>
                        </Button>
                        <Button asChild size="sm" variant="ghost">
                          <Link href={`/laporan?periodeId=${p.id}`}>Laporan</Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Dialog Konfirmasi Tutup Periode */}
      <Dialog open={openCloseModal} onOpenChange={setOpenCloseModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarCheck2 className="h-5 w-5 text-rose-600" />
              Tutup Buku: {activePeriode.nama}
            </DialogTitle>
            <DialogDescription>
              Tindakan ini mengarsipkan {activePeriode.nama} dan memulai periode baru dari 0 Kg.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleTutupPeriode} className="space-y-4">
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldAlert className="h-4 w-4 text-amber-700" />
                <span>Ringkasan yang akan terjadi:</span>
              </div>
              <ul className="list-disc space-y-1 pl-4">
                <li>
                  Rekap <strong>{formatAngka(liveStats.totalKg, 2)} Kg</strong>
                  {liveStats.totalUnit > 0
                    ? ` & ${formatAngka(liveStats.totalUnit, 1)} Buah`
                    : ''}{' '}
                  ({liveStats.jumlahSetoran} nota) disimpan permanen sebagai arsip{' '}
                  <strong>{activePeriode.nama}</strong>.
                </li>
                <li>
                  Hitungan setoran sampah untuk periode baru di-reset mulai dari{' '}
                  <strong>0 Kg / 0 Buah</strong>.
                </li>
                <li>
                  <strong>
                    Saldo warga sebesar {formatRupiah(liveStats.totalSaldoWarga)} TIDAK akan di-reset
                  </strong>{' '}
                  dan tetap utuh di akun masing-masing warga.
                </li>
              </ul>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-kode">Kode Periode Baru *</Label>
                <Input
                  id="p-kode"
                  value={kodeBaru}
                  onChange={(e) => setKodeBaru(e.target.value)}
                  placeholder="2027"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-nama">Nama Periode Baru *</Label>
                <Input
                  id="p-nama"
                  value={namaBaru}
                  onChange={(e) => setNamaBaru(e.target.value)}
                  placeholder="Periode 2027"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-catatan">Catatan Penutupan (Opsional)</Label>
              <Input
                id="p-catatan"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Tutup buku akhir tahun 2026"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-konf">
                Ketik <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-rose-700">TUTUP PERIODE</code> untuk konfirmasi *
              </Label>
              <Input
                id="p-konf"
                value={konfirmasi}
                onChange={(e) => setKonfirmasi(e.target.value)}
                placeholder="TUTUP PERIODE"
                required
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenCloseModal(false)}>
                Batal
              </Button>
              <Button type="submit" variant="destructive" disabled={loading}>
                {loading ? 'Memproses...' : 'Konfirmasi Tutup Periode'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Detail Rekap per Warga pada Periode Arsip */}
      <Dialog open={Boolean(detailData)} onOpenChange={(o) => !o && setDetailData(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              Rekap Warga — {detailData?.nama} ({detailData?.kode})
            </DialogTitle>
            <DialogDescription>
              Snapshot capaian periode &amp; saldo akhir warga yang tetap terbawa ke periode berikutnya.
            </DialogDescription>
          </DialogHeader>

          {detailData && (
            <div className="max-h-[60vh] overflow-y-auto">
              <Table wrapperLabel="Snapshot rekap warga per periode">
                <TableHeader>
                  <TableRow>
                    <TableHead>Warga</TableHead>
                    <TableHead>Setoran Periode</TableHead>
                    <TableHead>Nilai Setor</TableHead>
                    <TableHead>Penarikan</TableHead>
                    <TableHead>Saldo Akhir (Dibawa)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detailData.ringkasanNasabah.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                        Tidak ada snapshot warga pada periode ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    detailData.ringkasanNasabah.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <div className="font-semibold text-slate-900">{r.nasabah.nama}</div>
                          <div className="font-mono text-xs text-muted-foreground">
                            {r.nasabah.kodeNasabah}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs font-semibold">
                          <div>{formatAngka(r.totalSampahKg, 2)} Kg</div>
                          {r.totalSampahUnit > 0 && (
                            <div>{formatAngka(r.totalSampahUnit, 1)} Buah</div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-sky-700">
                          {formatRupiah(r.totalNilaiSetor)}
                        </TableCell>
                        <TableCell className="text-xs text-rose-700">
                          {formatRupiah(r.totalPenarikan)}
                        </TableCell>
                        <TableCell className="font-bold text-emerald-700">
                          {formatRupiah(r.saldoAkhir)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDetailData(null)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
