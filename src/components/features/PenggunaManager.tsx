'use client';
// src/components/features/PenggunaManager.tsx
// UI Manajemen Akun Petugas & Pengguna (khusus ADMIN)

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Copy,
  Dices,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
} from 'lucide-react';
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
  const [showResetPw, setShowResetPw] = useState(false);

  // Filter & search state
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'ADMIN' | 'PETUGAS' | 'NASABAH'>('ALL');

  const roleCounts = useMemo(() => {
    const counts = { ALL: users.length, ADMIN: 0, PETUGAS: 0, NASABAH: 0 };
    for (const u of users) {
      counts[u.role] += 1;
    }
    return counts;
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.nama.toLowerCase().includes(q) ||
        (u.email?.toLowerCase().includes(q) ?? false) ||
        (u.kodeNasabah?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [users, searchQuery, roleFilter]);

  const generateTempPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    const arr = new Uint8Array(8);
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
      globalThis.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    const generated = Array.from(arr, (b) => chars[b % chars.length]).join('');
    setResetPassword(generated);
    setShowResetPw(true);
  };

  const handleCopyResetPw = async () => {
    if (!resetPassword) return;
    try {
      await navigator.clipboard.writeText(resetPassword);
      toast.success('Kata sandi sementara disalin ke clipboard.');
    } catch {
      toast.error('Gagal menyalin. Silakan salin manual dari kolom input.');
    }
  };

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
            Atur akun Admin, Petugas Timbang, dan pantau status akun portal warga.
          </p>
        </div>
        <Button onClick={() => setOpenCreate(true)}>
          <Plus className="h-4 w-4" />
          <span>Tambah Petugas / Admin</span>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
          <CardTitle>Daftar Akun Terdaftar</CardTitle>
          <Badge variant="outline">
            Menampilkan {filteredUsers.length} dari {users.length} Akun
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Pencarian & Filter Role */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, username, email, atau W-XXX..."
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: 'ALL', label: 'Semua' },
                  { key: 'ADMIN', label: 'Admin' },
                  { key: 'PETUGAS', label: 'Petugas' },
                  { key: 'NASABAH', label: 'Warga' },
                ] as const
              ).map((tab) => {
                const active = roleFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setRoleFilter(tab.key)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {tab.label} ({roleCounts[tab.key]})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Card View (< md) */}
          <div className="space-y-3 md:hidden">
            {filteredUsers.length === 0 ? (
              <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
                Tidak ada akun yang cocok dengan filter.
              </div>
            ) : (
              filteredUsers.map((u) => (
                <div
                  key={u.id}
                  className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${
                    !u.aktif ? 'opacity-70' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-slate-900">{u.nama}</div>
                      <div className="mt-0.5 font-mono text-xs text-slate-600">
                        @{u.username}
                        {u.kodeNasabah ? ` • ${u.kodeNasabah}` : ''}
                      </div>
                      {u.email && (
                        <div className="mt-0.5 truncate text-xs text-muted-foreground">{u.email}</div>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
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
                      <Badge variant={u.aktif ? 'success' : 'destructive'}>
                        {u.aktif ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setResetTarget(u);
                        setResetPassword('');
                        setShowResetPw(false);
                      }}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Reset Sandi</span>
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
                            <span>Nonaktifkan</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>Aktifkan</span>
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block">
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
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    Tidak ada akun yang cocok dengan filter.
                  </TableCell>
                </TableRow>
              ) : (
              filteredUsers.map((u) => (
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
                          setShowResetPw(false);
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
              ))
              )}
            </TableBody>
          </Table>
          </div>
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
                    <SelectItem value="ADMIN">ADMIN (Pengelola)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-email">Email (Opsional)</Label>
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
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="r-pw">Kata Sandi Baru (min. 6 karakter)</Label>
                <button
                  type="button"
                  onClick={generateTempPassword}
                  className="inline-flex items-center gap-1 rounded text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <Dices className="h-3.5 w-3.5" />
                  <span>Buat Sandi Acak</span>
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Input
                    id="r-pw"
                    type={showResetPw ? 'text' : 'password'}
                    minLength={6}
                    className="pr-10 font-mono"
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPw((p) => !p)}
                    aria-label={showResetPw ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:bg-slate-100"
                  >
                    {showResetPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={!resetPassword}
                  onClick={handleCopyResetPw}
                  title="Salin kata sandi untuk dikirim via WhatsApp"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Salin sandi sementara lalu kirimkan ke pengguna (mis. via WhatsApp) agar dapat masuk kembali.
              </p>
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
