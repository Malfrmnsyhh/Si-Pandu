# Si Pandu v2.0 — Next.js Full-Stack Edition

**Sistem Informasi Pengelolaan Bank Sampah, Buku Tabungan Warga, dan Pembukuan Kas PKK**

Dibangun ulang dengan **Next.js 15 (App Router)**, **TypeScript**, **Prisma ORM**, **PostgreSQL (Supabase / Self-Hosted)**, **NextAuth.js v5 (RBAC 3 Role)**, **Tailwind CSS + shadcn/ui**, **ExcelJS**, dan siap deploy menggunakan **Docker**.

---

## Fitur Utama

- **3 Role & RBAC Terpadu:**
  - **`ADMIN` (Ketua PKK):** Dashboard, kelola petugas, kelola warga, CRUD master katalog harga & stok, setor sampah, pembatalan Soft-Void, penarikan saldo, penjualan ke pengepul/BSI, dan laporan kas + ekspor Excel/CSV.
  - **`PETUGAS` (Bendahara / Lapangan):** Kelola warga, input setor sampah, proses pencairan saldo fisik, cetak struk, dan batalkan setoran inputan sendiri di hari yang sama.
  - **`NASABAH` (Warga):** Portal mandiri (`/portal`) mobile-first (*read-only* untuk keuangan) untuk cek saldo, akumulasi sampah (`Kg` & `Buah`), riwayat setoran & penarikan, cetak struk pribadi, serta kelola email/kata sandi.
- **Autentikasi & OTP Email 6 Digit:**
  - Login 1 pintu berbasis `username` + `password` (`bcryptjs`), proteksi JWT di Edge Middleware, dan rate limiter.
  - Aktivasi/ubah email & reset kata sandi via **OTP 6 digit** (hash SHA-256, TTL 10 menit, maks 5 percobaan, cooldown 60 detik).
  - Abstraksi layanan email via `EMAIL_PROVIDER`: **`resend`** untuk pengembangan lokal, **`smtp`** (Nodemailer) untuk server produksi Docker, dan **`console`** untuk fallback offline.
- **Siklus Hulu–Hilir & Akuntansi Atomik:**
  - **1 Nota Multi-Item** (`setorans` + `setoran_items`) dengan snapshot harga beli & pemisahan satuan `kg` vs `buah`.
  - **Soft-Void Aman:** Pembatalan transaksi menyimpan alasan & audit petugas serta membalik saldo, akumulasi, dan stok secara atomik (menolak void jika saldo warga sudah terlanjur dicairkan).
  - **Penarikan Saldo Anti Race Condition:** Operasi kondisional atomik `saldo >= nominal`.
  - **Hilir Pengepul/BSI & Kas PKK:** Pemantauan stok gudang, pencatatan penjualan ke pengepul, dan rekap arus kas bersih.
- **Struk & Ekspor Aman:** Cetak struk terisolasi (Thermal 80mm & A5) serta ekspor **Excel (`.xlsx` via ExcelJS)** dan **CSV anti formula injection** terfilter periode WIB.

---

## Dokumentasi Proyek

- Spesifikasi Produk, ERD, Flowchart, RBAC Matrix, API Spec & Test Cases: [`docs/PRD.md`](./docs/PRD.md)
- Pelacakan Progres Pengembangan: [`docs/progres.md`](./docs/progres.md)

---

## Menjalankan Secara Lokal (Development)

### 1. Install Dependencies
```bash
npm install
```

### 2. Konfigurasi `.env`
Salin `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```
Isi koneksi database PostgreSQL (`DATABASE_URL` & `DIRECT_URL`), `AUTH_SECRET` / `NEXTAUTH_SECRET`, dan konfigurasi email lokal:
```env
# Lokal pakai Resend (atau "console" untuk cetak OTP ke terminal)
EMAIL_PROVIDER="resend"
RESEND_API_KEY="re_xxxxxxxxx"
EMAIL_FROM="Si Pandu PKK <onboarding@resend.dev>"
```

### 3. Migrasi Database & Seeder
```bash
npm run db:migrate:deploy
npm run db:generate
npm run db:seed
```
Akun demo awal yang dibuat seeder:
- **Admin:** `admin` / `admin123` (atau sesuai `ADMIN_USERNAME` / `ADMIN_PASSWORD` di `.env`)
- **Petugas:** `petugas1` / `petugas123`
- **Warga (Portal `/portal`):** `w-001`, `w-002`, `w-003` / `warga123`

### 4. Jalankan Server Development
```bash
npm run dev
```
Buka `http://localhost:3000`.

---

## Verifikasi & Pengujian

```bash
npm run typecheck   # Cek TypeScript strict
npm run lint        # Cek ESLint
npm test            # Jalankan unit test (kalkulasi, OTP, CSV/Excel, rate-limit, email provider)
npm run build       # Build produksi Next.js standalone
```

---

## Deploy Produksi dengan Docker

Atur `.env` di server produksi dengan `EMAIL_PROVIDER="smtp"`:
```env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
AUTH_SECRET="random-secret-minimal-32-karakter"
NEXTAUTH_URL="https://sipandu.domainanda.com"
AUTH_TRUST_HOST="true"

EMAIL_PROVIDER="smtp"
EMAIL_FROM="Si Pandu PKK <no-reply@domainanda.com>"
SMTP_HOST="smtp.domainanda.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="no-reply@domainanda.com"
SMTP_PASS="password-smtp-anda"
```

Jalankan container:
```bash
docker compose up -d --build
```
Endpoint healthcheck tersedia di `GET /api/health`.

Jika ingin menjalankan PostgreSQL lokal bersamaan via Docker:
```bash
docker compose --profile local-db up -d --build
```
