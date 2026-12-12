# Progress Tracker — Si Pandu v2.0 (Next.js Full-Stack)

> **Dokumen Spesifikasi Resmi:** [`docs/PRD.md`](./PRD.md)  
> **Branch Aktif:** `akmal/dev`  
> **Remote Repo:** `origin` (`https://github.com/Malfrmnsyhh/Si-Pandu.git`) | `upstream` (repo awal)  
> **Terakhir Diperbarui:** 12 Desember 2026

---

## Aturan Wajib Semua Agent (Git & Multi-Agent Protocol)

1. **DILARANG KERAS MENJALANKAN `git push`** — Semua agent (Antigravity, Cline/VS Code, atau lainnya) hanya boleh melakukan **commit lokal**. Push dilakukan manual oleh pemilik repo.
2. **Wajib Commit Atomik & Granular** — Gunakan format *Conventional Commits* (`feat(...)`, `fix(...)`, `chore(...)`, `refactor(...)`, `docs(...)`, `test(...)`). Setiap commit harus mewakili 1 perubahan logis yang kecil, jelas, dan lolos `npx tsc --noEmit`.
3. **Dilarang Commit File Rahasia** — Jangan pernah men-stage `.env`, `.env.local`, atau kredensial/API key apa pun. Update hanya `.env.example` bila menambah variabel lingkungan baru.
4. **Wajib Update `docs/progres.md`** — Setiap selesai menyelesaikan sub-tugas, perbarui status checkbox di bawah dan tambahkan baris baru pada **Log Aktivitas & Handoff**.
5. **Patuhi `docs/PRD.md`** — Jangan menyimpang dari skema database (Bab 6), RBAC Matrix (Bab 3), aturan bisnis Soft-Void & atomik (Bab 4.3), serta abstraksi Email (`resend` untuk dev, `smtp` untuk prod via env).

---

## Pembagian Fokus Agent

| Agent / Lingkungan | Model / Setup | Fokus Pekerjaan |
|---|---|---|
| **Antigravity** | Gemini 4 Neon | Audit, Arsitektur, PRD, Migrasi UI Tailwind CSS + shadcn/ui, Portal Warga UI, Docker & QA Akhir |
| **VS Code (Cline + 9Router)** | Plan: `cc-plan` (`claude-opus-5-5` → `opus-5` → `sonnet-5-5`)<br>Act: `cc-act` (`claude-opus-5-5` → `sonnet-5-5` → `haiku-5-5`) | Backend Foundation, Skema Prisma v2, Auth RBAC + Edge Middleware, Email Service (`Resend` + `SMTP`) & OTP, Seluruh API Route Handlers & Business Logic Atomik |

---

## Ringkasan Status per Fase

| Fase | Judul | PIC | Status | Progres |
|---|---|---|---|---|
| **Fase 0** | Audit Awal, Migrasi Supabase PostgreSQL, Fix Blocker `/dashboard` & Penyusunan PRD | Antigravity | Selesai | `100%` |
| **Fase 1A** | Backend Foundation: Upgrade Deps Keamanan, Skema Prisma v2, Email & Utilitas Inti | **VS Code (Cline)** | **Berikutnya (Siap Dikerjakan)** | `0%` |
| **Fase 1B** | Frontend Foundation: Migrasi Bootstrap → Tailwind CSS + shadcn/ui | Antigravity | Menunggu 1A | `0%` |
| **Fase 2** | Backend Auth RBAC (3 Role), Edge Middleware JWT, Email OTP & API Manajemen User | VS Code (Cline) | Menunggu 1A | `0%` |
| **Fase 3A** | Backend API Hulu: Nasabah, Katalog Penuh, Setor 1-Nota, Soft-Void & Tarik Atomik | VS Code (Cline) | Menunggu Fase 2 | `0%` |
| **Fase 3B** | Frontend UI Hulu: Layout Responsif, CRUD Nasabah/Katalog, Form Setor & Cetak Struk | Antigravity | Menunggu 1B & 3A | `0%` |
| **Fase 4A** | Backend API Hilir: Stok Gudang, Penjualan Pengepul/BSI, Kas PKK & Export ExcelJS/CSV | VS Code (Cline) | Menunggu 3A | `0%` |
| **Fase 4B** | Frontend UI Hilir: Penjualan Pengepul, Laporan Kas & Dashboard v2 | Antigravity | Menunggu 4A | `0%` |
| **Fase 5** | Portal Nasabah/Warga (`/portal` + `/api/portal/*`) | Cline (API) + Antigravity (UI) | Menunggu Fase 3 | `0%` |
| **Fase 6** | Dockerization (`Dockerfile`, `docker-compose.yml`), Testing & Dokumentasi UAS | Antigravity | Menunggu Fase 5 | `0%` |

---

## Checklist Detail Pekerjaan

### Fase 0 — Baseline, Migrasi Supabase & PRD (Selesai)
- [x] Audit menyeluruh seluruh codebase v1 (keamanan, pembukuan, API, UI)
- [x] Migrasi provider Prisma dari MySQL ke Supabase PostgreSQL (`DATABASE_URL` + `DIRECT_URL`)
- [x] Penyesuaian raw SQL dashboard ke PostgreSQL & pencarian `mode: 'insensitive'`
- [x] Seed awal Supabase (1 admin + 57 jenis sampah BSI Surabaya)
- [x] Perbaikan blocker `/dashboard` (syntax error `DashboardCharts.tsx`, Strict Mode double-init, empty state, hydration `TopNavbar`, leak PII `nasabahList`)
- [x] Penyusunan dokumen [`docs/PRD.md`](./PRD.md) lengkap (ERD, Flowchart, RBAC, API Spec, Docker, Roadmap, Test Cases)
- [x] Setup remote `origin` (`Malfrmnsyhh/Si-Pandu.git`) & pembuatan `docs/progres.md`

---

### Fase 1A — Backend Foundation (PIC: VS Code / Cline — **START HERE**)
- [ ] **1A.1 Security & Dependency Cleanup:**
  - Upgrade `next` dan `eslint-config-next` ke versi 15.x terbaru (menambal CVE-2025-29927)
  - Hapus paket rentan/tidak terpakai: `xlsx`, `react-chartjs-2`, `date-fns`
  - Tambah paket backend: `exceljs`, `nodemailer`, `@types/nodemailer`, `resend`
  - Update `next.config.js`: hapus hardcode `allowedOrigins: ['localhost:3000']`, aktifkan `output: 'standalone'`
  - Tambah endpoint `GET /api/health` (cek server + `SELECT 1` ke DB)
- [ ] **1A.2 Skema Prisma v2 & Migrasi Supabase:**
  - Implementasi penuh 9 tabel + 4 enum (`Role`, `OtpPurpose`, `MetodeSetor`, `StatusTransaksi`) sesuai `docs/PRD.md` Bab 6
  - Jalankan migrasi Prisma ke Supabase & `prisma generate`
  - Update `prisma/seed.ts`: buat akun `ADMIN` (dari env), 1 akun `PETUGAS` contoh, 2–3 `NASABAH` contoh + akun loginnya, dan 57 katalog BSI (`update: {}` agar harga custom tidak tertimpa)
- [ ] **1A.3 Core Backend Libraries:**
  - `src/lib/api-response.ts`: helper respons JSON seragam (`ok`, `fail`, formatter `ZodError` ramah pengguna) & validator pagination (`page`, `limit` aman)
  - `src/lib/rbac.ts`: helper `requireAuth()`, `requireRole(roles)`
  - `src/lib/email/`: abstraksi email service (`index.ts`, `resend.ts`, `smtp.ts`, `console.ts`, `templates.ts`) dikendalikan `EMAIL_PROVIDER=resend|smtp|console`
  - `src/lib/otp.ts`: generate OTP 6 digit (`crypto.randomInt`), hash SHA-256, verifikasi (TTL 10 menit, maks 5 gagal, cooldown 60 detik)
  - `src/lib/utils.ts`: generator kode unik aman (`kodeNasabah` non-count, `kodeNota`, `kodePenarikan`, `kodePenjualan` pakai `crypto` + WIB)
  - Update `.env.example` dengan variabel `EMAIL_PROVIDER`, `RESEND_API_KEY`, `SMTP_*`, `EMAIL_FROM`, `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`
- [ ] **1A.4 Kompatibilitas Compile:**
  - Pastikan seluruh proyek lolos `npx tsc --noEmit` (sesuaikan referensi kolom/model lama yang terdampak agar build tetap hijau sebelum masuk Fase 2)

---

### Fase 1B — Frontend Foundation (PIC: Antigravity)
- [ ] Hapus `bootstrap`, `BootstrapClient.tsx`, `src/types/bootstrap.d.ts`, dan CDN Bootstrap Icons
- [ ] Pasang Tailwind CSS + shadcn/ui + `lucide-react` + `sonner`
- [ ] Konfigurasi tema Emerald/Slate & font tunggal `Plus Jakarta Sans` via `next/font/google`
- [ ] Siapkan komponen dasar `src/components/ui/*` & `loading.tsx` / `error.tsx`

---

### Fase 2 — Backend Auth RBAC, Edge Middleware & Email OTP (PIC: VS Code / Cline)
- [ ] Pisahkan `src/lib/auth.config.ts` (edge-safe) dan `src/lib/auth.ts` (Credentials + bcrypt + cek `user.aktif` + inject `role` & `nasabahId` ke JWT/Session)
- [ ] Perbarui `src/middleware.ts` untuk memverifikasi JWT asli & menegakkan proteksi route berbasis role (`/dashboard/*` untuk `ADMIN`/`PETUGAS`, `/portal/*` untuk `NASABAH`)
- [ ] Tambahkan rate limiter login & OTP request
- [ ] Implementasi endpoint:
  - `POST /api/auth/otp/request` (`AKTIVASI`, `RESET_PASSWORD`, `UBAH_EMAIL`)
  - `POST /api/auth/otp/verify`
  - `POST /api/auth/reset-password`
  - `PATCH /api/auth/change-password`
  - `GET/POST /api/users` & `PATCH /api/users/[id]` (khusus `ADMIN`)

---

### Fase 3A — Backend API Hulu (PIC: VS Code / Cline)
- [ ] `GET/POST /api/nasabah` & `GET/PATCH/DELETE /api/nasabah/[id]` (generate `kodeNasabah` aman, opsi auto-create akun `NASABAH`, soft-disable, validasi `id` & pagination)
- [ ] `GET/POST /api/katalog` & `PATCH/DELETE /api/katalog/[id]` (RESTful, handle `P2025`, tambah/edit `hargaBeli`, `hargaJualEst`, `aktif`)
- [ ] `GET/POST /api/setor` & `GET /api/setor/[id]` (1 Nota Header + Detail, snapshot harga, pisah `kg` vs `buah`, increment `stokTersedia`, audit `petugasId`)
- [ ] `POST /api/setor/[id]/void` (Soft-Void dengan `alasanBatal`, RBAC hari sama untuk Petugas, guard `saldo >= totalRupiah`, rollback atomik saldo + berat/unit + stok)
- [ ] `GET/POST /api/tabungan` & `POST /api/tabungan/[id]/void` (penarikan atomik `updateMany` anti race condition, audit `petugasId`, void khusus `ADMIN`)

---

### Fase 3B — Frontend UI Hulu (PIC: Antigravity)
- [ ] Halaman Auth UI (`/login`, `/verifikasi`, `/lupa-password`, `/profil`)
- [ ] Layout Admin responsif (Desktop Sidebar + Mobile Sheet Drawer)
- [ ] Halaman `/nasabah`, `/nasabah/[id]`, `/katalog`, `/setor`, `/tabungan`, `/pengguna`
- [ ] Form Setor searchable combobox (57 katalog + daftar warga) & Struk cetak terisolasi (thermal 58mm/80mm & A5)

---

### Fase 4A — Backend API Hilir & Laporan (PIC: VS Code / Cline)
- [ ] `GET/POST /api/penjualan` (catat penjualan ke pengepul/BSI + potong `stokTersedia` atomik)
- [ ] `GET /api/laporan/kas` (rekap Kas Masuk Pengepul, Kas Keluar Tunai + Penarikan, Kewajiban Saldo Warga per periode)
- [ ] `GET /api/dashboard` v2 (KPI lengkap termasuk `kg`, `unit`, Kas PKK, tren 7/30 hari, komposisi)
- [ ] `GET /api/laporan/export` (Excel `.xlsx` via `exceljs` + CSV anti-formula-injection terfilter periode)

---

### Fase 4B — Frontend UI Hilir, Laporan & Dashboard v2 (PIC: Antigravity)
- [ ] Halaman `/penjualan` (stok gudang + form jual ke pengepul)
- [ ] Halaman `/laporan` (rekap kas + tombol ekspor Excel & CSV terfilter)
- [ ] Pembaruan `/dashboard` dengan desain Tailwind + shadcn/ui

---

### Fase 5 — Portal Nasabah / Warga (`/portal`)
- [ ] Backend API: `GET /api/portal/ringkasan` & `GET /api/portal/setor/[id]` (strict ownership check anti-IDOR)
- [ ] Frontend UI: Layout mobile-first `/portal`, ringkasan saldo & total sampah (`kg` & `unit`), riwayat setor/penarikan, cetak struk pribadi, verifikasi OTP email & ganti password

---

### Fase 6 — Dockerization, Testing & Dokumentasi UAS
- [ ] `Dockerfile` multi-stage standalone (non-root), `.dockerignore`, `docker-compose.yml`
- [ ] Automated tests (kalkulasi, kode unik, OTP, Soft-Void rollback, concurrency penarikan saldo)
- [ ] Verifikasi seluruh 14 skenario UAT (`TC-01` s/d `TC-14` di `docs/PRD.md`)
- [ ] Pembaruan `README.md` (panduan lokal + deploy Docker + env SMTP/Resend)

---

## Log Aktivitas & Handoff

| Tanggal | Agent | Fase | Ringkasan Pekerjaan | Catatan Handoff |
|---|---|---|---|---|
| 2026-12-02 | Antigravity | Fase 0 | Migrasi Prisma ke Supabase PostgreSQL, seed 57 katalog + admin, fix blocker `/dashboard` & hydration `TopNavbar` | `npx tsc --noEmit` bersih, tabel Supabase terverifikasi |
| 2026-12-12 | Antigravity | Fase 0 | Finalisasi [`docs/PRD.md`](./PRD.md), pembuatan `docs/progres.md`, setup remote `origin` (`Malfrmnsyhh/Si-Pandu.git`), commit atomik baseline | Working tree bersih di branch `akmal/dev`. Siap diserahkan ke **VS Code (Cline)** untuk mengerjakan **Fase 1A** |
