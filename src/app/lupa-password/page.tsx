'use client';
// src/app/lupa-password/page.tsx
// Reset Kata Sandi 2 Langkah menggunakan OTP Email 6 digit

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, KeyRound, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function LupaPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setErrorMsg('Masukkan username atau email akun Anda.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose: 'RESET_PASSWORD', identifier: identifier.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Gagal mengirim kode OTP.');
        return;
      }
      setDevCode(json.data?.devCode ?? null);
      setStep('reset');
      setCooldown(60);
      toast.success(json.message || 'Kode OTP telah dikirim ke email Anda.');
    } catch {
      setErrorMsg('Gagal menghubungi server. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!/^\d{6}$/.test(code.trim())) {
      setErrorMsg('Kode OTP harus tepat 6 digit angka.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          code: code.trim(),
          newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Gagal mereset kata sandi.');
        return;
      }
      toast.success(json.message || 'Kata sandi berhasil diperbarui.');
      router.push('/login');
    } catch {
      setErrorMsg('Gagal menghubungi server. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-700 p-4">
      <Card className="w-full max-w-md border-0 shadow-2xl">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
            <KeyRound className="h-7 w-7" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl font-extrabold text-slate-900">
            Reset Kata Sandi via Email OTP
          </CardTitle>
          <CardDescription>
            {step === 'request'
              ? 'Masukkan username atau email terdaftar untuk menerima kode OTP 6 digit.'
              : 'Masukkan kode OTP 6 digit yang dikirim ke email Anda beserta kata sandi baru.'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              aria-live="polite"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
            >
              {errorMsg}
            </div>
          )}

          {devCode && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <strong>Mode Dev (Console Fallback):</strong> Kode OTP Anda adalah{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm font-bold">
                {devCode}
              </code>
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="identifier">Username atau Alamat Email</Label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="identifier"
                    type="text"
                    autoComplete="username"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="Contoh: w-001 atau warga@email.com"
                    className="h-11 pl-10"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>
              </div>

              <Button type="submit" disabled={loading} className="h-11 w-full">
                {loading ? 'Mengirim OTP...' : 'Kirim Kode OTP ke Email'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="otp-code">Kode OTP (6 Digit)</Label>
                <Input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={6}
                  pattern="\d{6}"
                  placeholder="000000"
                  className="h-12 text-center font-mono text-xl font-bold tracking-[0.4em]"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-password">Kata Sandi Baru (min. 6 karakter)</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  className="h-11"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">Konfirmasi Kata Sandi Baru</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  className="h-11"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" disabled={loading} className="h-11 w-full">
                <CheckCircle2 className="h-4 w-4" />
                <span>{loading ? 'Memproses...' : 'Simpan Kata Sandi Baru'}</span>
              </Button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => setStep('request')}
                  className="text-slate-600 hover:text-slate-900 hover:underline"
                >
                  Ubah username/email
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={handleRequestOtp}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{cooldown > 0 ? `Kirim ulang (${cooldown}d)` : 'Kirim ulang OTP'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="border-t pt-3 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-700"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Halaman Login</span>
            </Link>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Kode OTP berlaku 10 menit dan hanya dapat dipakai 1 kali</span>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
