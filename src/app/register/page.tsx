'use client';
// src/app/register/page.tsx
// Halaman Pendaftaran Mandiri Warga (2 Langkah: Data Warga -> Verifikasi OTP Email 6 Digit -> Auto Login Portal)

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  MailCheck,
  Recycle,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Step 1 fields
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [noHp, setNoHp] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Step 2 OTP state
  const [kodeNasabah, setKodeNasabah] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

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
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nama: nama.trim(),
          username: username.trim().toLowerCase(),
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

      setKodeNasabah(json.data?.kodeNasabah ?? '');
      setDevCode(json.data?.devCode ?? null);
      setStep('otp');
      setCooldown(60);
      toast.success(json.message || 'Kode OTP 6 digit telah dikirim ke email Anda.');
    } catch {
      setErrorMsg('Gagal menghubungi server. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/register/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Gagal mengirim ulang OTP.');
        return;
      }
      setDevCode(json.data?.devCode ?? null);
      setCooldown(60);
      toast.success(json.message || 'Kode OTP baru telah dikirim.');
    } catch {
      setErrorMsg('Kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMsg('Kode OTP harus tepat 6 digit angka.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: otpCode.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Verifikasi OTP gagal.');
        return;
      }

      toast.success(json.message || 'Akun berhasil diaktifkan!');

      // Auto-login langsung ke Portal Warga
      const loginRes = await signIn('credentials', {
        username: username.trim().toLowerCase(),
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
      setErrorMsg('Kesalahan jaringan saat memverifikasi OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-700 p-4 py-8">
      <Card className="w-full max-w-lg border-0 shadow-2xl">
        <CardHeader className="space-y-2 pb-4 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
            {step === 'form' ? (
              <Recycle className="h-8 w-8" aria-hidden="true" />
            ) : (
              <MailCheck className="h-8 w-8" aria-hidden="true" />
            )}
          </div>
          <CardTitle className="text-xl font-extrabold text-slate-900">
            {step === 'form' ? 'Pendaftaran Akun Warga Si Pandu' : 'Verifikasi Email (OTP 6 Digit)'}
          </CardTitle>
          <CardDescription>
            {step === 'form'
              ? 'Daftar mandiri untuk mendapatkan Kode Warga (W-XXX) dan akses Portal Tabungan Sampah.'
              : `Masukkan kode 6 digit yang dikirim ke ${email} untuk mengaktifkan akun Anda.`}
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

          {step === 'form' ? (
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
                  <Label htmlFor="reg-email">
                    Email Aktif (untuk OTP) <span className="text-rose-600">*</span>
                  </Label>
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="warga@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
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
                <span>{loading ? 'Mengirim Kode OTP...' : 'Daftar & Kirim OTP Email'}</span>
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {kodeNasabah && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center text-xs text-emerald-900">
                  Calon Kode Warga Anda:{' '}
                  <strong className="font-mono text-sm">{kodeNasabah}</strong> (aktif setelah OTP
                  terverifikasi)
                </div>
              )}

              {devCode && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <strong>Mode Dev (Console Fallback):</strong> Kode OTP:{' '}
                  <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm font-bold">
                    {devCode}
                  </code>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="reg-otp">Masukkan Kode OTP (6 Digit)</Label>
                <Input
                  id="reg-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={6}
                  pattern="\d{6}"
                  placeholder="000000"
                  className="h-12 text-center font-mono text-xl font-bold tracking-[0.4em]"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
              </div>

              <Button type="submit" disabled={loading} className="h-11 w-full font-bold">
                <CheckCircle2 className="h-4 w-4" />
                <span>{loading ? 'Memverifikasi...' : 'Verifikasi & Masuk ke Portal'}</span>
              </Button>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="text-slate-600 hover:underline"
                >
                  Ubah data pendaftaran
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={handleResendOtp}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{cooldown > 0 ? `Kirim ulang (${cooldown}d)` : 'Kirim ulang OTP'}</span>
                </button>
              </div>
            </form>
          )}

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
