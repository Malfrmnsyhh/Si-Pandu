'use client';
// src/app/register/page.tsx
// Halaman Pendaftaran Mandiri Warga (1 Langkah: Data Warga -> Langsung Aktif & Auto Login Portal)

import { useState } from 'react';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Eye, EyeOff, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { SiPanduLogo } from '@/components/brand/SiPanduLogo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [noHp, setNoHp] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (nama.trim().length < 3) {
      setErrorMsg('Nama lengkap minimal 3 karakter.');
      return;
    }
    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username.trim())) {
      setErrorMsg('Username 3–32 karakter (hanya huruf, angka, titik, garis bawah, atau strip).');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const normalizedUsername = username.trim().toLowerCase();
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: nama.trim(),
          username: normalizedUsername,
          email: email.trim().toLowerCase(),
          noHp: noHp.trim(),
          rt: rt.trim(),
          rw: rw.trim(),
          password,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Pendaftaran gagal. Periksa kembali data Anda.');
        return;
      }

      toast.success(json.message || 'Pendaftaran berhasil! Mengarahkan ke Portal Warga...');

      // Auto-login langsung ke Portal Warga
      const loginRes = await signIn('credentials', {
        username: normalizedUsername,
        password,
        redirect: false,
      });

      if (loginRes?.error) {
        router.push('/login');
      } else {
        router.push('/portal');
        router.refresh();
      }
    } catch {
      setErrorMsg('Gagal menghubungi server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-baltic-blue-100 via-baltic-blue-300 to-tropical-teal-300 p-4 py-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-tropical-teal-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-light-green-500/20 blur-3xl"
      />
      <Card className="relative z-10 w-full max-w-lg rounded-3xl border border-white/20 bg-white/95 shadow-2xl backdrop-blur">
        <CardHeader className="space-y-2.5 pb-4 text-center">
          <div className="mx-auto flex justify-center">
            <Link
              href="/"
              className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tropical-teal-500"
            >
              <SiPanduLogo variant="full" size="md" />
            </Link>
          </div>
          <CardTitle className="text-xl font-extrabold text-baltic-blue-100">
            Pendaftaran Akun Warga Si Pandu
          </CardTitle>
          <CardDescription className="text-baltic-blue-300">
            Daftar mandiri untuk mendapatkan Kode Warga (W-XXX) dan langsung mengakses Portal
            Tabungan Sampah.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="reg-nama">
                Nama Lengkap <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="reg-nama"
                type="text"
                autoComplete="name"
                placeholder="Contoh: Ibu Kartini Wulandari"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-username">
                  Username <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="reg-username"
                  type="text"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Contoh: kartini01"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Email (Opsional)</Label>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="warga@email.com (opsional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="reg-hp">No. WhatsApp</Label>
                <Input
                  id="reg-hp"
                  type="tel"
                  autoComplete="tel"
                  placeholder="0812-3456-7890"
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-rt">RT</Label>
                <Input
                  id="reg-rt"
                  placeholder="02"
                  value={rt}
                  onChange={(e) => setRt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-rw">RW</Label>
                <Input
                  id="reg-rw"
                  placeholder="03"
                  value={rw}
                  onChange={(e) => setRw(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-pw">
                  Kata Sandi <span className="text-rose-600">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="reg-pw"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={6}
                    placeholder="Minimal 6 karakter"
                    className="pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:bg-slate-100"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-pw2">
                  Konfirmasi Sandi <span className="text-rose-600">*</span>
                </Label>
                <Input
                  id="reg-pw2"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={6}
                  placeholder="Ulangi kata sandi"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="h-11 w-full font-bold">
              <UserPlus className="h-4 w-4" />
              <span>{loading ? 'Mendaftarkan Akun...' : 'Daftar & Masuk ke Portal'}</span>
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-slate-600">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-emerald-700">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Beranda</span>
            </Link>
            <span>
              Sudah punya akun?{' '}
              <Link href="/login" className="font-bold text-emerald-700 hover:underline">
                Masuk di sini
              </Link>
            </span>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
