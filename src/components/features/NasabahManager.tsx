'use client';
// src/components/features/NasabahManager.tsx
// CRUD Lengkap Nasabah (Tambah + Opsi Buat Akun Portal, Edit, Tarik Saldo, Nonaktifkan/Hapus)

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Role } from '@prisma/client';
import {
  Eye,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatAngka, formatNoHpWa, formatRupiah } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export interface NasabahRow {
  id: number;
  kodeNasabah: string;
  nama: string;
  nik: string | null;
  noHp: string | null;
  rt: string | null;
  rw: string | null;
  saldo: number;
  totalSampahKg: number;
  totalSampahUnit: number;
  aktif: boolean;
  usernameAkun: string | null;
  emailAkun: string | null;
}

interface Props {
  nasabahList: NasabahRow[];
  role: Role;
  offset: number;
}

export default function NasabahManager({ nasabahList, role, offset }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // Dialog Tambah / Edit
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<NasabahRow | null>(null);
  const [nama, setNama] = useState('');
  const [nik, setNik] = useState('');
  const [noHp, setNoHp] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [saldoAwal, setSaldoAwal] = useState('0');
  const [buatAkun, setBuatAkun] = useState(true);
  const [email, setEmail] = useState('');
  const [passwordAkun, setPasswordAkun] = useState('warga123');

  // Dialog Tarik Saldo
  const [tarikTarget, setTarikTarget] = useState<NasabahRow | null>(null);
  const [nominal, setNominal] = useState('');
  const [catatan, setCatatan] = useState('');

  // AlertDialog Hapus/Nonaktif
  const [deleteTarget, setDeleteTarget] = useState<NasabahRow | null>(null);

  const openCreate = () => {
    setEditing(null);
    setNama('');
    setNik('');
    setNoHp('');
    setRt('');
    setRw('');
    setSaldoAwal('0');
    setBuatAkun(true);
    setEmail('');
    setPasswordAkun('warga123');
    setFormOpen(true);
  };

  const openEdit = (n: NasabahRow) => {
    setEditing(n);
    setNama(n.nama);
    setNik(n.nik ?? '');
    setNoHp(n.noHp ?? '');
    setRt(n.rt ?? '');
    setRw(n.rw ?? '');
    setSaldoAwal('0');
    setBuatAkun(false);
    setEmail(n.emailAkun ?? '');
    setPasswordAkun('warga123');
    setFormOpen(true);
  };

  const handleSaveNasabah = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const url = editing ? `/api/nasabah/${editing.id}` : '/api/nasabah';
      const method = editing ? 'PATCH' : 'POST';
      const payload = editing
        ? {
            nama,
            nik,
            noHp,
            rt,
            rw,
            ...(!editing.usernameAkun && buatAkun ? { buatAkun: true, email, passwordAkun } : {}),
          }
        : {
            nama,
            nik,
            noHp,
            rt,
            rw,
            saldoAwal: Number.parseInt(saldoAwal || '0', 10) || 0,
            buatAkun,
            email: buatAkun ? email : '',
            passwordAkun: buatAkun ? passwordAkun : '',
          };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal menyimpan data warga.');
        return;
      }

      toast.success(json.message || 'Data warga berhasil disimpan.');
      setFormOpen(false);
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleTarikSaldo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tarikTarget) return;
    const nominalNum = Number.parseInt(nominal.replace(/\D/g, ''), 10);
    if (!nominalNum || nominalNum <= 0) {
      toast.error('Masukkan nominal penarikan yang valid.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/tabungan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nasabahId: tarikTarget.id,
          nominal: nominalNum,
          catatan,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Penarikan gagal.');
        return;
      }
      toast.success(json.message || 'Penarikan saldo berhasil dicatat.');
      setTarikTarget(null);
      setNominal('');
      setCatatan('');
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/nasabah/${deleteTarget.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal menghapus warga.');
        return;
      }
      toast.success(json.message || 'Berhasil diproses.');
      setDeleteTarget(null);
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleReactivate = async (n: NasabahRow) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nasabah/${n.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aktif: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal mengaktifkan kembali.');
        return;
      }
      toast.success(`Warga ${n.nama} diaktifkan kembali.`);
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const parsedNominal = Number.parseInt(nominal.replace(/\D/g, ''), 10) || 0;

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          <span>Tambah Warga Baru</span>
        </Button>
      </div>

      {/* Mobile Card View (< md) */}
      <div className="space-y-3 md:hidden">
        {nasabahList.length === 0 ? (
          <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
            Tidak ada data warga yang cocok.
          </div>
        ) : (
          nasabahList.map((n) => (
            <div
              key={n.id}
              className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${
                !n.aktif ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {n.kodeNasabah}
                    </Badge>
                    {!n.aktif && <Badge variant="destructive">Nonaktif</Badge>}
                    {n.usernameAkun && (
                      <span className="text-[11px] font-medium text-emerald-700">
                        @{n.usernameAkun}
                      </span>
                    )}
                  </div>
                  <Link
                    href={`/nasabah/${n.id}`}
                    className="mt-1.5 block truncate text-base font-bold text-slate-900 hover:text-emerald-700"
                  >
                    {n.nama}
                  </Link>
                  {(n.rt || n.rw) && (
                    <div className="text-xs text-muted-foreground">
                      {[n.rt ? `RT ${n.rt}` : null, n.rw ? `RW ${n.rw}` : null]
                        .filter(Boolean)
                        .join(' / ')}
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] font-semibold uppercase text-muted-foreground">
                    Saldo
                  </div>
                  <div className="text-base font-extrabold text-emerald-700">
                    {formatRupiah(n.saldo)}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                <div className="text-slate-700">
                  Sampah: <strong>{formatAngka(n.totalSampahKg, 2)} Kg</strong>
                  {n.totalSampahUnit > 0 && ` • ${formatAngka(n.totalSampahUnit, 1)} buah`}
                </div>
                {n.noHp && (
                  <a
                    href={`https://wa.me/${formatNoHpWa(n.noHp)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>{n.noHp}</span>
                  </a>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                <Button asChild size="sm" variant="outline" className="flex-1">
                  <Link href={`/nasabah/${n.id}`}>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Detail</span>
                  </Link>
                </Button>
                {n.aktif && (
                  <Button
                    size="sm"
                    variant="default"
                    className="flex-1"
                    onClick={() => {
                      setTarikTarget(n);
                      setNominal('');
                      setCatatan('');
                    }}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Tarik</span>
                  </Button>
                )}
                <Button size="icon" variant="outline" title="Edit warga" onClick={() => openEdit(n)}>
                  <Pencil className="h-4 w-4 text-sky-700" />
                </Button>
                {role === 'ADMIN' &&
                  (n.aktif ? (
                    <Button
                      size="icon"
                      variant="outline"
                      title="Nonaktifkan / hapus"
                      onClick={() => setDeleteTarget(n)}
                    >
                      <Trash2 className="h-4 w-4 text-rose-600" />
                    </Button>
                  ) : (
                    <Button
                      size="icon"
                      variant="outline"
                      title="Aktifkan kembali"
                      disabled={loading}
                      onClick={() => handleReactivate(n)}
                    >
                      <UserCheck className="h-4 w-4 text-emerald-700" />
                    </Button>
                  ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block">
      <Table wrapperLabel="Daftar warga nasabah PKK">
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">No</TableHead>
            <TableHead>Kode &amp; Akun</TableHead>
            <TableHead>Nama &amp; Alamat</TableHead>
            <TableHead>No. WhatsApp</TableHead>
            <TableHead>Akumulasi Sampah</TableHead>
            <TableHead>Saldo Tabungan</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {nasabahList.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                Tidak ada data warga yang cocok.
              </TableCell>
            </TableRow>
          ) : (
            nasabahList.map((n, idx) => (
              <TableRow key={n.id} className={!n.aktif ? 'opacity-60' : undefined}>
                <TableCell className="text-muted-foreground">{offset + idx + 1}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="font-mono">
                      {n.kodeNasabah}
                    </Badge>
                    {!n.aktif && <Badge variant="destructive">Nonaktif</Badge>}
                  </div>
                  {n.usernameAkun && (
                    <div className="mt-1 text-[11px] text-emerald-700">
                      Portal: <code>{n.usernameAkun}</code>
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <Link
                    href={`/nasabah/${n.id}`}
                    className="font-bold text-slate-900 hover:text-emerald-700 hover:underline"
                  >
                    {n.nama}
                  </Link>
                  {(n.rt || n.rw) && (
                    <div className="text-xs text-muted-foreground">
                      {[n.rt ? `RT ${n.rt}` : null, n.rw ? `RW ${n.rw}` : null]
                        .filter(Boolean)
                        .join(' / ')}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  {n.noHp ? (
                    <a
                      href={`https://wa.me/${formatNoHpWa(n.noHp)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>{n.noHp}</span>
                    </a>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="font-semibold text-slate-900">
                    {formatAngka(n.totalSampahKg, 2)} Kg
                  </div>
                  {n.totalSampahUnit > 0 && (
                    <div className="text-xs text-muted-foreground">
                      + {formatAngka(n.totalSampahUnit, 1)} buah
                    </div>
                  )}
                </TableCell>
                <TableCell className="font-bold text-emerald-700">
                  {formatRupiah(n.saldo)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-1">
                    <Button asChild size="icon" variant="ghost" title="Lihat detail & riwayat">
                      <Link href={`/nasabah/${n.id}`}>
                        <Eye className="h-4 w-4 text-slate-600" />
                      </Link>
                    </Button>
                    {n.aktif && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Tarik saldo"
                        onClick={() => {
                          setTarikTarget(n);
                          setNominal('');
                          setCatatan('');
                        }}
                      >
                        <Wallet className="h-4 w-4 text-emerald-700" />
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" title="Edit warga" onClick={() => openEdit(n)}>
                      <Pencil className="h-4 w-4 text-sky-700" />
                    </Button>
                    {role === 'ADMIN' &&
                      (n.aktif ? (
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Nonaktifkan / hapus warga"
                          onClick={() => setDeleteTarget(n)}
                        >
                          <Trash2 className="h-4 w-4 text-rose-600" />
                        </Button>
                      ) : (
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Aktifkan kembali"
                          disabled={loading}
                          onClick={() => handleReactivate(n)}
                        >
                          <UserCheck className="h-4 w-4 text-emerald-700" />
                        </Button>
                      ))}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>

      {/* Dialog Tambah / Edit Warga */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? `Edit Warga (${editing.kodeNasabah})` : 'Pendaftaran Warga Baru'}</DialogTitle>
            <DialogDescription>
              {editing
                ? 'Perbarui data profil warga.'
                : 'Kode nasabah (W-XXX) akan dibuat otomatis tanpa bentrok.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveNasabah} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="n-nama">Nama Lengkap *</Label>
              <Input
                id="n-nama"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Ibu Siti Rahma"
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="n-nik">NIK / No. KTP</Label>
                <Input
                  id="n-nik"
                  inputMode="numeric"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  placeholder="Opsional (16 digit)"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="n-hp">No. WhatsApp</Label>
                <Input
                  id="n-hp"
                  type="tel"
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  placeholder="0812-3456-7890"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="n-rt">RT</Label>
                <Input id="n-rt" value={rt} onChange={(e) => setRt(e.target.value)} placeholder="03" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="n-rw">RW</Label>
                <Input id="n-rw" value={rw} onChange={(e) => setRw(e.target.value)} placeholder="05" />
              </div>
            </div>

            {!editing && (
              <div className="space-y-1.5">
                <Label htmlFor="n-saldo">Saldo Awal (Rp)</Label>
                <Input
                  id="n-saldo"
                  type="number"
                  min={0}
                  step={1}
                  value={saldoAwal}
                  onChange={(e) => setSaldoAwal(e.target.value)}
                />
              </div>
            )}

            {(!editing || !editing.usernameAkun) && (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      Buat Akun Portal Warga
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Username otomatis memakai kode warga (contoh: <code>w-004</code>)
                    </div>
                  </div>
                  <Switch checked={buatAkun} onCheckedChange={setBuatAkun} />
                </div>

                {buatAkun && (
                  <div className="grid gap-3 pt-1 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="n-email">Email Warga (OTP)</Label>
                      <Input
                        id="n-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="warga@email.com (opsional)"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="n-pw">Password Awal</Label>
                      <Input
                        id="n-pw"
                        type="text"
                        minLength={6}
                        value={passwordAkun}
                        onChange={(e) => setPasswordAkun(e.target.value)}
                        required={buatAkun}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Daftarkan Warga'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Tarik Saldo */}
      <Dialog open={Boolean(tarikTarget)} onOpenChange={(o) => !o && setTarikTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pencairan Saldo Tabungan</DialogTitle>
            <DialogDescription>
              Pencairan tunai fisik untuk <strong>{tarikTarget?.nama}</strong> ({tarikTarget?.kodeNasabah}).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleTarikSaldo} className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
              Saldo Tersedia:{' '}
              <strong className="text-emerald-800">{formatRupiah(tarikTarget?.saldo ?? 0)}</strong>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="t-nom">Nominal Pencairan (Rp) *</Label>
              <Input
                id="t-nom"
                type="number"
                min={1}
                max={tarikTarget?.saldo ?? undefined}
                placeholder="Contoh: 50000"
                value={nominal}
                onChange={(e) => setNominal(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="t-cat">Catatan (Opsional)</Label>
              <Input
                id="t-cat"
                placeholder="Misal: Keperluan rumah tangga / pencairan bulanan"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
              />
            </div>

            {tarikTarget && parsedNominal > 0 && (
              <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex justify-between">
                  <span>Saldo Sebelum:</span>
                  <strong>{formatRupiah(tarikTarget.saldo)}</strong>
                </div>
                <div className="flex justify-between text-rose-700">
                  <span>Dicairkan Tunai:</span>
                  <strong>- {formatRupiah(parsedNominal)}</strong>
                </div>
                <div className="flex justify-between border-t pt-1 text-sm font-bold text-emerald-700">
                  <span>Sisa Saldo:</span>
                  <span>{formatRupiah(tarikTarget.saldo - parsedNominal)}</span>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTarikTarget(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={loading || parsedNominal <= 0}>
                {loading ? 'Memproses...' : 'Cairkan Saldo'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Konfirmasi Nonaktif / Hapus */}
      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Nonaktifkan / Hapus Warga?</AlertDialogTitle>
            <AlertDialogDescription>
              Warga <strong>{deleteTarget?.nama}</strong> ({deleteTarget?.kodeNasabah}). Jika sudah
              memiliki riwayat setoran/penarikan atau saldo, data akan <strong>dinonaktifkan</strong>{' '}
              (bukan dihapus permanen) demi keutuhan pembukuan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Lanjutkan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
