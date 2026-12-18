'use client';
// src/components/features/TabunganManager.tsx
// Proses Penarikan Saldo Tunai + Soft-Void Penarikan (khusus ADMIN)

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Role } from '@prisma/client';
import { Ban, Check, ChevronsUpDown, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { cn, formatRupiah, formatTanggalPendek } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export interface PenarikanRow {
  id: number;
  kodePenarikan: string;
  tanggal: string;
  namaNasabah: string;
  kodeNasabah: string;
  petugasNama: string;
  nominal: number;
  catatan: string | null;
  status: 'AKTIF' | 'DIBATALKAN';
  alasanBatal: string | null;
}

export interface NasabahSaldoOption {
  id: number;
  kodeNasabah: string;
  nama: string;
  saldo: number;
}

interface Props {
  penarikanList: PenarikanRow[];
  nasabahOptions: NasabahSaldoOption[];
  role: Role;
  offset: number;
}

export default function TabunganManager({ penarikanList, nasabahOptions, role, offset }: Props) {
  const router = useRouter();
  const [openCreate, setOpenCreate] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [nasabahId, setNasabahId] = useState<number | null>(null);
  const [nominal, setNominal] = useState('');
  const [catatan, setCatatan] = useState('');
  const [loading, setLoading] = useState(false);

  const [voidTarget, setVoidTarget] = useState<PenarikanRow | null>(null);
  const [alasanBatal, setAlasanBatal] = useState('');

  const selectedNasabah = nasabahOptions.find((n) => n.id === nasabahId) ?? null;
  const parsedNominal = Number.parseInt(nominal.replace(/\D/g, ''), 10) || 0;
  const sisaSaldo = selectedNasabah ? selectedNasabah.saldo - parsedNominal : null;
  const isOverBalance = selectedNasabah !== null && parsedNominal > selectedNasabah.saldo;
  const quickAmounts = selectedNasabah
    ? [10000, 25000, 50000, 100000].filter((amt) => amt < selectedNasabah.saldo)
    : [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nasabahId) {
      toast.error('Pilih warga terlebih dahulu.');
      return;
    }
    if (parsedNominal <= 0) {
      toast.error('Masukkan nominal penarikan yang valid.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/tabungan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nasabahId, nominal: parsedNominal, catatan }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Penarikan gagal diproses.');
        return;
      }
      toast.success(json.message || 'Penarikan berhasil dicatat.');
      setOpenCreate(false);
      setNasabahId(null);
      setNominal('');
      setCatatan('');
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/tabungan/${voidTarget.id}/void`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alasanBatal: alasanBatal.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal membatalkan penarikan.');
        return;
      }
      toast.success(json.message || 'Penarikan dibatalkan dan saldo dikembalikan.');
      setVoidTarget(null);
      setAlasanBatal('');
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setOpenCreate(true)}>
          <Plus className="h-4 w-4" />
          <span>Catat Pencairan Saldo</span>
        </Button>
      </div>

      {/* Mobile Card View (< md) */}
      <div className="space-y-3 md:hidden">
        {penarikanList.length === 0 ? (
          <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
            Belum ada riwayat penarikan saldo warga.
          </div>
        ) : (
          penarikanList.map((p) => (
            <div
              key={p.id}
              className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${
                p.status === 'DIBATALKAN' ? 'bg-rose-50/40 opacity-75' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-slate-800">{p.kodePenarikan}</div>
                  <div className="mt-0.5 truncate text-sm font-bold text-slate-900">
                    {p.namaNasabah}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {p.kodeNasabah} • {formatTanggalPendek(p.tanggal)}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div
                    className={`text-base font-extrabold ${
                      p.status === 'DIBATALKAN' ? 'line-through text-slate-400' : 'text-rose-700'
                    }`}
                  >
                    - {formatRupiah(p.nominal)}
                  </div>
                  <div className="mt-1 flex justify-end">
                    <Badge variant={p.status === 'AKTIF' ? 'success' : 'destructive'}>
                      {p.status}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="mt-2.5 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                {p.catatan || 'Pencairan tunai fisik'}
              </div>

              {p.status === 'DIBATALKAN' && p.alasanBatal && (
                <div className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
                  Alasan batal: {p.alasanBatal}
                </div>
              )}

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                <span className="text-[11px] text-muted-foreground">Petugas: {p.petugasNama}</span>
                {role === 'ADMIN' && p.status === 'AKTIF' && (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setVoidTarget(p);
                      setAlasanBatal('');
                    }}
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>Batalkan</span>
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block">
      <Table wrapperLabel="Riwayat penarikan saldo tabungan">
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">No</TableHead>
            <TableHead>Kode &amp; Waktu</TableHead>
            <TableHead>Warga / Nasabah</TableHead>
            <TableHead>Nominal Dicairkan</TableHead>
            <TableHead>Catatan &amp; Status</TableHead>
            <TableHead>Petugas</TableHead>
            {role === 'ADMIN' && <TableHead className="text-right">Aksi</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {penarikanList.length === 0 ? (
            <TableRow>
              <TableCell colSpan={role === 'ADMIN' ? 7 : 6} className="py-10 text-center text-muted-foreground">
                Belum ada riwayat penarikan saldo warga.
              </TableCell>
            </TableRow>
          ) : (
            penarikanList.map((p, idx) => (
              <TableRow key={p.id} className={p.status === 'DIBATALKAN' ? 'bg-rose-50/40 opacity-75' : undefined}>
                <TableCell className="text-muted-foreground">{offset + idx + 1}</TableCell>
                <TableCell>
                  <div className="font-mono text-xs font-bold">{p.kodePenarikan}</div>
                  <div className="text-xs text-muted-foreground">{formatTanggalPendek(p.tanggal)}</div>
                </TableCell>
                <TableCell>
                  <div className="font-semibold text-slate-900">{p.namaNasabah}</div>
                  <div className="text-xs text-muted-foreground">{p.kodeNasabah}</div>
                </TableCell>
                <TableCell>
                  <span
                    className={`font-bold ${
                      p.status === 'DIBATALKAN' ? 'line-through text-slate-400' : 'text-rose-700'
                    }`}
                  >
                    - {formatRupiah(p.nominal)}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="text-xs text-slate-600">{p.catatan || 'Pencairan tunai fisik'}</div>
                  <div className="mt-1">
                    <Badge variant={p.status === 'AKTIF' ? 'success' : 'destructive'}>
                      {p.status}
                    </Badge>
                  </div>
                  {p.status === 'DIBATALKAN' && p.alasanBatal && (
                    <div className="mt-0.5 text-[11px] text-rose-700">Alasan: {p.alasanBatal}</div>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{p.petugasNama}</TableCell>
                {role === 'ADMIN' && (
                  <TableCell className="text-right">
                    {p.status === 'AKTIF' && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Batalkan Penarikan (Kembalikan Saldo)"
                        onClick={() => {
                          setVoidTarget(p);
                          setAlasanBatal('');
                        }}
                      >
                        <Ban className="h-4 w-4 text-rose-600" />
                      </Button>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>

      {/* Dialog Catat Pencairan Saldo */}
      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Catat Pencairan Saldo Tunai</DialogTitle>
            <DialogDescription>
              Saldo dikurangi secara atomik agar aman dari pencairan ganda.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Pilih Warga *</Label>
              <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" role="combobox" className="w-full justify-between font-normal">
                    {selectedNasabah
                      ? `${selectedNasabah.kodeNasabah} — ${selectedNasabah.nama} (${formatRupiah(selectedNasabah.saldo)})`
                      : 'Pilih warga bersaldo...'}
                    <ChevronsUpDown className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                  <Command>
                    <CommandInput placeholder="Cari nama atau kode warga..." />
                    <CommandList>
                      <CommandEmpty>Warga tidak ditemukan.</CommandEmpty>
                      <CommandGroup>
                        {nasabahOptions.map((n) => (
                          <CommandItem
                            key={n.id}
                            value={`${n.kodeNasabah} ${n.nama}`}
                            onSelect={() => {
                              setNasabahId(n.id);
                              setPickerOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                'mr-2 h-4 w-4 text-emerald-700',
                                nasabahId === n.id ? 'opacity-100' : 'opacity-0'
                              )}
                            />
                            <div className="flex flex-1 justify-between gap-2 text-xs">
                              <span>
                                <strong>{n.kodeNasabah}</strong> — {n.nama}
                              </span>
                              <span className="font-bold text-emerald-700">{formatRupiah(n.saldo)}</span>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {selectedNasabah && (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span>Saldo Tersedia:</span>
                  <strong className="text-emerald-800">{formatRupiah(selectedNasabah.saldo)}</strong>
                </div>
                {parsedNominal > 0 && sisaSaldo !== null && (
                  <div
                    className={`flex items-center justify-between gap-2 border-t border-emerald-200/70 pt-2 text-xs ${
                      isOverBalance ? 'font-bold text-rose-700' : 'text-emerald-900'
                    }`}
                  >
                    <span>{isOverBalance ? 'Nominal melebihi saldo!' : 'Sisa Saldo Setelah Cair:'}</span>
                    <strong>{formatRupiah(Math.max(0, sisaSaldo))}</strong>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="w-nom">Nominal Pencairan (Rp) *</Label>
              <Input
                id="w-nom"
                type="number"
                min={1}
                max={selectedNasabah?.saldo ?? undefined}
                value={nominal}
                onChange={(e) => setNominal(e.target.value)}
                placeholder="Contoh: 25000"
                required
              />
              {selectedNasabah && selectedNasabah.saldo > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {quickAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setNominal(String(amt))}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      {formatRupiah(amt)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setNominal(String(selectedNasabah.saldo))}
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition-colors hover:bg-emerald-100"
                  >
                    Tarik Semua ({formatRupiah(selectedNasabah.saldo)})
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="w-cat">Catatan (Opsional)</Label>
              <Input
                id="w-cat"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Keperluan penarikan..."
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenCreate(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={loading || isOverBalance}>
                {loading ? 'Memproses...' : 'Cairkan Saldo'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Soft-Void Penarikan */}
      <Dialog open={Boolean(voidTarget)} onOpenChange={(o) => !o && setVoidTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-rose-700">
              Batalkan Penarikan {voidTarget?.kodePenarikan}?
            </DialogTitle>
            <DialogDescription>
              Nominal <strong>{formatRupiah(voidTarget?.nominal ?? 0)}</strong> akan dikembalikan ke
              saldo <strong>{voidTarget?.namaNasabah}</strong>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleVoid} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="alasan-void-wdr">Alasan Pembatalan * (min. 5 karakter)</Label>
              <Input
                id="alasan-void-wdr"
                value={alasanBatal}
                onChange={(e) => setAlasanBatal(e.target.value)}
                minLength={5}
                placeholder="Contoh: Salah nominal penarikan"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVoidTarget(null)}>
                Tutup
              </Button>
              <Button type="submit" variant="destructive" disabled={loading}>
                {loading ? 'Memproses...' : 'Batalkan & Kembalikan Saldo'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
