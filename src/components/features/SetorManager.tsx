'use client';
// src/components/features/SetorManager.tsx
// Manajemen Nota Setoran: Input Multi-Item 1 Nota (Searchable Combobox), Cetak Struk, & Soft-Void

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { Role } from '@prisma/client';
import {
  Ban,
  Check,
  ChevronsUpDown,
  Plus,
  Printer,
  Trash2,
  Wallet,
  Banknote,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  cn,
  formatAngka,
  formatRupiah,
  formatTanggalPendek,
  hitungSubtotalRupiah,
  isSatuanKg,
} from '@/lib/utils';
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
import StrukReceiptDialog, { type StrukNotaData } from './StrukReceiptDialog';

export interface SetorNotaRow {
  id: number;
  kodeNota: string;
  tanggal: string;
  nasabahId: number;
  namaNasabah: string;
  kodeNasabah: string;
  rt: string | null;
  rw: string | null;
  petugasId: number;
  petugasNama: string;
  metode: 'TABUNGAN' | 'TUNAI';
  totalKg: number;
  totalUnit: number;
  totalRupiah: number;
  status: 'AKTIF' | 'DIBATALKAN';
  alasanBatal: string | null;
  dibatalkanOlehNama: string | null;
  canVoid: boolean;
  items: Array<{
    id: number;
    namaKategori: string;
    jumlah: number;
    satuan: string;
    hargaSatuan: number;
    subtotalRupiah: number;
  }>;
}

export interface NasabahOption {
  id: number;
  kodeNasabah: string;
  nama: string;
}

export interface KatalogOption {
  id: number;
  kode: string;
  kategori: string;
  nama: string;
  hargaBeli: number;
  satuan: string;
}

interface DraftRow {
  uid: string;
  kategoriId: number | null;
  jumlah: string;
}

interface Props {
  setoranList: SetorNotaRow[];
  nasabahOptions: NasabahOption[];
  katalogOptions: KatalogOption[];
  role: Role;
  offset: number;
  initialOpen?: boolean;
  initialNasabahId?: number | null;
}

function makeUid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const parseQty = (raw: string): number => Number.parseFloat(raw.replace(',', '.'));

export default function SetorManager({
  setoranList,
  nasabahOptions,
  katalogOptions,
  offset,
  initialOpen = false,
  initialNasabahId = null,
}: Props) {
  const router = useRouter();
  const [openCreate, setOpenCreate] = useState(initialOpen);
  const [loading, setLoading] = useState(false);

  // Form create state
  const [nasabahId, setNasabahId] = useState<number | null>(initialNasabahId);
  const [nasabahPickerOpen, setNasabahPickerOpen] = useState(false);
  const [metode, setMetode] = useState<'TABUNGAN' | 'TUNAI'>('TABUNGAN');
  const [rows, setRows] = useState<DraftRow[]>([{ uid: 'row-1', kategoriId: null, jumlah: '' }]);
  const [openKatPickerUid, setOpenKatPickerUid] = useState<string | null>(null);

  // Struk & Void Dialog state
  const [strukNota, setStrukNota] = useState<StrukNotaData | null>(null);
  const [voidTarget, setVoidTarget] = useState<SetorNotaRow | null>(null);
  const [alasanBatal, setAlasanBatal] = useState('');

  useEffect(() => {
    if (initialOpen) setOpenCreate(true);
    if (initialNasabahId) setNasabahId(initialNasabahId);
  }, [initialOpen, initialNasabahId]);

  const handleCreateOpenChange = (open: boolean) => {
    setOpenCreate(open);
    if (!open && (initialOpen || initialNasabahId)) {
      router.replace('/setor', { scroll: false });
    }
  };

  const katalogMap = useMemo(
    () => new Map(katalogOptions.map((k) => [k.id, k])),
    [katalogOptions]
  );

  const katalogGrouped = useMemo(() => {
    const groups: Record<string, KatalogOption[]> = {};
    for (const k of katalogOptions) {
      if (!groups[k.kategori]) groups[k.kategori] = [];
      groups[k.kategori].push(k);
    }
    return Object.entries(groups);
  }, [katalogOptions]);

  const summary = useMemo(() => {
    let totalKg = 0;
    let totalUnit = 0;
    let totalRupiah = 0;
    for (const row of rows) {
      const kat = row.kategoriId ? katalogMap.get(row.kategoriId) : undefined;
      const qty = parseQty(row.jumlah);
      if (kat && Number.isFinite(qty) && qty > 0) {
        totalRupiah += hitungSubtotalRupiah(qty, kat.hargaBeli);
        if (isSatuanKg(kat.satuan)) totalKg += qty;
        else totalUnit += qty;
      }
    }
    return { totalKg, totalUnit, totalRupiah };
  }, [rows, katalogMap]);

  const selectedNasabah = nasabahOptions.find((n) => n.id === nasabahId) ?? null;

  const addRow = () => {
    setRows((prev) => [...prev, { uid: makeUid(), kategoriId: null, jumlah: '' }]);
  };

  const removeRow = (uid: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.uid !== uid));
  };

  const updateRow = (uid: string, patch: Partial<DraftRow>) => {
    setRows((prev) => prev.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  };

  const handleSubmitSetor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nasabahId) {
      toast.error('Pilih warga / nasabah terlebih dahulu.');
      return;
    }

    const validItems = rows
      .map((r) => ({
        kategoriId: r.kategoriId ?? 0,
        jumlah: parseQty(r.jumlah),
      }))
      .filter((i) => i.kategoriId > 0 && Number.isFinite(i.jumlah) && i.jumlah > 0);

    if (validItems.length === 0) {
      toast.error('Isi minimal 1 jenis sampah dan berat/jumlah lebih dari 0.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/setor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nasabahId, metode, items: validItems }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal menyimpan setoran.');
        return;
      }

      toast.success(json.message || 'Nota setoran berhasil disimpan.');
      handleCreateOpenChange(false);
      setNasabahId(null);
      setMetode('TABUNGAN');
      setRows([{ uid: makeUid(), kategoriId: null, jumlah: '' }]);

      // Langsung tawarkan struk dari nota yang baru dibuat
      if (json.data) {
        const d = json.data;
        setStrukNota({
          kodeNota: d.kodeNota,
          tanggal: d.tanggal,
          namaNasabah: d.nasabah?.nama ?? '-',
          kodeNasabah: d.nasabah?.kodeNasabah ?? '-',
          petugasNama: d.petugas?.nama ?? '-',
          metode: d.metode,
          status: d.status,
          totalKg: d.totalKg,
          totalUnit: d.totalUnit,
          totalRupiah: d.totalRupiah,
          items: (d.items ?? []).map((it: { id: number; kategori?: { nama: string }; jumlah: number; satuan: string; hargaSatuan: number; subtotalRupiah: number }) => ({
            id: it.id,
            namaKategori: it.kategori?.nama ?? '-',
            jumlah: it.jumlah,
            satuan: it.satuan,
            hargaSatuan: it.hargaSatuan,
            subtotalRupiah: it.subtotalRupiah,
          })),
        });
      }

      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan saat menyimpan setoran.');
    } finally {
      setLoading(false);
    }
  };

  const handleVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget) return;
    if (alasanBatal.trim().length < 5) {
      toast.error('Alasan pembatalan minimal 5 karakter.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/setor/${voidTarget.id}/void`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alasanBatal: alasanBatal.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal membatalkan nota.');
        return;
      }
      toast.success(json.message || 'Nota berhasil dibatalkan.');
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
          <span>Input Setor Sampah</span>
        </Button>
      </div>

      {/* Mobile Card View (< md) */}
      <div className="space-y-3 md:hidden">
        {setoranList.length === 0 ? (
          <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
            Belum ada catatan nota setoran yang cocok.
          </div>
        ) : (
          setoranList.map((s) => (
            <div
              key={s.id}
              className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${
                s.status === 'DIBATALKAN' ? 'bg-rose-50/40 opacity-75' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-emerald-800">{s.kodeNota}</div>
                  <div className="mt-0.5 text-sm font-bold text-slate-900">{s.namaNasabah}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {s.kodeNasabah} • {formatTanggalPendek(s.tanggal)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`text-base font-extrabold ${
                      s.status === 'DIBATALKAN' ? 'line-through text-slate-400' : 'text-emerald-700'
                    }`}
                  >
                    {formatRupiah(s.totalRupiah)}
                  </div>
                  <div className="mt-1 flex justify-end gap-1">
                    <Badge variant={s.metode === 'TABUNGAN' ? 'success' : 'info'}>
                      {s.metode === 'TABUNGAN' ? 'Tabungan' : 'Tunai'}
                    </Badge>
                    {s.status === 'DIBATALKAN' && <Badge variant="destructive">Void</Badge>}
                  </div>
                </div>
              </div>

              <ul className="mt-2.5 space-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-700">
                {s.items.map((it) => (
                  <li key={it.id} className="flex justify-between gap-2">
                    <span className="truncate">{it.namaKategori}</span>
                    <strong className="shrink-0">
                      {formatAngka(it.jumlah, 2)} {it.satuan}
                    </strong>
                  </li>
                ))}
              </ul>

              {s.status === 'DIBATALKAN' && s.alasanBatal && (
                <div className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
                  Alasan batal: {s.alasanBatal}
                </div>
              )}

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="text-[11px] text-muted-foreground">Petugas: {s.petugasNama}</span>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setStrukNota({
                        kodeNota: s.kodeNota,
                        tanggal: s.tanggal,
                        namaNasabah: s.namaNasabah,
                        kodeNasabah: s.kodeNasabah,
                        petugasNama: s.petugasNama,
                        metode: s.metode,
                        status: s.status,
                        alasanBatal: s.alasanBatal,
                        totalKg: s.totalKg,
                        totalUnit: s.totalUnit,
                        totalRupiah: s.totalRupiah,
                        items: s.items,
                      })
                    }
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Struk</span>
                  </Button>
                  {s.status === 'AKTIF' && s.canVoid && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        setVoidTarget(s);
                        setAlasanBatal('');
                      }}
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Void</span>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block">
      <Table wrapperLabel="Riwayat nota setoran sampah">
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">No</TableHead>
            <TableHead>Kode Nota &amp; Waktu</TableHead>
            <TableHead>Warga / Nasabah</TableHead>
            <TableHead>Rincian Sampah</TableHead>
            <TableHead>Total Fisik</TableHead>
            <TableHead>Total Nilai &amp; Status</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {setoranList.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                Belum ada catatan nota setoran yang cocok.
              </TableCell>
            </TableRow>
          ) : (
            setoranList.map((s, idx) => (
              <TableRow key={s.id} className={s.status === 'DIBATALKAN' ? 'bg-rose-50/40 opacity-75' : undefined}>
                <TableCell className="text-muted-foreground">{offset + idx + 1}</TableCell>
                <TableCell>
                  <div className="font-mono text-xs font-bold text-slate-900">{s.kodeNota}</div>
                  <div className="text-xs text-muted-foreground">{formatTanggalPendek(s.tanggal)}</div>
                  <div className="text-[11px] text-slate-500">Petugas: {s.petugasNama}</div>
                </TableCell>
                <TableCell>
                  <div className="font-semibold text-slate-900">{s.namaNasabah}</div>
                  <div className="text-xs text-muted-foreground">
                    {s.kodeNasabah}
                    {s.rt || s.rw ? ` • RT ${s.rt ?? '-'}/RW ${s.rw ?? '-'}` : ''}
                  </div>
                </TableCell>
                <TableCell>
                  <ul className="space-y-0.5 text-xs">
                    {s.items.map((it) => (
                      <li key={it.id} className="text-slate-700">
                        <span className="font-medium">{it.namaKategori}</span>{' '}
                        <span className="text-muted-foreground">
                          ({formatAngka(it.jumlah, 2)} {it.satuan} × {formatRupiah(it.hargaSatuan)})
                        </span>
                      </li>
                    ))}
                  </ul>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs font-semibold">
                  {s.totalKg > 0 && <div className="text-emerald-700">{formatAngka(s.totalKg, 2)} Kg</div>}
                  {s.totalUnit > 0 && <div className="text-sky-700">{formatAngka(s.totalUnit, 1)} Buah</div>}
                </TableCell>
                <TableCell>
                  <div
                    className={`font-bold ${
                      s.status === 'DIBATALKAN' ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {formatRupiah(s.totalRupiah)}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge variant={s.metode === 'TABUNGAN' ? 'success' : 'info'}>
                      {s.metode === 'TABUNGAN' ? 'Tabungan' : 'Tunai'}
                    </Badge>
                    {s.status === 'DIBATALKAN' && <Badge variant="destructive">Dibatalkan</Badge>}
                  </div>
                  {s.status === 'DIBATALKAN' && s.alasanBatal && (
                    <div className="mt-1 max-w-[200px] truncate text-[11px] text-rose-700" title={s.alasanBatal}>
                      Ket: {s.alasanBatal}
                    </div>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Lihat & Cetak Struk"
                      onClick={() =>
                        setStrukNota({
                          kodeNota: s.kodeNota,
                          tanggal: s.tanggal,
                          namaNasabah: s.namaNasabah,
                          kodeNasabah: s.kodeNasabah,
                          petugasNama: s.petugasNama,
                          metode: s.metode,
                          status: s.status,
                          alasanBatal: s.alasanBatal,
                          totalKg: s.totalKg,
                          totalUnit: s.totalUnit,
                          totalRupiah: s.totalRupiah,
                          items: s.items,
                        })
                      }
                    >
                      <Printer className="h-4 w-4 text-slate-700" />
                    </Button>
                    {s.status === 'AKTIF' && s.canVoid && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Batalkan Nota (Soft-Void)"
                        onClick={() => {
                          setVoidTarget(s);
                          setAlasanBatal('');
                        }}
                      >
                        <Ban className="h-4 w-4 text-rose-600" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>

      {/* Dialog Input 1 Nota Multi-Item */}
      <Dialog open={openCreate} onOpenChange={handleCreateOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Input Nota Setor Sampah (Multi-Item)</DialogTitle>
            <DialogDescription>
              Seluruh jenis sampah dalam 1 kunjungan warga akan tersimpan ke dalam 1 kode nota &amp; 1 struk.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitSetor} className="space-y-4">
            {/* Searchable Combobox Warga */}
            <div className="space-y-1.5">
              <Label>Pilih Warga / Nasabah *</Label>
              <Popover open={nasabahPickerOpen} onOpenChange={setNasabahPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={nasabahPickerOpen}
                    className="w-full justify-between font-normal"
                  >
                    {selectedNasabah
                      ? `${selectedNasabah.kodeNasabah} — ${selectedNasabah.nama}`
                      : 'Cari nama atau kode warga...'}
                    <ChevronsUpDown className="h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
                  <Command>
                    <CommandInput placeholder="Ketik nama atau kode (W-001)..." />
                    <CommandList>
                      <CommandEmpty>Warga tidak ditemukan.</CommandEmpty>
                      <CommandGroup>
                        {nasabahOptions.map((n) => (
                          <CommandItem
                            key={n.id}
                            value={`${n.kodeNasabah} ${n.nama}`}
                            onSelect={() => {
                              setNasabahId(n.id);
                              setNasabahPickerOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                'mr-2 h-4 w-4 text-emerald-700',
                                nasabahId === n.id ? 'opacity-100' : 'opacity-0'
                              )}
                            />
                            <span className="font-mono text-xs text-muted-foreground mr-2">
                              {n.kodeNasabah}
                            </span>
                            <span className="font-medium">{n.nama}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Rincian Item */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <Label>Rincian Jenis &amp; Timbangan Sampah *</Label>
                <Button type="button" size="sm" variant="outline" onClick={addRow}>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Baris</span>
                </Button>
              </div>

              <div className="space-y-2">
                {rows.map((row) => {
                  const kat = row.kategoriId ? katalogMap.get(row.kategoriId) : undefined;
                  const qty = parseQty(row.jumlah);
                  const subtotal =
                    kat && Number.isFinite(qty) && qty > 0
                      ? hitungSubtotalRupiah(qty, kat.hargaBeli)
                      : 0;

                  return (
                    <div
                      key={row.uid}
                      className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
                    >
                      <div className="sm:col-span-5 space-y-1">
                        <span className="text-[11px] font-bold text-slate-500">Jenis Sampah</span>
                        <Popover
                          open={openKatPickerUid === row.uid}
                          onOpenChange={(o) => setOpenKatPickerUid(o ? row.uid : null)}
                        >
                          <PopoverTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              role="combobox"
                              className="w-full justify-between bg-white text-left font-normal"
                            >
                              <span className="truncate">
                                {kat
                                  ? `${kat.nama} (${formatRupiah(kat.hargaBeli)}/${kat.satuan})`
                                  : 'Cari jenis sampah...'}
                              </span>
                              <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[340px] p-0">
                            <Command>
                              <CommandInput placeholder="Ketik nama / kategori sampah..." />
                              <CommandList>
                                <CommandEmpty>Jenis sampah tidak ditemukan.</CommandEmpty>
                                {katalogGrouped.map(([groupName, groupItems]) => (
                                  <CommandGroup key={groupName} heading={groupName}>
                                    {groupItems.map((k) => (
                                      <CommandItem
                                        key={k.id}
                                        value={`${k.kode} ${k.kategori} ${k.nama}`}
                                        onSelect={() => {
                                          updateRow(row.uid, { kategoriId: k.id });
                                          setOpenKatPickerUid(null);
                                        }}
                                      >
                                        <Check
                                          className={cn(
                                            'mr-2 h-4 w-4 text-emerald-700',
                                            row.kategoriId === k.id ? 'opacity-100' : 'opacity-0'
                                          )}
                                        />
                                        <div className="flex flex-1 items-center justify-between gap-2 text-xs">
                                          <span className="font-medium">{k.nama}</span>
                                          <span className="text-muted-foreground">
                                            {formatRupiah(k.hargaBeli)}/{k.satuan}
                                          </span>
                                        </div>
                                      </CommandItem>
                                    ))}
                                  </CommandGroup>
                                ))}
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>

                      <div className="sm:col-span-3 space-y-1">
                        <span className="text-[11px] font-bold text-slate-500">
                          Jumlah ({kat?.satuan ?? 'kg'})
                        </span>
                        <Input
                          type="number"
                          min={kat?.satuan === 'buah' ? '1' : '0.01'}
                          step={kat?.satuan === 'buah' ? '1' : 'any'}
                          placeholder="0"
                          className="bg-white"
                          value={row.jumlah}
                          onChange={(e) => updateRow(row.uid, { jumlah: e.target.value })}
                        />
                      </div>

                      <div className="sm:col-span-3 space-y-1">
                        <span className="text-[11px] font-bold text-slate-500">Subtotal</span>
                        <div className="flex h-10 items-center whitespace-nowrap rounded-lg border bg-white px-2.5 text-xs font-bold text-emerald-700">
                          {formatRupiah(subtotal)}
                        </div>
                      </div>

                      <div className="flex justify-end sm:col-span-1">
                        {rows.length > 1 && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => removeRow(row.uid)}
                            title="Hapus baris"
                          >
                            <Trash2 className="h-4 w-4 text-rose-600" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grand Total Terpisah Kg vs Buah */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex flex-wrap gap-4 text-xs">
                <div>
                  <div className="font-bold uppercase text-emerald-800/70">Total Berat</div>
                  <div className="text-base font-extrabold text-slate-900">
                    {formatAngka(summary.totalKg, 2)} Kg
                  </div>
                </div>
                {summary.totalUnit > 0 && (
                  <div>
                    <div className="font-bold uppercase text-emerald-800/70">Total Satuan</div>
                    <div className="text-base font-extrabold text-slate-900">
                      {formatAngka(summary.totalUnit, 1)} Buah
                    </div>
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-xs font-bold uppercase text-emerald-800/70">Total Diterima</div>
                <div className="text-2xl font-extrabold text-emerald-700">
                  {formatRupiah(summary.totalRupiah)}
                </div>
              </div>
            </div>

            {/* Metode Penerimaan */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-slate-700">
                Metode Penerimaan Nilai *
              </legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMetode('TABUNGAN')}
                  className={cn(
                    'flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
                    metode === 'TABUNGAN'
                      ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                      : 'border-border bg-white hover:bg-slate-50'
                  )}
                >
                  <Wallet className="mt-0.5 h-5 w-5 text-emerald-700" />
                  <div>
                    <div className="text-sm font-bold text-emerald-900">Masuk Buku Tabungan</div>
                    <div className="text-xs text-slate-600">
                      Saldo tabungan warga bertambah otomatis.
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setMetode('TUNAI')}
                  className={cn(
                    'flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
                    metode === 'TUNAI'
                      ? 'border-sky-600 bg-sky-50 ring-1 ring-sky-600'
                      : 'border-border bg-white hover:bg-slate-50'
                  )}
                >
                  <Banknote className="mt-0.5 h-5 w-5 text-sky-700" />
                  <div>
                    <div className="text-sm font-bold text-sky-900">Bayar Tunai Langsung</div>
                    <div className="text-xs text-slate-600">
                      Uang diserahkan langsung secara fisik saat penimbangan.
                    </div>
                  </div>
                </button>
              </div>
            </fieldset>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenCreate(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Menyimpan Nota...' : 'Simpan Nota Setoran'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Soft-Void */}
      <Dialog open={Boolean(voidTarget)} onOpenChange={(o) => !o && setVoidTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-rose-700">
              Batalkan Nota {voidTarget?.kodeNota}?
            </DialogTitle>
            <DialogDescription>
              Pembatalan bersifat <strong>Soft-Void</strong>: saldo warga, akumulasi sampah, dan
              stok gudang akan dikembalikan secara atomik, sementara catatan audit tetap tersimpan.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleVoid} className="space-y-4">
            <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-900">
              Warga: <strong>{voidTarget?.namaNasabah}</strong> • Nilai:{' '}
              <strong>{formatRupiah(voidTarget?.totalRupiah ?? 0)}</strong> ({voidTarget?.metode})
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="alasan-void">Alasan Pembatalan * (min. 5 karakter)</Label>
              <Input
                id="alasan-void"
                value={alasanBatal}
                onChange={(e) => setAlasanBatal(e.target.value)}
                placeholder="Contoh: Salah input berat timbangan atau salah pilih warga"
                minLength={5}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVoidTarget(null)}>
                Tutup
              </Button>
              <Button type="submit" variant="destructive" disabled={loading}>
                {loading ? 'Memproses...' : 'Konfirmasi Batalkan Nota'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Cetak Struk Terisolasi */}
      <StrukReceiptDialog nota={strukNota} onClose={() => setStrukNota(null)} />
    </>
  );
}
