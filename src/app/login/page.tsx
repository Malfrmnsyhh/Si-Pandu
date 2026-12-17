'use client';
// src/app/login/page.tsx
// Halaman Login 1 Pintu (Admin, Petugas, Nasabah) — Tailwind + shadcn/ui

import { useState } from 'react';
import Link from 'next/link';
import { getSession, signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  MessageCircle,
  User as UserIcon,
} from 'lucide-react';
import { SiPanduLogo } from '@/components/brand/SiPanduLogo';
import { buildAdminWaHref } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const LoginSchema = z.object({
  username: z.string().trim().min(1, 'Username atau email tidak boleh kosong'),
  password: z.string().min(1, 'Kata sandi tidak boleh kosong'),
});

type LoginForm = z.infer<typeof LoginSchema>;

const adminWaResetHref = buildAdminWaHref(
  'Halo Admin Si Pandu, saya lupa kata sandi akun saya dan mohon bantuan untuk reset kata sandi.'
);

export default function LoginPage() {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(LoginSchema),
    mode: 'onBlur',
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const result = await signIn('credentials', {
        username: data.username,
        password: data.password,
        redirect: false,
      });

      if (result?.error) {
        setErrorMsg(
          'Username/email atau kata sandi tidak sesuai, atau akun sedang dinonaktifkan.'
        );
      } else {
        const session = await getSession();
        const dest = session?.user?.role === 'NASABAH' ? '/portal' : '/dashboard';
        router.push(dest);
        router.refresh();
      }
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-baltic-blue-100 via-baltic-blue-300 to-tropical-teal-300 p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-tropical-teal-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-light-green-500/20 blur-3xl"
      />
      <Card className="relative z-10 w-full max-w-md rounded-3xl border border-white/20 bg-white/95 shadow-2xl backdrop-blur">
        <CardHeader className="space-y-3 pb-4 text-center">
          <div className="mx-auto flex justify-center">
            <Link
              href="/"
              className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tropical-teal-500"
            >
              <SiPanduLogo variant="full" size="md" />
            </Link>
          </div>
          <div className="space-y-1">
            <CardTitle className="text-2xl font-extrabold tracking-tight text-baltic-blue-100">
              Masuk ke Si Pandu
            </CardTitle>
            <CardDescription className="text-sm text-baltic-blue-300">
              Portal Terpadu Admin, Petugas Timbang, &amp; Warga Nasabah
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {errorMsg && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="username">
                Username atau Email <span className="text-rose-600" aria-hidden="true">*</span>
              </Label>
              <div className="relative">
                <UserIcon
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="username"
                  type="text"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  placeholder="Contoh: admin, petugas1, atau w-001"
                  className="h-11 pl-10 text-base sm:text-sm"
                  aria-invalid={errors.username ? 'true' : undefined}
                  aria-describedby={errors.username ? 'username-error' : undefined}
                  {...register('username')}
                />
              </div>
              {errors.username && (
                <p id="username-error" className="text-xs font-medium text-rose-600">
                  {errors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">
                  Kata Sandi <span className="text-rose-600" aria-hidden="true">*</span>
                </Label>
                <a
                  href={adminWaResetHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded text-xs font-semibold text-emerald-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lupa kata sandi? Hubungi Admin</span>
                </a>
              </div>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  placeholder="Masukkan kata sandi"
                  className="h-11 pl-10 pr-11 text-base sm:text-sm"
                  aria-invalid={errors.password ? 'true' : undefined}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="text-xs font-medium text-rose-600">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button type="submit" disabled={loading} className="h-11 w-full text-sm font-bold">
              {loading ? (
                <span>Memverifikasi...</span>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Masuk ke Si Pandu</span>
                </>
              )}
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-slate-600">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-emerald-700">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Beranda</span>
            </Link>
            <span>
              Warga baru?{' '}
              <Link href="/register" className="font-bold text-emerald-700 hover:underline">
                Daftar Akun
              </Link>
            </span>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
