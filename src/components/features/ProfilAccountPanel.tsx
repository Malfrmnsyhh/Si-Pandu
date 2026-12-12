'use client';
// src/components/features/ProfilAccountPanel.tsx
// Panel reusable untuk ganti password & verifikasi/ubah email via OTP (dipakai di /profil & /portal)

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, KeyRound, Mail, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Props {
  user: {
    username: string;
    nama: string;
    email: string | null;
    emailVerifiedAt: string | null;
    role: string;
  };
}

export default function ProfilAccountPanel({ user }: Props) {
  const router = useRouter();
  const { update } = useSession();

  // Ubah / Verifikasi Email OTP
  const [newEmail, setNewEmail] = useState(user.email ?? '');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [emailLoading, setEmailLoading] = useState(false);

  // Ganti Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((p) => (p <= 1 ? 0 : p - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleRequestEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) {
      toast.error('Masukkan alamat email terlebih dahulu.');
      return;
    }

    const purpose = user.email && newEmail.trim().toLowerCase() !== user.email.toLowerCase()
      ? 'UBAH_EMAIL'
      : 'AKTIVASI';

    setEmailLoading(true);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose, newEmail: newEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Gagal mengirim OTP.');
        return;
      }
      setOtpSent(true);
      setDevCode(json.data?.devCode ?? null);
      setCooldown(60);
      toast.success(json.message || 'Kode OTP terkirim ke email.');
    } catch {
      toast.error('Kesalahan jaringan saat mengirim OTP.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const purpose = user.email && newEmail.trim().toLowerCase() !== user.email.toLowerCase()
      ? 'UBAH_EMAIL'
      : 'AKTIVASI';

    setEmailLoading(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose, code: otpCode.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || 'Kode OTP tidak valid.');
        return;
      }
      await update({
        email: json.data?.email,
        emailVerifiedAt: json.data?.emailVerifiedAt,
      });
      setOtpSent(false);
      setOtpCode('');
      setDevCode(null);
      toast.success(json.message || 'Email berhasil diverifikasi.');
      router.refresh();
    } catch {
      toast.error('Kesalahan jaringan saat memverifikasi OTP.');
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
      {/* Kartu Email & Verifikasi OTP */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-emerald-700" />
              Email &amp; Verifikasi OTP
            </CardTitle>
            {user.emailVerifiedAt ? (
              <Badge variant="success" className="gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                Terverifikasi
              </Badge>
            ) : (
              <Badge variant="warning" className="gap-1">
                <ShieldAlert className="h-3.5 w-3.5" />
                Belum Verifikasi
              </Badge>
            )}
          </div>
          <CardDescription>
            Username: <code className="font-semibold text-slate-900">{user.username}</code> • Role:{' '}
            <strong>{user.role}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {devCode && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <strong>Mode Dev (Console):</strong> Kode OTP:{' '}
              <code className="font-mono text-sm font-bold">{devCode}</code>
            </div>
          )}

          <form onSubmit={handleRequestEmailOtp} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="profil-email">Alamat Email</Label>
              <Input
                id="profil-email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              variant="outline"
              disabled={emailLoading || cooldown > 0}
              className="w-full"
            >
              <RefreshCw className="h-4 w-4" />
              <span>
                {cooldown > 0
                  ? `Kirim Ulang OTP (${cooldown}d)`
                  : otpSent
                    ? 'Kirim Ulang Kode OTP'
                    : 'Kirim Kode OTP Verifikasi'}
              </span>
            </Button>
          </form>

          {otpSent && (
            <form onSubmit={handleVerifyEmailOtp} className="space-y-3 border-t pt-4">
              <div className="space-y-1.5">
                <Label htmlFor="profil-otp">Masukkan Kode OTP 6 Digit</Label>
                <Input
                  id="profil-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  className="text-center font-mono text-lg font-bold tracking-[0.35em]"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
              </div>
              <Button type="submit" disabled={emailLoading} className="w-full">
                <CheckCircle2 className="h-4 w-4" />
                <span>{emailLoading ? 'Memverifikasi...' : 'Konfirmasi Kode OTP'}</span>
              </Button>
            </form>
          )}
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
