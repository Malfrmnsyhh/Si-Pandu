'use client';
// src/components/features/ProfilAccountPanel.tsx
// Panel reusable untuk kelola alamat email & ubah kata sandi (dipakai di /profil & /portal)

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { KeyRound, Mail, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props {
  user: {
    username: string;
    nama: string;
    email: string | null;
    role: string;
  };
}

export default function ProfilAccountPanel({ user }: Props) {
  const router = useRouter();
  const { update } = useSession();

  // Ubah Email
  const [newEmail, setNewEmail] = useState(user.email ?? '');
  const [emailLoading, setEmailLoading] = useState(false);

  // Ganti Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailLoading(true);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal memperbarui alamat email.');
        return;
      }
      await update({
        email: json.data?.email ?? null,
      });
      toast.success(json.message || 'Alamat email berhasil diperbarui.');
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan saat memperbarui email.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setPwLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal mengubah kata sandi.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success(json.message || 'Kata sandi berhasil diperbarui.');
    } catch {
      toast.error('Kesalahan jaringan.');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Kartu Informasi Akun & Email */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-emerald-700" />
            Informasi Akun &amp; Email
          </CardTitle>
          <CardDescription>
            Username: <code className="font-semibold text-slate-900">{user.username}</code> • Role:{' '}
            <strong>{user.role}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleUpdateEmail} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="profil-email">Alamat Email (Opsional)</Label>
              <Input
                id="profil-email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com (opsional)"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Email dapat digunakan sebagai alternatif username saat masuk ke Si Pandu.
              </p>
            </div>
            <Button type="submit" variant="outline" disabled={emailLoading} className="w-full">
              <Save className="h-4 w-4" />
              <span>{emailLoading ? 'Menyimpan...' : 'Simpan Perubahan Email'}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Kartu Ganti Password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-emerald-700" />
            Ubah Kata Sandi
          </CardTitle>
          <CardDescription>
            Gunakan kata sandi minimal 6 karakter yang tidak mudah ditebak.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="cur-pw">Kata Sandi Saat Ini</Label>
              <Input
                id="cur-pw"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-pw">Kata Sandi Baru</Label>
              <Input
                id="new-pw"
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="conf-pw">Konfirmasi Kata Sandi Baru</Label>
              <Input
                id="conf-pw"
                type="password"
                autoComplete="new-password"
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={pwLoading} className="w-full">
              {pwLoading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
