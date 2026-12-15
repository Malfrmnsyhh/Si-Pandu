# Progress Tracker — Si Pandu v2.0 (Next.js Full-Stack)

> **Dokumen Spesifikasi Resmi:** [`docs/PRD.md`](./PRD.md)  
> **Branch Aktif:** `akmal/dev`  
> **Remote Repo:** `origin` (`https://github.com/Malfrmnsyhh/Si-Pandu.git`) | `upstream` (repo awal)  
> **Terakhir Diperbarui:** 16 Desember 2026

---

## Aturan Wajib (Git & Workflow Protocol)

1. **DILARANG `git push` otomatis** — Seluruh pekerjaan disimpan melalui **commit lokal yang atomik & granular**. Push ke `origin` dilakukan manual oleh pemilik repo.
2. **Conventional Commits** — Setiap commit mewakili 1 unit perubahan logis dan terverifikasi (`typecheck`, `lint`, `test`, `build`).
3. **Dilarang Commit `.env`** — Variabel sensitif hanya didokumentasikan di `.env.example`.

---

## Ringkasan Status per Fase

| Fase | Judul | PIC | Status | Progres |
|---|---|---|---|---|
| **Fase 0** | Audit Awal, Migrasi Supabase PostgreSQL, Fix Blocker `/dashboard` & Penyusunan PRD | Antigravity | Selesai | `100%` |
| **Fase 1** | Deps Security Upgrade, Skema Prisma v2 + Migrasi SQL, Core Libs & Tailwind/shadcn Base | Antigravity | Selesai* | `100%` |
| **Fase 2** | Auth NextAuth v5 RBAC (3 Role), Edge Middleware JWT, Email OTP (Resend/SMTP) & Kelola Petugas | Antigravity | Selesai | `100%` |
| **Fase 3** | Core Operasional Hulu: Nasabah, Katalog, Setor 1-Nota, Soft-Void, Tarik Atomik & Struk Cetak | Antigravity | Selesai | `100%` |
| **Fase 4** | Modul Hilir (Stok Gudang & Penjualan Pengepul/BSI), Dashboard v2 & Ekspor ExcelJS/CSV | Antigravity | Selesai | `100%` |
| **Fase 5** | Portal Mandiri Nasabah/Warga (`/portal` + `/api/portal/*` anti-IDOR) | Antigravity | Selesai | `100%` |
| **Fase 6** | Dockerization (`Dockerfile`, `docker-compose.yml`), Automated Tests & Dokumentasi UAS | Antigravity | Selesai | `100%` |
| **Fase 7** | UX Polish: Landing Page Publik (`/`), Registrasi Warga (`/register`) & Mobile Card View | Antigravity | Selesai | `100%` |
| **Fase 8** | Penghapusan Total Fitur Email OTP & Resend/SMTP + Tautan WA Admin (`NEXT_PUBLIC_ADMIN_WA`) | Antigravity | Selesai | `100%` |

> *Catatan Migrasi DB Live Supabase:* File migrasi zero-loss (`prisma/migrations/20261212080000_sipandu_v2_schema/migration.sql`) & `prisma/seed.ts` sudah siap dan Prisma Client v2 sudah ter-generate. Saat `prisma migrate deploy` dijalankan pada 12 Des 2026, Supabase mengembalikan `FATAL: (ENOTFOUND) tenant/user postgres.kpyknipsxxkckzpevvho not found` (kemungkinan project Free Tier sedang *paused*). Begitu project di-restore di dashboard Supabase (atau diarahkan ke PostgreSQL Docker), jalankan `npm run db:migrate:deploy && npm run db:seed`.

---

## Checklist Detail Pekerjaan

### Fase 0 — Baseline, Migrasi Supabase & PRD
- [x] Audit menyeluruh seluruh codebase v1 (keamanan, pembukuan, API, UI)
- [x] Migrasi provider Prisma dari MySQL ke PostgreSQL (`DATABASE_URL` + `DIRECT_URL`)
- [x] Perbaikan blocker `/dashboard` dan penyusunan [`docs/PRD.md`](./PRD.md)
- [x] Setup remote `origin` (`Malfrmnsyhh/Si-Pandu.git`) & `upstream`

### Fase 1 — Pondasi Backend, Skema Prisma v2 & Tailwind + shadcn/ui
- [x] Upgrade `next` & `eslint-config-next` ke `^15.5.29` (menutup CVE-2025-29927)
- [x] Hapus `xlsx`, `bootstrap`, `react-chartjs-2`, `date-fns`; pasang `exceljs`, `nodemailer@^7`, `resend`, Tailwind CSS v3.4 + Radix/shadcn/ui + `lucide-react` + `sonner`
- [x] Aktifkan `output: 'standalone'` di `next.config.js`, buat `.eslintrc.json`, dan tambah `GET /api/health`
- [x] Skema Prisma v2 penuh (9 tabel + 4 enum) + migrasi SQL zero-loss (`RENAME COLUMN harga TO harga_beli`) + update `prisma/seed.ts` (Admin, Petugas contoh, 3 Nasabah + akun portal, 57 katalog BSI)
- [x] Core libs: `api-response.ts`, `rbac.ts`, `rate-limit.ts`, `email/` (`resend`, `smtp`, `console`, `templates`), `otp.ts`, `utils.ts`, `.env.example`
- [x] Tema Emerald Tailwind, `@media print` terisolasi (`#area-cetak-struk`), font tunggal `Plus Jakarta Sans`, dan seluruh primitives `src/components/ui/*`

### Fase 2 — Autentikasi RBAC (3 Role), Edge Middleware, Email OTP & Kelola Petugas
- [x] `src/lib/auth.config.ts` (edge-safe), `src/lib/auth.ts`, `src/types/next-auth.d.ts`, `src/middleware.ts` (verifikasi JWT asli + proteksi role `/dashboard` vs `/portal` vs `/pengguna`)
- [x] API OTP & Password: `/api/auth/otp/request`, `/api/auth/otp/verify`, `/api/auth/reset-password`, `/api/auth/change-password`
- [x] API Manajemen Petugas/User (khusus `ADMIN`): `/api/users` & `/api/users/[id]`
- [x] UI Tailwind/shadcn: `/login`, `/lupa-password`, `/verifikasi`, `/profil`, dan `/pengguna`

### Fase 3 — Core Operasional Hulu (API Atomik + UI Tailwind/shadcn + Struk)
- [x] API & UI Nasabah: CRUD lengkap, generate `kodeNasabah` aman, opsi auto-create akun portal, halaman Detail `/nasabah/[id]`, pagination, soft-disable
- [x] API & UI Katalog: CRUD penuh (`POST /api/katalog`, `PATCH/DELETE /api/katalog/[id]`), pemantauan `stokTersedia` & `hargaJualEst`
- [x] API & UI Setor 1 Nota Multi-Item: searchable combobox warga & 57 katalog, pemisahan `kg` vs `buah`, Soft-Void dengan alasan & guard saldo atomik, cetak struk terisolasi (80mm & A5)
- [x] API & UI Tabungan: penarikan saldo atomik anti *race condition* (`updateMany` `saldo >= nominal`) & Soft-Void penarikan khusus `ADMIN`

### Fase 4 — Modul Hilir, Dashboard v2 & Laporan Excel/CSV
- [x] API & UI Penjualan Pengepul/BSI (`/api/penjualan`, `/penjualan`) dengan potong stok gudang atomik
- [x] API & UI Rekap Kas PKK (`/api/laporan/kas`, `/laporan`) dengan filter periode WIB
- [x] Export Engine (`src/lib/export.ts`, `/api/laporan/export`): Excel `.xlsx` (ExcelJS) & CSV anti formula injection terfilter periode
- [x] Dashboard v2 (`/dashboard`, `/api/dashboard`, `DashboardCharts.tsx`) berbasis tabel v2 & Tailwind/shadcn

### Fase 5 — Portal Nasabah / Warga (`/portal`)
- [x] API anti-IDOR (`/api/portal/ringkasan`, `/api/portal/setor/[id]` memverifikasi kepemilikan dari JWT)
- [x] UI Portal Warga mobile-first (`/portal`): kartu saldo & total `Kg`/`Buah`, riwayat setoran + cetak struk pribadi, riwayat penarikan, dan tab Akun & OTP

### Fase 6 — Dockerization, Testing & Dokumentasi UAS
- [x] Multi-stage `Dockerfile` (non-root `nextjs:nodejs`, standalone, `HEALTHCHECK`), `.dockerignore`, dan `docker-compose.yml`
- [x] Unit test suite (`tests/business-logic.test.ts`): **13/13 lulus**
- [x] Verifikasi penuh: `npm run lint` (0 warning/error), `npm run build` (37 route + middleware sukses), `npm run typecheck` (0 error)
- [x] Pembaruan `README.md` panduan lokal (`Resend`) & produksi Docker (`SMTP`)

### Fase 7 — UX Polish: Landing Page Publik, Registrasi Warga OTP & Mobile Card View
- [x] Landing Page publik di `/` (Hero, statistik agregat live, tata cara 4 langkah, katalog harga live yang bisa dicari & difilter kategori, jadwal/lokasi PKK, tombol Masuk/Daftar adaptif)
- [x] Alur Registrasi Mandiri Warga (`/register` + `/api/auth/register`, `/verify`, `/resend`) wajib OTP Email 6 digit → aktifkan akun & nasabah (`W-XXX`, saldo awal Rp 0) lalu auto-login ke `/portal`
- [x] Pembaruan `middleware.ts` (akses terbuka `/`, guest auth `/login` & `/register`) & role-based redirect pasca login di `/login`
- [x] Mobile Card View (`< md`) untuk `/nasabah`, `/setor`, dan `/portal` (riwayat setor & penarikan), tombol cepat Daftar Harga di header portal, serta perbaikan cleanup URL `?baru=1` di `/setor`

### Fase 8 — Penghapusan Total Fitur Email OTP & Resend/SMTP
- [x] Migrasi DB `20261216001000_remove_email_otp`: hapus tabel `email_otps`, enum `OtpPurpose`, dan kolom `users.email_verified_at`
- [x] Hapus paket `resend`, `nodemailer`, `@types/nodemailer` serta konfigurasi email di `.env`, `.env.example`, dan `docker-compose.yml`
- [x] Hapus `src/lib/otp.ts`, `src/lib/email/*`, 5 endpoint OTP (`/api/auth/otp/*`, `/api/auth/register/resend`, `/api/auth/register/verify`, `/api/auth/reset-password`), serta halaman `/verifikasi` & `/lupa-password`
- [x] Sederhanakan `/register` menjadi 1 langkah langsung aktif (email opsional) + tambah `PATCH /api/auth/profile` untuk ubah email tanpa OTP + tautan WhatsApp Admin (`NEXT_PUBLIC_ADMIN_WA`) di `/login`

---

## Log Aktivitas & Commit Lokal (`akmal/dev`)

| Tanggal | Agent | Fase | Ringkasan | Status Verifikasi |
|---|---|---|---|---|
| 2026-12-02 | Antigravity | Fase 0 | Migrasi Supabase awal, fix blocker `/dashboard`, PRD & tracker | `tsc` bersih |
| 2026-12-12 | Antigravity | Fase 1 | Upgrade deps, skema Prisma v2 + migrasi SQL + seed, core libs (Email Resend/SMTP, OTP, RBAC, Health), Tailwind + shadcn/ui | Prisma generate OK |
| 2026-12-12 | Antigravity | Fase 2 | NextAuth v5 3-role RBAC, Edge JWT middleware, OTP/Reset/Users APIs & Auth UI | Terintegrasi |
| 2026-12-12 | Antigravity | Fase 3 | Core Hulu APIs (Nasabah, Katalog, 1-Nota Setor, Soft-Void, Tarik Atomik) & UI responsif + cetak struk | Terintegrasi |
| 2026-12-12 | Antigravity | Fase 4 | Hilir Pengepul/BSI, Rekap Kas PKK, Dashboard v2 & Export ExcelJS/CSV aman | Terintegrasi |
| 2026-12-12 | Antigravity | Fase 5 | Portal Nasabah `/portal` mobile-first & anti-IDOR APIs | Terintegrasi |
| 2026-12-12 | Antigravity | Fase 6 | Dockerfile standalone, docker-compose, 13 unit tests, README v2.0 | `lint` 0, `test` 13/13, `build` OK, `tsc` 0 |
| 2026-12-12 | Antigravity | Fase 7 | Landing Page publik (`/`), Registrasi Warga (`/register`), Mobile Card View (`/nasabah`, `/setor`, `/portal`) & fix `?baru=1` | `lint` 0, `test` 13/13, `build` 41 route OK, `tsc` 0 |
| 2026-12-16 | Antigravity | Fase 8 | Penghapusan total fitur Email OTP & Resend/SMTP (DB, API, Middleware, UI, Env) + registrasi langsung aktif + tautan WA Admin (`NEXT_PUBLIC_ADMIN_WA`) | Terverifikasi |
