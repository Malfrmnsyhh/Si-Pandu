'use client';
// src/components/features/PenggunaManager.tsx
// UI Manajemen Akun Petugas & Pengguna (khusus ADMIN)

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Plus, ShieldCheck, UserCheck, UserX } from 'lucide-react';
import { toast } from 'sonner';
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

export interface UserListItem {
  id: number;
  username: string;
  nama: string;
  email: string | null;
  emailVerifiedAt: string | null;
  role: 'ADMIN' | 'PETUGAS' | 'NASABAH';
  aktif: boolean;
  kodeNasabah: string | null;
}

interface Props {
  users: UserListItem[];
  currentUserId: number;
}

export default function PenggunaManager({ users, currentUserId }: Props) {
  const router = useRouter();
  const [openCreate, setOpenCreate] = useState(false);
  const [resetTarget, setResetTarget] = useState<UserListItem | null>(null);
  const [loading, setLoading] = useState(false);

  // Create form state
  const [username, setUsername] = useState('');
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'PETUGAS' | 'ADMIN'>('PETUGAS');

  // Reset password state
  const [resetPassword, setResetPassword] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, nama, email, password, role }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal membuat akun.');
        return;
      }
      toast.success(json.message || 'Akun berhasil dibuat.');
      setOpenCreate(false);
      setUsername('');
      setNama('');
      setEmail('');
      setPassword('');
      setRole('PETUGAS');
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAktif = async (u: UserListItem) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${u.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aktif: !u.aktif }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal mengubah status.');
        return;
      }
      toast.success(u.aktif ? `Akun ${u.username} dinonaktifkan.` : `Akun ${u.username} diaktifkan.`);
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${resetTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal mereset kata sandi.');
        return;
      }
      toast.success(`Kata sandi akun ${resetTarget.username} berhasil direset.`);
      setResetTarget(null);
      setResetPassword('');
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Kelola Pengguna &amp; Petugas
          </h1>
          <p className="text-sm text-muted-foreground">
            Atur akun Ketua PKK (Admin), Petugas Timbang, dan pantau status akun portal warga.
          </p>
        </div>
        <Button onClick={() => setOpenCreate(true)}>
          <Plus className="h-4 w-4" />
          <span>Tambah Petugas / Admin</span>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle>Daftar Akun Terdaftar</CardTitle>
          <Badge variant="outline">Total: {users.length} Akun</Badge>
        </CardHeader>
        <CardContent>
          <Table wrapperLabel="Daftar akun pengguna">
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-mono text-xs font-bold text-slate-800">
                    {u.username}
                    {u.kodeNasabah && (
                      <div className="font-sans text-[11px] font-normal text-muted-foreground">
                        Warga: {u.kodeNasabah}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-semibold text-slate-900">{u.nama}</TableCell>
                  <TableCell className="text-xs text-slate-600">
                    <div>{u.email || '-'}</div>
                    {u.email && (
                      <span
                        className={
                          u.emailVerifiedAt ? 'text-emerald-700 font-medium' : 'text-amber-700'
                        }
                      >
                        {u.emailVerifiedAt ? 'Terverifikasi' : 'Belum verifikasi'}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        u.role === 'ADMIN'
                          ? 'success'
                          : u.role === 'PETUGAS'
                            ? 'info'
                            : 'secondary'
                      }
                    >
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.aktif ? 'success' : 'destructive'}>
                      {u.aktif ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setResetTarget(u);
                          setResetPassword('');
                        }}
                        title="Reset kata sandi"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Reset Sandi</span>
                      </Button>
                      {u.id !== currentUserId && (
                        <Button
                          size="sm"
                          variant={u.aktif ? 'destructive' : 'secondary'}
                          disabled={loading}
                          onClick={() => handleToggleAktif(u)}
                        >
                          {u.aktif ? (
                            <>
                              <UserX className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Nonaktifkan</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Aktifkan</span>
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog Tambah Petugas */}
      <Dialog open={openCreate} onOpenChange={setOpenCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-700" />
              Tambah Akun Petugas / Admin
            </DialogTitle>
            <DialogDescription>
              Akun petugas dapat melayani pendaftaran warga, setor sampah, dan penarikan saldo.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="u-nama">Nama Lengkap *</Label>
              <Input
                id="u-nama"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Ibu Rina (Bendahara)"
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="u-username">Username *</Label>
                <Input
                  id="u-username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="petugas2"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-role">Role *</Label>
                <Select value={role} onValueChange={(v) => setRole(v as 'PETUGAS' | 'ADMIN')}>
                  <SelectTrigger id="u-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PETUGAS">PETUGAS</SelectItem>
                    <SelectItem value="ADMIN">ADMIN (Ketua PKK)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-email">Email (untuk OTP Reset Password)</Label>
              <Input
                id="u-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="petugas@email.com (opsional)"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-pw">Kata Sandi Awal * (min. 6 karakter)</Label>
              <Input
                id="u-pw"
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenCreate(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Menyimpan...' : 'Buat Akun'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Reset Password */}
      <Dialog open={Boolean(resetTarget)} onOpenChange={(o) => !o && setResetTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Kata Sandi — {resetTarget?.username}</DialogTitle>
            <DialogDescription>
              Tetapkan kata sandi sementara baru untuk <strong>{resetTarget?.nama}</strong>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetPw} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="r-pw">Kata Sandi Baru (min. 6 karakter)</Label>
              <Input
                id="r-pw"
                type="password"
                minLength={6}
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Menyimpan...' : 'Simpan Kata Sandi'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
