'use client';
// src/app/verifikasi/page.tsx
// Halaman Verifikasi / Aktivasi Email via OTP 6 digit untuk pengguna yang sudah login

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, MailCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function VerifikasiPage() {
  const router = useRouter();
  const { data: session, update } = useSession();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (session?.user?.email && !email) {
      setEmail(session.user.email);
    }
  }, [session?.user?.email, email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    if (!email.trim()) {
      setErrorMsg('Masukkan alamat email aktif Anda.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose: 'AKTIVASI', newEmail: email.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Gagal mengirim OTP.');
        return;
      }
      setOtpSent(true);
      setDevCode(json.data?.devCode ?? null);
      setCooldown(60);
      toast.success(json.message || 'Kode OTP terkirim.');
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!/^\d{6}$/.test(code.trim())) {
      setErrorMsg('Kode OTP harus 6 digit angka.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose: 'AKTIVASI', code: code.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Verifikasi gagal.');
        return;
      }
      await update({
        email: json.data?.email,
        emailVerifiedAt: json.data?.emailVerifiedAt,
      });
      toast.success(json.message || 'Email berhasil diverifikasi!');
      const dest = session?.user?.role === 'NASABAH' ? '/portal' : '/dashboard';
      router.push(dest);
      router.refresh();
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  };

  const backHref = session?.user?.role === 'NASABAH' ? '/portal' : '/dashboard';

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
            <MailCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl">Verifikasi Email Akun</CardTitle>
          <CardDescription>
            Pastikan alamat email Anda terverifikasi agar dapat menggunakan fitur reset kata sandi OTP.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {errorMsg && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
              {errorMsg}
            </div>
          )}

          {devCode && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <strong>Mode Dev (Console):</strong> Kode OTP:{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm font-bold">
                {devCode}
              </code>
            </div>
          )}

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="verif-email">Alamat Email</Label>
                <Input
                  id="verif-email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? 'Mengirim...' : 'Kirim Kode OTP 6 Digit'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                Kode dikirim ke <strong>{email}</strong>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="verif-otp">Masukkan Kode OTP (6 Digit)</Label>
                <Input
                  id="verif-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  className="h-12 text-center font-mono text-xl font-bold tracking-[0.4em]"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full">
                <CheckCircle2 className="h-4 w-4" />
                <span>{loading ? 'Memverifikasi...' : 'Verifikasi Sekarang'}</span>
              </Button>
              <div className="flex justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="text-slate-600 hover:underline"
                >
                  Ganti email
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={() => handleSendOtp()}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{cooldown > 0 ? `Kirim ulang (${cooldown}d)` : 'Kirim ulang OTP'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="border-t pt-3 text-center">
            <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-emerald-700">
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
