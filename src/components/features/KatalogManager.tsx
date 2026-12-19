'use client';
// src/components/features/KatalogManager.tsx
// CRUD Lengkap Katalog Harga Sampah & Pemantauan Stok Gudang (Edit/Tambah khusus ADMIN)

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Role } from '@prisma/client';
import { Pencil, Plus, Power } from 'lucide-react';
import { toast } from 'sonner';
import { formatAngka, formatRupiah } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export interface KatalogItem {
  id: number;
  kode: string;
  kategori: string;
  nama: string;
  hargaBeli: number;
  satuan: string;
  stokTersedia: number;
  deskripsi: string | null;
  aktif: boolean;
}

interface Props {
  items: KatalogItem[];
  role: Role;
}

export default function KatalogManager({ items, role }: Props) {
  const router = useRouter();
  const isAdmin = role === 'ADMIN';
  const [loading, setLoading] = useState(false);

  const [openForm, setOpenForm] = useState(false);
  const [editing, setEditing] = useState<KatalogItem | null>(null);
  const [kode, setKode] = useState('');
  const [kategori, setKategori] = useState('');
  const [nama, setNama] = useState('');
  const [hargaBeli, setHargaBeli] = useState('');
  const [satuan, setSatuan] = useState<'kg' | 'buah'>('kg');
  const [deskripsi, setDeskripsi] = useState('');

  const openCreate = () => {
    setEditing(null);
    setKode('');
    setKategori('');
    setNama('');
    setHargaBeli('');
    setSatuan('kg');
    setDeskripsi('');
    setOpenForm(true);
  };

  const openEdit = (k: KatalogItem) => {
    setEditing(k);
    setKode(k.kode);
    setKategori(k.kategori);
    setNama(k.nama);
    setHargaBeli(String(k.hargaBeli));
    setSatuan(k.satuan === 'buah' ? 'buah' : 'kg');
    setDeskripsi(k.deskripsi ?? '');
    setOpenForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = editing ? `/api/katalog/${editing.id}` : '/api/katalog';
      const method = editing ? 'PATCH' : 'POST';
      const payload = {
        ...(editing ? {} : { kode }),
        kategori,
        nama,
        hargaBeli: Number.parseInt(hargaBeli, 10),
        satuan,
        deskripsi,
      };
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal menyimpan katalog.');
        return;
      }
      toast.success(json.message || 'Katalog berhasil disimpan.');
      setOpenForm(false);
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAktif = async (k: KatalogItem) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/katalog/${k.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aktif: !k.aktif }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal mengubah status.');
        return;
      }
      toast.success(k.aktif ? `${k.nama} dinonaktifkan.` : `${k.nama} diaktifkan.`);
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {isAdmin && (
        <div className="mb-4 flex justify-end">
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            <span>Tambah Jenis Sampah</span>
          </Button>
        </div>
      )}

      {/* Mobile Card View (< md) */}
      <div className="space-y-3 md:hidden">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
            Tidak ada jenis sampah yang cocok.
          </div>
        ) : (
          items.map((k) => (
            <div
              key={k.id}
              className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${
                !k.aktif ? 'opacity-60' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-slate-500">{k.kode}</span>
                    <Badge variant="success">{k.kategori}</Badge>
                    {!k.aktif && <Badge variant="destructive">Nonaktif</Badge>}
                  </div>
                  <div className="mt-1 text-sm font-bold text-slate-900">{k.nama}</div>
                  {k.deskripsi && (
                    <p className="mt-0.5 text-xs text-muted-foreground">{k.deskripsi}</p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-extrabold text-emerald-700">
                    {formatRupiah(k.hargaBeli)}
                  </div>
                  <div className="text-[11px] text-muted-foreground">per {k.satuan}</div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                <Badge variant={k.stokTersedia > 0 ? 'info' : 'outline'}>
                  Stok: {formatAngka(k.stokTersedia, 2)} {k.satuan}
                </Badge>
                {isAdmin && (
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => openEdit(k)}>
                      <Pencil className="h-3.5 w-3.5 text-sky-700" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      size="sm"
                      variant={k.aktif ? 'destructive' : 'secondary'}
                      disabled={loading}
                      onClick={() => handleToggleAktif(k)}
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>{k.aktif ? 'Nonaktif' : 'Aktifkan'}</span>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block">
      <Table wrapperLabel="Daftar katalog harga sampah">
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">No</TableHead>
            <TableHead>Kode</TableHead>
            <TableHead>Kategori</TableHead>
            <TableHead>Jenis Sampah</TableHead>
            <TableHead>Harga Standar (BSI)</TableHead>
            <TableHead>Stok Gudang</TableHead>
            {isAdmin && <TableHead className="text-right">Aksi</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={isAdmin ? 7 : 6} className="py-10 text-center text-muted-foreground">
                Tidak ada jenis sampah yang cocok.
              </TableCell>
            </TableRow>
          ) : (
            items.map((k, idx) => (
              <TableRow key={k.id} className={!k.aktif ? 'opacity-55' : undefined}>
                <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                <TableCell className="font-mono text-xs text-slate-600">{k.kode}</TableCell>
                <TableCell>
                  <Badge variant="success">{k.kategori}</Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <span>{k.nama}</span>
                    {!k.aktif && <Badge variant="destructive">Nonaktif</Badge>}
                  </div>
                  {k.deskripsi && (
                    <div className="max-w-xs truncate text-xs text-muted-foreground" title={k.deskripsi}>
                      {k.deskripsi}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <span className="font-bold text-emerald-700">{formatRupiah(k.hargaBeli)}</span>
                  <span className="text-xs text-muted-foreground">/{k.satuan}</span>
                </TableCell>
                <TableCell>
                  <Badge variant={k.stokTersedia > 0 ? 'info' : 'outline'}>
                    {formatAngka(k.stokTersedia, 2)} {k.satuan}
                  </Badge>
                </TableCell>
                {isAdmin && (
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button size="icon" variant="ghost" title="Edit harga & detail" onClick={() => openEdit(k)}>
                        <Pencil className="h-4 w-4 text-sky-700" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        title={k.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                        disabled={loading}
                        onClick={() => handleToggleAktif(k)}
                      >
                        <Power
                          className={`h-4 w-4 ${k.aktif ? 'text-rose-600' : 'text-emerald-700'}`}
                        />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>

      {/* Dialog Tambah / Edit Katalog */}
      <Dialog open={openForm} onOpenChange={setOpenForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit Jenis Sampah (${editing.kode})` : 'Tambah Jenis Sampah Baru'}
            </DialogTitle>
            <DialogDescription>
              Perubahan harga hanya berlaku untuk transaksi baru; nota lama tetap menyimpan snapshot harga lama.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="k-kode">Kode *</Label>
                <Input
                  id="k-kode"
                  value={kode}
                  disabled={Boolean(editing)}
                  onChange={(e) => setKode(e.target.value.toUpperCase())}
                  placeholder="KRT-09"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-satuan">Satuan *</Label>
                <Select value={satuan} onValueChange={(v) => setSatuan(v as 'kg' | 'buah')}>
                  <SelectTrigger id="k-satuan">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="kg">Kilogram (kg)</SelectItem>
                    <SelectItem value="buah">Satuan / Buah (buah)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="k-kat">Kategori *</Label>
              <Input
                id="k-kat"
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                placeholder="Contoh: KERTAS, PLASTIK 1 (PET), BESI"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="k-nama">Nama Jenis Sampah *</Label>
              <Input
                id="k-nama"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Kardus Bagus"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="k-hb">Harga Standar BSI (Rp/{satuan}) *</Label>
              <Input
                id="k-hb"
                type="number"
                min={1}
                value={hargaBeli}
                onChange={(e) => setHargaBeli(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="k-desc">Deskripsi / Kriteria Pemilahan</Label>
              <Input
                id="k-desc"
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Kondisi kering, bersih, tanpa label..."
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenForm(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Menyimpan...' : 'Simpan Katalog'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
