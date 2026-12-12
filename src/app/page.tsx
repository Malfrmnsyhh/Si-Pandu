// src/app/page.tsx
// Landing Page Publik Si Pandu — Hero, Tata Cara 3 Langkah, Katalog Harga Live, & CTA Daftar/Masuk

import Link from 'next/link';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Leaf,
  LogIn,
  MapPin,
  PackageCheck,
  Recycle,
  Scale,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/rbac';
import { formatAngka } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import PublicKatalogShowcase from '@/components/features/PublicKatalogShowcase';

export const dynamic = 'force-dynamic';

async function getLandingData() {
  try {
    const [katalog, totalWarga, aggSampah] = await Promise.all([
      prisma.kategoriSampah.findMany({
        where: { aktif: true },
        orderBy: [{ kategori: 'asc' }, { nama: 'asc' }],
        select: {
          id: true,
          kode: true,
          kategori: true,
          nama: true,
          hargaBeli: true,
          satuan: true,
          deskripsi: true,
        },
      }),
      prisma.nasabah.count({ where: { aktif: true } }),
      prisma.nasabah.aggregate({
        _sum: { totalSampahKg: true },
        where: { aktif: true },
      }),
    ]);

    return {
      katalog,
      totalWarga,
      totalKg: aggSampah._sum.totalSampahKg ?? 0,
    };
  } catch {
    return { katalog: [], totalWarga: 0, totalKg: 0 };
  }
}

export default async function LandingPage() {
  const [user, data] = await Promise.all([getSessionUser(), getLandingData()]);
  const dashboardHref = user?.role === 'NASABAH' ? '/portal' : '/dashboard';

  const steps = [
    {
      num: '01',
      icon: UserPlus,
      title: 'Daftar & Verifikasi Email',
      desc: 'Warga mendaftar mandiri lewat tombol Daftar dan memverifikasi kode OTP 6 digit untuk memperoleh Kode Warga (W-XXX).',
    },
    {
      num: '02',
      icon: PackageCheck,
      title: 'Pilah Sampah di Rumah',
      desc: 'Pisahkan kardus, botol plastik bersih, besi, atau minyak jelantah sesuai panduan katalog harga agar nilai tukarnya optimal.',
    },
    {
      num: '03',
      icon: Scale,
      title: 'Timbang & Jadi Saldo',
      desc: 'Bawa sampah ke Sekretariat PKK pada hari penimbangan. Petugas menimbang, mencetak 1 nota resmi, dan saldo langsung bertambah.',
    },
    {
      num: '04',
      icon: Wallet,
      title: 'Pantau & Cairkan Tunai',
      desc: 'Cek saldo dan riwayat setoran kapan saja lewat Portal Warga di HP, lalu cairkan secara tunai di Sekretariat PKK saat dibutuhkan.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Public Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
              <Recycle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-base font-extrabold leading-none tracking-tight text-slate-900">
                SI PANDU
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-emerald-700">
                Bank Sampah &amp; Kas PKK
              </div>
            </div>
          </Link>

          <nav aria-label="Navigasi beranda" className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
            <a href="#tata-cara" className="hover:text-emerald-700">
              Tata Cara
            </a>
            <a href="#katalog" className="hover:text-emerald-700">
              Daftar Harga
            </a>
            <a href="#jadwal" className="hover:text-emerald-700">
              Jadwal &amp; Lokasi
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <Button asChild size="sm">
                <Link href={dashboardHref}>
                  <span>{user.role === 'NASABAH' ? 'Buka Portal Warga' : 'Buka Dashboard'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="outline" size="sm">
                  <Link href="/login">
                    <LogIn className="h-4 w-4" />
                    <span>Masuk</span>
                  </Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/register">
                    <UserPlus className="h-4 w-4" />
                    <span className="hidden sm:inline">Daftar Warga</span>
                    <span className="sm:hidden">Daftar</span>
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-700 py-16 text-white sm:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-900/50 px-3.5 py-1.5 text-xs font-semibold text-emerald-100">
                <Leaf className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                <span>Simpanan Terpadu Warga PKK RT/RW</span>
              </div>

              <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Ubah Sampah Terpilah Menjadi{' '}
                <span className="text-amber-300">Tabungan Berharga</span> untuk Warga
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
                <strong>Si Pandu</strong> membantu pengurus PKK dan warga mencatat penimbangan
                sampah secara transparan, akurat, dan praktis. Cek saldo tabungan dan daftar harga
                terbaru langsung dari ponsel Anda.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                {user ? (
                  <Button asChild size="lg" variant="warning" className="font-bold">
                    <Link href={dashboardHref}>
                      <span>
                        {user.role === 'NASABAH'
                          ? 'Lihat Saldo di Portal Warga'
                          : 'Masuk ke Dashboard Pengurus'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild size="lg" variant="warning" className="font-bold">
                      <Link href="/register">
                        <UserPlus className="h-4 w-4" />
                        <span>Daftar Akun Warga Gratis</span>
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="lg"
                      variant="outline"
                      className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                    >
                      <Link href="/login">
                        <LogIn className="h-4 w-4" />
                        <span>Masuk ke Akun</span>
                      </Link>
                    </Button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-emerald-100/85">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Harga transparan standar BSI
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Struk resmi 1 nota multi-item
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Cair tunai tanpa potongan
                </span>
              </div>
            </div>

            {/* Live Impact Summary Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                  Ringkasan Bank Sampah Saat Ini
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/10 p-4">
                    <Users className="h-5 w-5 text-amber-300" />
                    <div className="mt-2 text-2xl font-extrabold">{data.totalWarga}</div>
                    <div className="text-xs text-emerald-100/85">Warga Nasabah Aktif</div>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <Scale className="h-5 w-5 text-emerald-300" />
                    <div className="mt-2 text-2xl font-extrabold">
                      {formatAngka(data.totalKg, 1)} Kg
                    </div>
                    <div className="text-xs text-emerald-100/85">Sampah Terkumpul</div>
                  </div>
                  <div className="col-span-2 flex items-center justify-between rounded-2xl bg-white p-4 text-slate-900">
                    <div>
                      <div className="text-xs font-bold uppercase text-emerald-700">
                        Jenis Sampah Diterima
                      </div>
                      <div className="mt-0.5 text-xl font-extrabold">
                        {data.katalog.length} Jenis Sampah
                      </div>
                      <div className="text-xs text-slate-500">
                        Kertas, Plastik PET/PP, Logam, Kaca, Jelantah, dll.
                      </div>
                    </div>
                    <a
                      href="#katalog"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                      aria-label="Lihat daftar harga sampah"
                    >
                      <ArrowRight className="h-5 w-5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tata Cara Menabung Sampah */}
        <section id="tata-cara" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="success" className="mb-2">
              Alur Sederhana
            </Badge>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Cara Menabung Sampah di Si Pandu
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Cukup 4 langkah mudah untuk mengubah sampah rumah tangga menjadi saldo tabungan warga.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.num}
                  className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-lg font-extrabold text-emerald-700/35">
                      {s.num}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Katalog Harga Sampah Publik (Live dari Database) */}
        <section id="katalog" className="border-y border-slate-200 bg-slate-100/70 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Badge variant="info" className="mb-2">
                  Harga Transparan &amp; Live
                </Badge>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Daftar Harga Beli Sampah Warga
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Referensi Bank Sampah Induk (BSI) Surabaya. Pastikan sampah dalam kondisi bersih
                  dan terpilah untuk harga terbaik.
                </p>
              </div>
              {!user && (
                <Button asChild variant="outline">
                  <Link href="/register">
                    <span>Daftar &amp; Mulai Menabung</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>

            <PublicKatalogShowcase items={data.katalog} />
          </div>
        </section>

        {/* Info Jadwal, Lokasi & Keamanan */}
        <section id="jadwal" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <CalendarClock className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-3 text-base font-bold text-slate-900">Jadwal Penimbangan</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Setiap hari <strong>Minggu, pukul 08.00 – 11.00 WIB</strong> (atau sesuai pengumuman
                grup PKK RT/RW setempat).
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <MapPin className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-3 text-base font-bold text-slate-900">Lokasi Sekretariat</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                <strong>Balai Warga / Sekretariat PKK RT/RW</strong>. Pencairan tabungan tunai juga
                dilayani langsung di lokasi oleh Bendahara PKK.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <ShieldCheck className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-3 text-base font-bold text-slate-900">Transparan &amp; Aman</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Setiap setoran memiliki nomor nota &amp; struk resmi. Akun warga dilindungi kata
                sandi terenkripsi dan verifikasi OTP Email.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <Recycle className="h-4 w-4 text-emerald-700" />
            <span>Si Pandu PKK — Simpanan Terpadu Bank Sampah Warga</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-emerald-700 hover:underline">
              Masuk
            </Link>
            <Link href="/register" className="hover:text-emerald-700 hover:underline">
              Daftar Warga
            </Link>
            <Link href="/lupa-password" className="hover:text-emerald-700 hover:underline">
              Lupa Sandi
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
