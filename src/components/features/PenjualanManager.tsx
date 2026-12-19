'use client';
// src/components/features/PenjualanManager.tsx
// Modul Hilir: Pantau Stok Gudang & Catat Penjualan ke Pengepul / BSI (POST khusus ADMIN)

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { Role } from '@prisma/client';
import { Plus, Trash2, Truck } from 'lucide-react';
import { toast } from 'sonner';
import {
  formatAngka,
  formatRupiah,
  formatTanggalPendek,
  hitungSubtotalRupiah,
  isSatuanKg,
} from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

export interface StokItem {
  id: number;
  kode: string;
  kategori: string;
  nama: string;
  satuan: string;
  hargaBeli: number;
  hargaJualEst: number;
  stokTersedia: number;
}

export interface PenjualanRow {
  id: number;
  kodePenjualan: string;
  namaPengepul: string;
  tanggal: string;
  petugasNama: string;
  totalKg: number;
  totalUnit: number;
  totalPendapatan: number;
  catatan: string | null;
  items: Array<{
    id: number;
    namaKategori: string;
    jumlah: number;
    satuan: string;
    hargaJual: number;
    subtotalRupiah: number;
  }>;
}

interface DraftRow {
  uid: string;
  kategoriId: string;
  jumlah: string;
  hargaJual: string;
}

interface Props {
  stokList: StokItem[];
  penjualanList: PenjualanRow[];
  role: Role;
}

export default function PenjualanManager({ stokList, penjualanList, role }: Props) {
  const router = useRouter();
  const isAdmin = role === 'ADMIN';
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [namaPengepul, setNamaPengepul] = useState('BSI Surabaya / Pengepul Mitra');
  const [catatan, setCatatan] = useState('');
  const [rows, setRows] = useState<DraftRow[]>([
    { uid: 'j-1', kategoriId: '', jumlah: '', hargaJual: '' },
  ]);

  const stokMap = useMemo(() => new Map(stokList.map((s) => [String(s.id), s])), [stokList]);

  const totalPendapatan = useMemo(() => {
    return rows.reduce((sum, r) => {
      const qty = Number.parseFloat(r.jumlah);
      const harga = Number.parseInt(r.hargaJual, 10);
      if (Number.isFinite(qty) && qty > 0 && Number.isFinite(harga) && harga > 0) {
        return sum + hitungSubtotalRupiah(qty, harga);
      }
      return sum;
    }, 0);
  }, [rows]);

  const selectKategori = (uid: string, katId: string) => {
    const item = stokMap.get(katId);
    const defaultHarga = item ? (item.hargaJualEst > 0 ? item.hargaJualEst : item.hargaBeli) : 0;
    setRows((prev) =>
      prev.map((r) =>
        r.uid === uid
          ? {
              ...r,
              kategoriId: katId,
              jumlah: item ? String(item.stokTersedia) : '',
              hargaJual: item ? String(defaultHarga) : '',
            }
          : r
      )
    );
  };

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      { uid: `j-${Date.now()}-${Math.random()}`, kategoriId: '', jumlah: '', hargaJual: '' },
    ]);
  };

  const removeRow = (uid: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.uid !== uid));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = rows
      .map((r) => ({
        kategoriId: Number.parseInt(r.kategoriId, 10),
        jumlah: Number.parseFloat(r.jumlah),
        hargaJual: Number.parseInt(r.hargaJual, 10),
      }))
      .filter(
        (i) =>
          Number.isSafeInteger(i.kategoriId) &&
          i.kategoriId > 0 &&
          Number.isFinite(i.jumlah) &&
          i.jumlah > 0 &&
          Number.isSafeInteger(i.hargaJual) &&
          i.hargaJual > 0
      );

    if (validItems.length === 0) {
      toast.error('Pilih minimal 1 jenis sampah beserta jumlah dan harga jualnya.');
      return;
    }

    const uniqueKatIds = new Set(validItems.map((i) => i.kategoriId));
    if (uniqueKatIds.size !== validItems.length) {
      toast.error('Ada jenis sampah yang dipilih lebih dari satu kali. Gabungkan dalam 1 baris.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/penjualan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ namaPengepul, catatan, items: validItems }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal mencatat penjualan.');
        return;
      }
      toast.success(json.message || 'Penjualan ke pengepul berhasil dicatat.');
      setOpen(false);
      setCatatan('');
      setRows([{ uid: `j-${Date.now()}`, kategoriId: '', jumlah: '', hargaJual: '' }]);
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stok Tersedia di Gudang */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
          <div>
            <CardTitle>Stok Sampah Siap Jual (Gudang)</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Stok bertambah otomatis dari setoran warga dan berkurang saat dijual ke pengepul/BSI.
            </p>
          </div>
          {isAdmin && (
            <Button onClick={() => setOpen(true)} disabled={stokList.length === 0}>
              <Truck className="h-4 w-4" />
              <span>Catat Penjualan ke Pengepul</span>
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {stokList.length === 0 ? (
            <div className="rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
              Belum ada stok sampah di gudang. Stok akan terisi otomatis setelah warga menyetor sampah.
            </div>
          ) : (
            <>
              {/* Mobile Card View Stok (< md) */}
              <div className="space-y-2.5 md:hidden">
                {stokList.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] font-bold text-slate-500">
                          {s.kode} • {s.kategori}
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-slate-900">{s.nama}</div>
                      </div>
                      <Badge variant="info" className="shrink-0">
                        {formatAngka(s.stokTersedia, 2)} {s.satuan}
                      </Badge>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                      <span className="font-semibold text-emerald-700">
                        {formatRupiah(s.hargaBeli)}/{s.satuan}
                      </span>
                      <span className="font-extrabold text-slate-900">
                        Est: {formatRupiah(hitungSubtotalRupiah(s.stokTersedia, s.hargaBeli))}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View Stok (>= md) */}
              <div className="hidden md:block">
              <Table wrapperLabel="Stok sampah siap jual">
              <TableHeader>
                <TableRow>
                  <TableHead>Kode</TableHead>
                  <TableHead>Jenis Sampah</TableHead>
                  <TableHead>Stok Tersedia</TableHead>
                  <TableHead>Harga Standar (BSI)</TableHead>
                  <TableHead>Nilai Stok</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stokList.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs">{s.kode}</TableCell>
                    <TableCell>
                      <div className="font-semibold text-slate-900">{s.nama}</div>
                      <div className="text-xs text-muted-foreground">{s.kategori}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="info">
                        {formatAngka(s.stokTersedia, 2)} {s.satuan}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-emerald-700">
                      {formatRupiah(s.hargaBeli)}/{s.satuan}
                    </TableCell>
                    <TableCell className="font-bold text-slate-900">
                      {formatRupiah(hitungSubtotalRupiah(s.stokTersedia, s.hargaBeli))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Riwayat Penjualan */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle>Riwayat Penjualan ke Pengepul / BSI (Kas Masuk)</CardTitle>
          <Badge variant="outline">{penjualanList.length} Transaksi</Badge>
        </CardHeader>
        <CardContent>
          {/* Mobile Card View Riwayat Penjualan (< md) */}
          <div className="space-y-3 md:hidden">
            {penjualanList.length === 0 ? (
              <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
                Belum ada riwayat penjualan ke pengepul.
              </div>
            ) : (
              penjualanList.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-slate-800">
                        {p.kodePenjualan}
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-slate-900">
                        {p.namaPengepul}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {formatTanggalPendek(p.tanggal)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-base font-extrabold text-emerald-700">
                        + {formatRupiah(p.totalPendapatan)}
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-slate-600">
                        {p.totalKg > 0 ? `${formatAngka(p.totalKg, 2)} Kg` : ''}
                        {p.totalKg > 0 && p.totalUnit > 0 ? ' • ' : ''}
                        {p.totalUnit > 0 ? `${formatAngka(p.totalUnit, 1)} Buah` : ''}
                      </div>
                    </div>
                  </div>
                  <ul className="mt-2.5 space-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-700">
                    {p.items.map((it) => (
                      <li key={it.id} className="flex justify-between gap-2">
                        <span className="truncate">{it.namaKategori}</span>
                        <strong className="shrink-0">
                          {formatAngka(it.jumlah, 2)} {it.satuan}
                        </strong>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-muted-foreground">
                    <span>Petugas: {p.petugasNama}</span>
                    {p.catatan && <span className="truncate max-w-[55%]">{p.catatan}</span>}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table View Riwayat Penjualan (>= md) */}
          <div className="hidden md:block">
          <Table wrapperLabel="Riwayat penjualan ke pengepul">
            <TableHeader>
              <TableRow>
                <TableHead>Kode / Tanggal</TableHead>
                <TableHead>Pengepul / BSI</TableHead>
                <TableHead>Rincian Item</TableHead>
                <TableHead>Total Fisik</TableHead>
                <TableHead>Kas Masuk</TableHead>
                <TableHead>Petugas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {penjualanList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    Belum ada riwayat penjualan ke pengepul.
                  </TableCell>
                </TableRow>
              ) : (
                penjualanList.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="font-mono text-xs font-bold">{p.kodePenjualan}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatTanggalPendek(p.tanggal)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-slate-900">{p.namaPengepul}</div>
                      {p.catatan && <div className="text-xs text-muted-foreground">{p.catatan}</div>}
                    </TableCell>
                    <TableCell>
                      <ul className="space-y-0.5 text-xs">
                        {p.items.map((it) => (
                          <li key={it.id}>
                            {it.namaKategori} ({formatAngka(it.jumlah, 2)} {it.satuan} ×{' '}
                            {formatRupiah(it.hargaJual)})
                          </li>
                        ))}
                      </ul>
                    </TableCell>
                    <TableCell className="text-xs font-semibold">
                      {p.totalKg > 0 && <div>{formatAngka(p.totalKg, 2)} Kg</div>}
                      {p.totalUnit > 0 && <div>{formatAngka(p.totalUnit, 1)} Buah</div>}
                    </TableCell>
                    <TableCell className="font-bold text-emerald-700">
                      + {formatRupiah(p.totalPendapatan)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.petugasNama}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialog Catat Penjualan */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Catat Penjualan Sampah ke Pengepul / BSI</DialogTitle>
            <DialogDescription>
              Stok gudang akan dikurangi secara atomik dan hasil penjualan dicatat sebagai Kas Masuk.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="j-pengepul">Nama Pengepul / Bank Sampah Induk *</Label>
                <Input
                  id="j-pengepul"
                  value={namaPengepul}
                  onChange={(e) => setNamaPengepul(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="j-cat">Catatan (Opsional)</Label>
                <Input
                  id="j-cat"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="No. surat jalan / keterangan"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Item Sampah Terjual *</Label>
                <Button type="button" size="sm" variant="outline" onClick={addRow}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Item</span>
                </Button>
              </div>

              {rows.map((r) => {
                const selected = stokMap.get(r.kategoriId);
                const selectedElsewhere = new Set(
                  rows.filter((x) => x.uid !== r.uid && x.kategoriId).map((x) => x.kategoriId)
                );
                const isUnit = selected ? !isSatuanKg(selected.satuan) : false;
                return (
                  <div
                    key={r.uid}
                    className="grid gap-2 rounded-xl border bg-slate-50 p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-5 space-y-1">
                      <span className="text-[11px] font-bold text-slate-500">Jenis Sampah (Stok)</span>
                      <select
                        value={r.kategoriId}
                        onChange={(e) => selectKategori(r.uid, e.target.value)}
                        className="flex h-10 w-full rounded-lg border border-input bg-white px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                        required
                      >
                        <option value="">— Pilih Stok Gudang —</option>
                        {stokList.map((s) => {
                          const isTaken = selectedElsewhere.has(String(s.id));
                          return (
                            <option key={s.id} value={String(s.id)} disabled={isTaken}>
                              {s.nama} (Stok: {formatAngka(s.stokTersedia, 2)} {s.satuan}
                              {isTaken ? ' — sudah dipilih' : ''})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      <span className="text-[11px] font-bold text-slate-500">
                        Jumlah ({selected?.satuan ?? 'kg'})
                      </span>
                      <Input
                        type="number"
                        step={isUnit ? '1' : 'any'}
                        min={isUnit ? '1' : '0.01'}
                        max={selected?.stokTersedia}
                        className="bg-white"
                        value={r.jumlah}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((x) => (x.uid === r.uid ? { ...x, jumlah: e.target.value } : x))
                          )
                        }
                        required
                      />
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      <span className="text-[11px] font-bold text-slate-500">Harga Jual (Rp)</span>
                      <Input
                        type="number"
                        min="1"
                        className="bg-white"
                        value={r.hargaJual}
                        onChange={(e) =>
                          setRows((prev) =>
                            prev.map((x) =>
                              x.uid === r.uid ? { ...x, hargaJual: e.target.value } : x
                            )
                          )
                        }
                        required
                      />
                    </div>
                    <div className="flex justify-end sm:col-span-1">
                      {rows.length > 1 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => removeRow(r.uid)}
                        >
                          <Trash2 className="h-4 w-4 text-rose-600" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <span className="text-xs font-bold uppercase text-emerald-800">
                Total Kas Masuk:
              </span>
              <span className="text-2xl font-extrabold text-emerald-700">
                {formatRupiah(totalPendapatan)}
              </span>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Menyimpan...' : 'Simpan Penjualan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
