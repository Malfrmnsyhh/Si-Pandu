# Product Requirements Document (PRD)
# Si Pandu — Sistem Informasi Pengelolaan Bank Sampah & Tabungan Kas Warga PKK

| Atribut | Keterangan |
|---|---|
| **Nama Produk** | **Si Pandu** (*Simpanan Terpadu*) v2.0 |
| **Jenis Proyek** | Project UAS — Aplikasi Web Full-Stack |
| **Tech Stack** | Next.js 15 (App Router), TypeScript, Prisma ORM, PostgreSQL (Supabase), NextAuth.js v5, Tailwind CSS, shadcn/ui, ExcelJS, Docker |
| **Target Deployment** | Self-Hosted Server (Containerized via Docker `standalone`) + Database PostgreSQL |
| **Status Dokumen** | Final Baseline v2.0 — Siap Eksekusi Bertahap (Fase 1–6) |
| **Tanggal** | 12 Desember 2026 |

---

## 1. Ringkasan Eksekutif & Latar Belakang

### 1.1 Latar Belakang Masalah
Pengelolaan Bank Sampah PKK di tingkat RT/RW/kompleks secara tradisional masih mengandalkan buku catatan fisik dan kalkulasi manual. Hal ini menimbulkan beberapa kendala utama:
1. **Kesalahan perhitungan & ketidaksinkronan saldo** antara buku tabungan warga dan buku kas pengurus.
2. **Kurangnya transparansi bagi warga** karena nasabah tidak dapat mengecek saldo dan riwayat setoran secara mandiri kapan saja.
3. **Sulitnya melacak aliran hulu–hilir**, mulai dari penimbangan sampah warga hingga penjualan sampah terkumpul ke pengepul / Bank Sampah Induk (BSI) serta rekapitulasi kas PKK.
4. **Keterbatasan sistem v1 (kondisi awal repositori)**:
   - Hanya mendukung 1 role statis (`admin`) tanpa pemisahan wewenang dan tanpa portal warga.
   - 1 setoran multi-item tersimpan sebagai banyak kode transaksi terpisah (tidak tergabung dalam 1 nota/struk).
   - Penghapusan transaksi tidak mengembalikan saldo/akumulasi sampah dan rawan *race condition* pada penarikan saldo.
   - Satuan `kg` dan `buah` (botol/karung) tercampur dalam satu angka total berat.
   - Belum ada sistem verifikasi email/reset password, belum siap container Docker, dan UI Bootstrap belum responsif di perangkat seluler.

### 1.2 Tujuan Produk
Membangun ulang **Si Pandu v2.0** menjadi sistem informasi bank sampah full-stack yang:
- **Akurat secara pembukuan** (transaksi atomik, snapshot harga, pemisahan satuan `kg` vs `buah`, pembatalan aman berbasis *soft-void* dengan jejak audit).
- **Aman & terstruktur per peran (RBAC)** untuk 3 aktor: **Admin (Ketua PKK)**, **Petugas/Bendahara**, dan **Nasabah/Warga**, dilengkapi verifikasi & reset password berbasis **OTP Email 6 digit**.
- **Mencakup siklus bank sampah hulu–hilir** (Setor Sampah Warga → Buku Tabungan/Tunai → Pencairan Fisik → Stok Gudang → Penjualan ke Pengepul/BSI → Rekap Kas PKK) **tanpa payment gateway** (transaksi tunai dilakukan fisik di sekretariat PKK).
- **Modern & responsif** menggunakan **Tailwind CSS + shadcn/ui** serta siap deploy di server sendiri menggunakan **Docker**.

---

## 2. Ruang Lingkup Produk (Scope)

### 2.1 Termasuk dalam Cakupan (In-Scope)
- Autentikasi 1 pintu berbasis `username` + `password` (NextAuth.js v5 JWT) dengan 3 role (`ADMIN`, `PETUGAS`, `NASABAH`).
- Aktivasi akun & reset password menggunakan kode **OTP 6 digit via Email** (abstraksi email: **Resend** untuk local dev, **SMTP/Nodemailer** untuk production via environment variable).
- Manajemen pengguna internal (Admin mengelola akun Petugas) & manajemen data warga/nasabah (CRUD lengkap + detail).
- Master Katalog Harga Sampah (57 jenis standar BSI Surabaya, CRUD lengkap + pengaturan harga beli, estimasi harga jual, satuan `kg`/`buah`, dan status aktif).
- Pencatatan Setor Sampah multi-item dalam **1 Nota/Struk** (Header + Detail) dengan pilihan `Tabungan` atau `Tunai`.
- Pencairan Saldo tabungan warga (pencatatan kas keluar fisik oleh Admin/Petugas) secara atomik.
- Pembatalan transaksi aman (**Soft-Void**) dengan alasan pembatalan, jejak petugas, dan rollback saldo/stok atomik.
- Pencatatan **Penjualan Sampah ke Pengepul / BSI** (hilir) beserta pemantauan stok sampah terkumpul dan rekap Kas PKK.
- **Portal Nasabah/Warga** (*read-only* untuk keuangan: cek saldo, akumulasi sampah, riwayat setoran & penarikan, cetak struk pribadi, plus manajemen profil/email/password).
- Dashboard KPI & Grafik interaktif, cetak struk terisolasi (format thermal 58mm/80mm & A5), serta ekspor laporan **Excel (`.xlsx` via ExcelJS)** dan **CSV aman** terfilter periode.
- Packaging produksi dengan **Docker** (`Dockerfile` multi-stage standalone, `.dockerignore`, `docker-compose.yml`, endpoint `/api/health`).

### 2.2 Di Luar Cakupan (Out-of-Scope)
- Integrasi *Payment Gateway* atau transfer bank otomatis (seluruh pencairan uang dilakukan tunai secara fisik di lokasi PKK).
- Pengajuan penarikan saldo online oleh nasabah (warga datang langsung ke petugas untuk pencairan).
- Integrasi WhatsApp Bot otomatis (tautan `wa.me` manual tetap disediakan untuk memudahkan petugas menghubungi warga).
- Aplikasi mobile native (Android/iOS) — cukup web responsif mobile-first.

---

## 3. Aktor, Role & Matriks Hak Akses (RBAC)

### 3.1 Definisi Aktor
1. **`ADMIN` (Ketua PKK / Pengelola Utama):** Memiliki kontrol penuh atas sistem, manajemen petugas, master katalog harga, koreksi/pembatalan transaksi, penjualan ke pengepul, dan seluruh laporan keuangan PKK.
2. **`PETUGAS` (Bendahara / Petugas Timbang):** Bertugas melayani operasional harian — mendaftarkan/mengubah data warga, mencatat setoran sampah, memproses pencairan saldo tunai, mencetak struk, dan melihat katalog harga.
3. **`NASABAH` (Warga Kompleks):** Mengakses portal mandiri (`/portal`) untuk memantau saldo tabungan, akumulasi sampah, riwayat transaksi, mencetak bukti transaksi pribadi, serta melakukan aktivasi akun & ubah/reset password lewat OTP email.

### 3.2 Matriks Hak Akses (RBAC Matrix)

| Modul / Fitur | `ADMIN` | `PETUGAS` | `NASABAH` |
|---|:---:|:---:|:---:|
| Login (`username` + `password`) & Logout | Ya | Ya | Ya |
| Aktivasi Akun & Reset Password (OTP Email 6 digit) | Ya | Ya | Ya |
| Dashboard Ringkasan Admin & Grafik Tren | Ya | Ya | Tidak |
| Kelola Akun Petugas (Tambah, Nonaktifkan, Reset) | **Ya** | Tidak | Tidak |
| Data Warga / Nasabah (Lihat, Tambah, Edit, Detail) | Ya | Ya | Data sendiri |
| Nonaktifkan / Hapus Warga | **Ya** | Tidak | Tidak |
| Master Katalog Sampah (Lihat) | Ya | Ya | Ya (referensi) |
| Master Katalog Sampah (Tambah, Edit Harga, Nonaktifkan) | **Ya** | Tidak | Tidak |
| Input Setor Sampah (Multi-Item 1 Nota) & Cetak Struk | Ya | Ya | Tidak |
| Batalkan Transaksi Setoran (*Soft-Void*) | **Ya** | Hanya hari sama* | Tidak |
| Proses Pencairan Saldo Warga (Kas Keluar) | Ya | Ya | Tidak |
| Batalkan Pencairan Saldo (*Soft-Void*) | **Ya** | Tidak | Tidak |
| Catat Penjualan ke Pengepul / BSI (Hilir) | **Ya** | Lihat saja | Tidak |
| Rekap Kas PKK & Ekspor Laporan (`.xlsx` / `.csv`) | **Ya** | Setoran saja | Tidak |
| Portal Warga (`/portal`: Saldo, Riwayat, Cetak Struk Pribadi) | — | — | **Ya** |

> *Catatan aturan:* Petugas dapat membatalkan setoran yang ia input pada hari yang sama jika salah ketik; pembatalan lintas hari atau pembatalan penarikan saldo hanya boleh dilakukan oleh `ADMIN`.

---

## 4. Sistematika & Alur Bisnis Bank Sampah

### 4.1 Alur Autentikasi, Aktivasi & Reset Password (OTP Email)

```mermaid
flowchart TD
    A["Pengguna buka /login"] --> B["Input username + password"]
    B --> C{"Validasi bcrypt & status aktif"}
    C -- "Gagal / rate limit" --> D["Tampilkan pesan error aman"]
    C -- "Berhasil" --> E{"Cek status aktivasi email"}
    E -- "Belum terverifikasi (opsional wajib bagi nasabah)" --> F["Kirim OTP 6 digit ke Email"]
    F --> G["Pengguna input OTP di /verifikasi"]
    G --> H{"OTP cocok & belum expired (10 menit)?"}
    H -- "Tidak" --> I["Tambah counter gagal (maks 5x)"]
    H -- "Ya" --> J["Tandai emailVerifiedAt"]
    E -- "Sudah terverifikasi" --> K{"Cek Role di JWT"}
    J --> K
    K -- "ADMIN / PETUGAS" --> L["Redirect ke /dashboard"]
    K -- "NASABAH" --> M["Redirect ke /portal"]

    N["Lupa Password (/lupa-password)"] --> O["Input username atau email"]
    O --> P["Generate OTP 6 digit (hash disimpan di DB)"]
    P --> Q["Kirim via Email Service (Resend lokal / SMTP prod)"]
    Q --> R["Input OTP + Password Baru"]
    R --> S["Verifikasi OTP & update bcrypt password"]
```

### 4.2 Siklus Penuh Operasional Bank Sampah (Hulu → Hilir)

```mermaid
flowchart LR
    subgraph HULU["Hulu: Transaksi Warga"]
        W["Warga Datang Membawa Sampah"] --> P["Petugas / Admin Pilih Warga & Item Sampah (Multi-Item)"]
        P --> N["Buat 1 Nota Setoran (Header + Detail Item)<br/>Snapshot harga beli & pisah kg / buah"]
        N --> S1["Stok Gudang per Jenis Sampah (+)"]
        N --> M{"Metode Penerimaan"}
        M -- "Tabungan" --> T1["Saldo Nasabah (+) & Total Sampah (+)"]
        M -- "Tunai" --> T2["Dibayar Tunai Fisik (Kas Keluar) & Total Sampah (+)"]
        T1 --> ST["Cetak Struk 1 Nota"]
        T2 --> ST
    end

    subgraph TABUNGAN["Buku Tabungan & Pencairan"]
        T1 --> C["Warga Datang Mencairkan Saldo"]
        C --> TR["Petugas Proses Tarik Saldo Atomik<br/>(Guard: saldo >= nominal)"]
        TR --> KK["Saldo Nasabah (-) & Tercatat Kas Keluar"]
    end

    subgraph HILIR["Hilir: Penjualan ke Pengepul / BSI"]
        S1 --> G["Akumulasi Stok Sampah Terkumpul"]
        G --> J["Admin Catat Penjualan ke Pengepul / BSI"]
        J --> S2["Stok Gudang (-) & Tercatat Kas Masuk PKK"]
        S2 --> LAP["Rekap Kas PKK: Kas Masuk vs Kas Keluar vs Kewajiban Saldo Warga"]
        KK --> LAP
    end
```

### 4.3 Aturan Bisnis (Business Rules) Utama
1. **Penomoran Otomatis Aman (Anti-Duplikat):**
   - `kodeNasabah`: format `W-001`, `W-002`, dst., dibuat berdasarkan nomor urut maksimum terakhir (atau dari `id` autoincrement setelah insert dalam transaksi), **bukan** dari `COUNT(*)`, sehingga aman meskipun ada nasabah yang dinonaktifkan/dihapus.
   - `kodeNota`: format `STR-YYYYMMDD-XXXX` (WIB `Asia/Jakarta` + `crypto.randomBytes`).
   - `kodePenarikan`: format `WDR-YYYYMMDD-XXXX`.
   - `kodePenjualan`: format `JUAL-YYYYMMDD-XXXX`.
2. **Pemisahan Satuan `kg` vs `buah`:**
   - Item bersatuan `kg` diakumulasikan ke `totalKg` (nota) dan `nasabah.totalSampahKg`.
   - Item bersatuan `buah` diakumulasikan ke `totalUnit` (nota) dan `nasabah.totalSampahUnit`.
   - Kedua satuan tidak pernah dijumlahkan bersama.
3. **Integritas Pembukuan & Pembatalan (*Soft-Void*):**
   - Transaksi setoran atau penarikan tidak dihapus permanen dari database, melainkan diubah statusnya menjadi `DIBATALKAN` dengan kolom wajib `alasanBatal`, `dibatalkanOlehId`, dan `dibatalkanPada`.
   - Saat membatalkan setoran bermetode `tabungan`, sistem memeriksa secara atomik di dalam `prisma.$transaction`: jika `nasabah.saldo < setoran.totalRupiah` (karena saldo sudah terlanjur dicairkan warga), pembatalan **ditolak** dengan pesan jelas agar saldo tidak pernah menjadi negatif.
   - Pembatalan setoran juga mengurangi kembali `stokTersedia` pada `kategori_sampahs` (dengan batas minimum `0`) serta mengurangi `totalSampahKg` / `totalSampahUnit` nasabah.
4. **Penarikan Saldo Anti *Race Condition*:**
   - Menggunakan operasi kondisional atomik `tx.nasabah.updateMany({ where: { id, saldo: { gte: nominal } }, data: { saldo: { decrement: nominal } } })` di dalam `prisma.$transaction`. Jika `count === 0`, transaksi dibatalkan (HTTP `422`).
5. **Pengelolaan Akun Warga:**
   - Saat Admin/Petugas mendaftarkan nasabah baru, sistem opsional langsung membuatkan akun login (`role: NASABAH`) dengan `username` default sama dengan `kodeNasabah` (misal `w-001`) atau username pilihan, `email` warga, dan password sementara (atau mengirim OTP aktivasi ke email warga agar warga mengatur password sendiri).
   - Warga tanpa email tetap bisa didaftarkan sebagai nasabah bank sampah (data operasional), namun fitur aktivasi/reset password OTP aktif saat email terisi.

---

## 5. Arsitektur Sistem Full-Stack & Infrastruktur

### 5.1 Diagram Arsitektur Sistem

```mermaid
flowchart TD
    U["Browser (Desktop / Mobile)<br/>Admin, Petugas, Nasabah"] --> RP["Reverse Proxy (Nginx / Caddy / Traefik)<br/>HTTPS TLS Termination"]
    RP --> DK["Docker Container: Si Pandu (Next.js 15 Standalone)<br/>Non-root user (nextjs:nodejs) | Port 3000"]

    subgraph NEXT["Next.js 15 Full-Stack Application"]
        MW["Edge Middleware<br/>Verifikasi JWT + Proteksi Role (/dashboard vs /portal)"]
        RSC["React Server Components<br/>SSR Data Fetching via Prisma"]
        CC["Client Components<br/>Tailwind CSS + shadcn/ui + Chart.js"]
        API["Route Handlers (/api/*)<br/>Auth Guard + RBAC + Zod Validation"]
        EMAIL["Email Service Abstraction<br/>Resend (Dev) / SMTP Nodemailer (Prod)"]
        EXP["Export Engine<br/>ExcelJS (.xlsx) + Safe CSV"]
    end

    DK --> MW
    MW --> RSC
    MW --> API
    RSC --> CC
    CC --> API
    API --> EMAIL
    API --> EXP

    RSC --> PR["Prisma ORM Singleton"]
    API --> PR
    PR --> DB["PostgreSQL (Supabase / Self-Hosted Postgres)<br/>Pooler :6543 (Runtime) | Direct :5432 (Migrate)"]
    EMAIL --> EXT["Resend API (Local Dev) / SMTP Server (Production)"]
```

### 5.2 Abstraksi Layanan Email (Local Dev vs Production)
Modul `src/lib/email/` dirancang dengan pola *Strategy/Adapter* agar perpindahan lingkungan cukup melalui `.env` tanpa ubah kode:

| Environment | `EMAIL_PROVIDER` | Variabel Env Wajib | Cara Kerja |
|---|---|---|---|
| **Local Development** | `resend` | `RESEND_API_KEY`, `EMAIL_FROM` | Mengirim email OTP melalui Resend REST API/SDK untuk uji coba lokal nyata |
| **Local Fallback (Tanpa Key)** | `console` | — | Mencetak kode OTP dan isi email ke terminal server untuk testing offline |
| **Production (Docker Server)** | `smtp` | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Mengirim email OTP melalui Nodemailer ke mail server / SMTP relay produksi |

### 5.3 Arsitektur Keamanan
1. **Verifikasi JWT Nyata di Middleware:** Memakai konfigurasi NextAuth edge-compatible (`src/lib/auth.config.ts`) untuk memvalidasi tanda tangan JWT dan membaca `role` secara aman sebelum meneruskan request.
2. **RBAC Enforcement Berlapis:** Validasi role dilakukan di 3 lapisan: Middleware, Layout Server Component (`(admin)/layout.tsx` & `(portal)/layout.tsx`), serta helper `requireRole(['ADMIN', 'PETUGAS'])` di setiap Route Handler.
3. **Keamanan OTP Email:**
   - Kode 6 digit acak dibuat menggunakan `crypto.randomInt(100000, 1000000)`.
   - Disimpan ke database dalam bentuk **hash SHA-256** (bukan plaintext).
   - Masa berlaku **10 menit**, maksimal **5 kali percobaan salah**, jeda kirim ulang (**cooldown**) **60 detik**, dan langsung hangus setelah dipakai (`usedAt`).
   - Pesan respons lupa password bersifat generik agar tidak membocorkan eksistensi akun (*prevent user enumeration*).
4. **Keamanan Aplikasi & Dependency:**
   - Upgrade `next` ke versi 15.x terbaru (menambal CVE-2025-29927).
   - Hapus paket `xlsx` (CVE high-severity) dan ganti dengan `exceljs`.
   - Sanitasi sel CSV (`=`, `+`, `-`, `@`, `\t`, `\r`) untuk mencegah *CSV Formula Injection*.
   - Hapus tampilan kredensial default dari halaman `/login` (hanya opsional ditampilkan saat `NODE_ENV === 'development'`).
   - Rate limiting in-memory (atau berbasis tabel/Redis opsional) pada endpoint login dan permintaan OTP.
   - Hapus hardcode `allowedOrigins: ['localhost:3000']` di `next.config`.

### 5.4 Arsitektur Deployment Docker
- **`next.config.ts`**: Mengaktifkan `output: 'standalone'` agar image produksi hanya membawa berkas runtime minimal.
- **`Dockerfile` (Multi-stage build):**
  1. `deps`: instalasi dependency dengan `npm ci` + copy `prisma/schema.prisma`.
  2. `builder`: `npx prisma generate` + `npm run build`.
  3. `runner`: base `node:20-alpine`, user non-root (`nextjs`), menyalin `.next/standalone`, `.next/static`, `public`, serta schema/migrations Prisma.
- **`docker-compose.yml`**: Menyediakan definisi service `app` (siap dihubungkan ke Supabase eksternal lewat `.env`, atau profile opsional `postgres` lokal untuk pengujian *self-contained*).
- **Healthcheck**: Endpoint `GET /api/health` memeriksa konektivitas server & ping singkat ke database (`SELECT 1`) untuk `HEALTHCHECK` Docker.

---

## 6. Desain Database & Entity Relationship Diagram (ERD)

### 6.1 Diagram ERD

```mermaid
erDiagram
    USERS ||--o| NASABAHS : "memiliki_akun"
    USERS ||--o{ EMAIL_OTPS : "memiliki_otp"
    USERS ||--o{ SETORANS : "dicatat_petugas"
    USERS ||--o{ SETORANS : "dibatalkan_oleh"
    USERS ||--o{ PENARIKAN_SALDOS : "diproses_petugas"
    USERS ||--o{ PENJUALAN_PENGEPULS : "dicatat_admin"

    NASABAHS ||--o{ SETORANS : "menyetor"
    NASABAHS ||--o{ PENARIKAN_SALDOS : "menarik_saldo"

    SETORANS ||--|{ SETORAN_ITEMS : "memiliki_rincian"
    KATEGORI_SAMPAHS ||--o{ SETORAN_ITEMS : "jenis_sampah"

    PENJUALAN_PENGEPULS ||--|{ PENJUALAN_PENGEPUL_ITEMS : "memiliki_rincian"
    KATEGORI_SAMPAHS ||--o{ PENJUALAN_PENGEPUL_ITEMS : "sampah_terjual"

    USERS {
        int id PK
        string username UK
        string email UK
        datetime email_verified_at
        string password
        string nama
        enum role "ADMIN | PETUGAS | NASABAH"
        boolean aktif
        int nasabah_id FK "nullable, unique"
        datetime created_at
        datetime updated_at
    }

    EMAIL_OTPS {
        int id PK
        int user_id FK
        string email
        enum purpose "AKTIVASI | RESET_PASSWORD | UBAH_EMAIL"
        string code_hash
        int attempts
        datetime expires_at
        datetime used_at
        datetime created_at
    }

    NASABAHS {
        int id PK
        string kode_nasabah UK
        string nama
        string nik
        string no_hp
        string rt
        string rw
        int saldo
        float total_sampah_kg
        float total_sampah_unit
        boolean aktif
        datetime created_at
        datetime updated_at
    }

    KATEGORI_SAMPAHS {
        int id PK
        string kode UK
        string kategori
        string nama
        int harga_beli
        int harga_jual_est
        string satuan "kg | buah"
        float stok_tersedia
        text deskripsi
        boolean aktif
        datetime created_at
        datetime updated_at
    }

    SETORANS {
        int id PK
        string kode_nota UK
        int nasabah_id FK
        int petugas_id FK
        enum metode "TABUNGAN | TUNAI"
        float total_kg
        float total_unit
        int total_rupiah
        enum status "AKTIF | DIBATALKAN"
        string alasan_batal
        int dibatalkan_oleh_id FK
        datetime dibatalkan_pada
        datetime tanggal
        datetime created_at
    }

    SETORAN_ITEMS {
        int id PK
        int setoran_id FK
        int kategori_id FK
        float jumlah
        string satuan
        int harga_satuan
        int subtotal_rupiah
    }

    PENARIKAN_SALDOS {
        int id PK
        string kode_penarikan UK
        int nasabah_id FK
        int petugas_id FK
        int nominal
        string catatan
        enum status "AKTIF | DIBATALKAN"
        string alasan_batal
        int dibatalkan_oleh_id FK
        datetime dibatalkan_pada
        datetime tanggal
        datetime created_at
    }

    PENJUALAN_PENGEPULS {
        int id PK
        string kode_penjualan UK
        string nama_pengepul
        int petugas_id FK
        float total_kg
        float total_unit
        int total_pendapatan
        string catatan
        datetime tanggal
        datetime created_at
    }

    PENJUALAN_PENGEPUL_ITEMS {
        int id PK
        int penjualan_id FK
        int kategori_id FK
        float jumlah
        string satuan
        int harga_jual
        int subtotal_rupiah
    }
```

### 6.2 Ringkasan Perubahan Skema dari v1 ke v2
- **`users`**: Penambahan `email` (nullable unique), `emailVerifiedAt`, `role` (`Role` enum), `aktif`, dan relasi opsional `nasabahId`.
- **`email_otps`** *(baru)*: Menyimpan token OTP ter-hash untuk aktivasi, reset password, dan perubahan email.
- **`nasabahs`**: Memisahkan `totalSampah` menjadi `totalSampahKg` + `totalSampahUnit` dan menambahkan `aktif` (soft-disable agar histori keuangan tetap utuh).
- **`kategori_sampahs`**: Penambahan `hargaJualEst` dan `stokTersedia` untuk melacak inventaris gudang sebelum dijual ke pengepul/BSI.
- **`setorans` & `setoran_items`** *(menggantikan `transaksi_sampahs` flat)*: Mendukung 1 nota untuk banyak jenis sampah sekaligus, audit `petugasId`, dan status *soft-void*.
- **`penarikan_saldos`**: Penambahan `petugasId` serta dukungan *soft-void*.
- **`penjualan_pengepuls` & `penjualan_pengepul_items`** *(baru)*: Modul hilir untuk mencatat penjualan sampah terkumpul ke pengepul/BSI sebagai pemasukan Kas PKK.

---

## 7. Spesifikasi Fungsional & Endpoint API

### 7.1 Standar Format Respons API
Seluruh endpoint menggunakan format JSON yang seragam agar frontend tidak lagi menemukan error `[object Object]`:
- **Sukses:** `{ "success": true, "message": "...", "data": ..., "pagination": { "total": 0, "page": 1, "limit": 20, "totalPages": 1 } }`
- **Gagal:** `{ "success": false, "error": "Pesan error ramah pengguna", "details": [{ "field": "nama", "message": "..." }] }`

### 7.2 Daftar Endpoint API Target

| Kelompok | Method & Path | Role | Deskripsi |
|---|---|---|---|
| **Sistem** | `GET /api/health` | Publik | Healthcheck status aplikasi & koneksi DB untuk Docker |
| **Auth & OTP** | `GET/POST /api/auth/[...nextauth]` | Publik | Login/logout NextAuth v5 (dengan rate limit) |
| | `POST /api/auth/otp/request` | Publik / Auth | Kirim OTP 6 digit (`AKTIVASI`, `RESET_PASSWORD`, `UBAH_EMAIL`) |
| | `POST /api/auth/otp/verify` | Publik / Auth | Verifikasi OTP aktivasi/email |
| | `POST /api/auth/reset-password` | Publik | Verifikasi OTP + simpan password baru |
| | `PATCH /api/auth/change-password` | Semua Auth | Ganti password dari halaman profil |
| **Manajemen User** | `GET/POST /api/users` | `ADMIN` | Daftar & buat akun Petugas/Admin |
| | `PATCH /api/users/[id]` | `ADMIN` | Ubah nama, email, role, atau status aktif |
| **Dashboard** | `GET /api/dashboard` | `ADMIN`, `PETUGAS` | KPI ringkasan (Kg, Unit, Saldo, Kas PKK, Tren 7/30 hari, Komposisi) |
| **Nasabah** | `GET/POST /api/nasabah` | `ADMIN`, `PETUGAS` | Daftar ber-pagination & tambah warga (+ opsi buat akun login) |
| | `GET/PATCH/DELETE /api/nasabah/[id]` | `ADMIN` (`DELETE`), `ADMIN`/`PETUGAS` (`GET`/`PATCH`) | Detail histori nasabah, edit data warga, nonaktifkan/hapus |
| **Katalog** | `GET /api/katalog` | Semua Auth | Daftar jenis sampah + filter kategori/pencarian + stok gudang |
| | `POST /api/katalog` | `ADMIN` | Tambah jenis sampah baru |
| | `PATCH/DELETE /api/katalog/[id]` | `ADMIN` | Ubah harga beli/jual, detail, atau nonaktifkan jenis sampah |
| **Setor Sampah** | `GET/POST /api/setor` | `ADMIN`, `PETUGAS` | Riwayat nota ber-pagination + input 1 nota multi-item atomik |
| | `GET /api/setor/[id]` | `ADMIN`, `PETUGAS` | Detail 1 nota lengkap dengan item-item untuk cetak struk |
| | `POST /api/setor/[id]/void` | `ADMIN`, `PETUGAS`* | Pembatalan aman (*soft-void*) dengan alasan & rollback atomik |
| **Tabungan** | `GET/POST /api/tabungan` | `ADMIN`, `PETUGAS` | Riwayat penarikan + proses tarik saldo atomik |
| | `POST /api/tabungan/[id]/void` | `ADMIN` | Pembatalan penarikan (mengembalikan saldo nasabah) |
| **Penjualan Hilir** | `GET/POST /api/penjualan` | `ADMIN` (`POST`), `ADMIN`/`PETUGAS` (`GET`) | Riwayat & pencatatan penjualan ke pengepul/BSI + potong stok |
| **Laporan** | `GET /api/laporan/kas` | `ADMIN` | Rekap Kas PKK per periode (Kas Masuk Pengepul, Kas Keluar Tunai & Penarikan, Kewajiban Saldo) |
| | `GET /api/laporan/export` | `ADMIN`, `PETUGAS`* | Ekspor `.xlsx` (ExcelJS) atau `.csv` aman dengan filter `tipe`, `from`, `to`, `q` |
| **Portal Warga** | `GET /api/portal/ringkasan` | `NASABAH` | Saldo pribadi, total sampah kg & unit, riwayat setoran & penarikan sendiri |
| | `GET /api/portal/setor/[id]` | `NASABAH` | Detail nota pribadi untuk cetak struk (verifikasi kepemilikan `nasabahId`) |

---

## 8. Desain UI/UX (Tailwind CSS + shadcn/ui)

### 8.1 Sistem Desain & Komponen
- **Framework CSS:** Migrasi penuh dari Bootstrap 5 ke **Tailwind CSS v3/v4** + **shadcn/ui** (berbasis Radix UI) + ikon **`lucide-react`** (sepenuhnya lokal, tidak bergantung CDN eksternal).
- **Tipografi:** `Plus Jakarta Sans` dimuat tunggal melalui `next/font/google`.
- **Palet Warna:** Tema ramah lingkungan Bank Sampah PKK — *Emerald* (`#059669` / `#065f46`) sebagai warna primer, *Slate* netral untuk latar dan tipografi, *Amber* untuk peringatan/aksi cepat, *Rose* untuk status batal/kas keluar.
- **Responsivitas Mobile-First:**
  - Desktop (`lg+`): Sidebar tetap di kiri dengan navigasi jelas + tombol cepat *Setor Sampah*.
  - Mobile (`< lg`): Top bar ringkas dengan tombol menu yang membuka **Sheet Drawer** (shadcn `Sheet`) sehingga seluruh halaman nyaman dipakai petugas di HP saat menimbang di lapangan.
- **Peningkatan UX Kritis:**
  - **Searchable Combobox** (shadcn `Command` + `Popover`) untuk memilih Warga dan 57 Jenis Sampah pada form setor.
  - **Pagination & Filter Terpadu** berbasis URL query (`page`, `q`, `from`, `to`, `status`) di semua tabel besar.
  - **Feedback Konsisten:** Toast notification (`sonner`), dialog konfirmasi (`AlertDialog`) menggantikan `window.confirm()`/`alert()`, serta `loading.tsx` (skeleton) dan `error.tsx`.
  - **Struk Cetak Terisolasi:** Menggunakan aturan `@media print` khusus yang hanya menampilkan kontainer struk (dukungan ukuran kertas thermal 58mm/80mm dan A5) tanpa ikut mencetak tabel/sidebar di belakangnya.

### 8.2 Struktur Route & Folder Target
```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── lupa-password/page.tsx
│   │   └── verifikasi/page.tsx
│   ├── (admin)/                  # Guard: ADMIN & PETUGAS
│   │   ├── layout.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── nasabah/page.tsx & [id]/page.tsx
│   │   ├── setor/page.tsx
│   │   ├── tabungan/page.tsx
│   │   ├── katalog/page.tsx
│   │   ├── penjualan/page.tsx    # Hilir: Jual ke Pengepul/BSI & Stok
│   │   ├── laporan/page.tsx      # Rekap Kas PKK & Export Excel/CSV
│   │   ├── pengguna/page.tsx     # Khusus ADMIN: Kelola Petugas
│   │   └── profil/page.tsx       # Profil & Ganti Password
│   ├── (portal)/                 # Guard: NASABAH
│   │   ├── layout.tsx
│   │   └── portal/page.tsx       # Saldo, Riwayat, Cetak Struk, Profil/OTP
│   └── api/
│       ├── health/route.ts
│       ├── auth/ ...
│       ├── users/ ...
│       ├── dashboard/route.ts
│       ├── nasabah/ ...
│       ├── katalog/ ...
│       ├── setor/ ...
│       ├── tabungan/ ...
│       ├── penjualan/ ...
│       ├── laporan/ ...
│       └── portal/ ...
├── components/
│   ├── ui/                       # Komponen shadcn/ui
│   ├── layout/                   # Sidebar, MobileNav, Topbar
│   └── features/                 # Form Setor, Struk Print, Charts, Dialogs
└── lib/
    ├── auth.ts & auth.config.ts  # NextAuth v5 + Edge config
    ├── rbac.ts                   # Helper requireRole & permission checks
    ├── email/                    # index.ts, resend.ts, smtp.ts, templates.ts
    ├── otp.ts                    # Generate, hash, verify OTP + rate limit
    ├── export.ts                 # ExcelJS & safe CSV helper
    ├── prisma.ts
    └── utils.ts
```

---

## 9. Roadmap Pengembangan Berkala (6 Fase)

Pengembangan dilakukan bertahap agar setiap fase dapat diuji, di-build, dan didemokan secara mandiri:

| Fase | Fokus Utama | Deliverable Utama | Kriteria Selesai (DoD) |
|---|---|---|---|
| **Fase 1** | **Pondasi, Upgrade Dependency, Skema DB v2 & Setup Tailwind + shadcn/ui** | - Upgrade `next` terbaru 15.x, hapus `xlsx`, `bootstrap`, `react-chartjs-2`, `date-fns`<br>- Pasang Tailwind CSS, shadcn/ui, `lucide-react`, `sonner`, `exceljs`, `nodemailer`, `resend`<br>- Update `schema.prisma` (3 role, OTP, Nota Header+Detail, Penjualan Hilir) & migrasi Supabase<br>- Update `seed.ts` (Admin, Petugas contoh, Nasabah contoh + akun, 57 katalog) | Migrasi berhasil di Supabase, `npx tsc --noEmit` & `npm run build` hijau, komponen dasar shadcn siap dipakai |
| **Fase 2** | **Autentikasi RBAC, Middleware Aman, Email OTP (Resend/SMTP) & Kelola Petugas** | - NextAuth v5 dengan `role` & `nasabahId` di JWT + Edge-safe `middleware.ts`<br>- Email abstraction (`resend` untuk dev, `smtp` untuk prod, `console` fallback)<br>- Halaman `/login` (bersih tanpa hardcoded credential), `/verifikasi`, `/lupa-password`, `/profil`<br>- Halaman `/pengguna` khusus `ADMIN` untuk kelola akun Petugas | Login & redirect sesuai 3 role berjalan; OTP 6 digit terkirim via Resend di lokal & siap switch ke SMTP via env; akses lintas role ditolak `403` |
| **Fase 3** | **Core Operasional Hulu (UI Tailwind + Pembukuan Atomik)** | - Layout Admin responsif (Desktop Sidebar + Mobile Sheet)<br>- CRUD Nasabah lengkap + halaman Detail Nasabah + generate `kodeNasabah` aman<br>- CRUD Katalog penuh (tambah, edit harga beli/jual, aktif/nonaktif)<br>- Form Setor Multi-Item 1 Nota (searchable combobox, pisah `kg` vs `buah`)<br>- Soft-Void setoran & Tarik Saldo atomik (anti race condition)<br>- Cetak Struk 1 Nota rapi (`@media print` terisolasi) | Seluruh transaksi hulu akurat, saldo tidak pernah minus saat concurrent request, pembatalan membalik saldo & stok secara benar |
| **Fase 4** | **Modul Hilir (Pengepul/BSI), Dashboard & Laporan Excel/CSV** | - Halaman `/penjualan` (pantau stok gudang per jenis sampah & catat penjualan ke pengepul/BSI)<br>- Halaman `/laporan` (rekap Kas Masuk, Kas Keluar Tunai/Penarikan, Kewajiban Saldo Warga)<br>- Dashboard baru dengan KPI lengkap + Chart.js responsif<br>- Ekspor Excel (`.xlsx` via ExcelJS) & CSV anti-formula-injection terfilter periode | Rekap kas hulu–hilir konsisten; file `.xlsx` dan `.csv` terbuka bersih di Excel tanpa formula injection |
| **Fase 5** | **Portal Nasabah / Warga (`/portal`)** | - Layout khusus warga (mobile-first, sederhana & mudah dibaca)<br>- Kartu saldo tabungan, total sampah (`Kg` & `Buah`), riwayat setoran & penarikan pribadi<br>- Lihat & cetak struk setoran pribadi<br>- Ubah profil, verifikasi email, dan ganti password | Nasabah hanya bisa mengakses datanya sendiri (IDOR dicegah di API), nyaman dibuka dari HP |
| **Fase 6** | **Dockerization, Testing, Hardening & Dokumentasi UAS** | - `next.config` `output: 'standalone'`, multi-stage `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `/api/health`<br>- Automated tests untuk kalkulasi, kode unik, OTP, rollback void, & concurrency tarik saldo<br>- Audit keamanan akhir, build Docker image & uji jalan container<br>- Pembaruan `README.md` panduan setup lokal & deploy server Docker | `docker build` & container berjalan sehat (`/api/health` 200), semua test & skenario UAT lulus |

---

## 10. Skenario Pengujian (UAT & Test Cases UAS)

Daftar kasus uji berikut digunakan untuk memvalidasi kelayakan sistem sebelum pengumpulan UAS:

| ID | Kategori | Skenario Uji | Ekspektasi Hasil |
|---|---|---|---|
| **TC-01** | Auth & RBAC | Login sebagai `ADMIN`, `PETUGAS`, dan `NASABAH` dengan `username` & `password` valid | `ADMIN`/`PETUGAS` masuk `/dashboard`; `NASABAH` masuk `/portal` |
| **TC-02** | Auth & RBAC | User `NASABAH` mencoba akses URL `/dashboard` atau `GET /api/nasabah` | Redirect ke `/portal` pada halaman, dan HTTP `403 Forbidden` pada API |
| **TC-03** | Auth & RBAC | Manipulasi cookie `authjs.session-token` palsu lalu akses `/dashboard` | Ditolak oleh middleware JWT verification dan diarahkan ke `/login` tanpa redirect loop |
| **TC-04** | Email OTP | Request reset password / aktivasi akun dengan email terdaftar | OTP 6 digit terkirim (Resend lokal / SMTP prod); OTP salah > 5x atau lewat 10 menit ditolak |
| **TC-05** | Nasabah | Tambah 3 warga (`W-001`–`W-003`), hapus/nonaktifkan `W-001`, lalu tambah warga ke-4 | Kode baru menjadi `W-004` (tidak bentrok dengan `W-003`) |
| **TC-06** | Setor Multi-Item | Setor 1 nota berisi 2 item `kg` (2.5 kg + 1.5 kg) dan 1 item `buah` (5 botol) metode `Tabungan` | Terbentuk 1 `kodeNota`, 3 `setoran_items`, `totalSampahKg` +4.0, `totalSampahUnit` +5, saldo bertambah tepat, stok gudang bertambah |
| **TC-07** | Soft-Void | Batalkan nota setoran (TC-06) dengan alasan "Salah timbang" | Status nota menjadi `DIBATALKAN`, saldo & total sampah & stok kembali ke nilai awal, tercatat `dibatalkanOlehId` |
| **TC-08** | Guard Void | Warga setor Rp 50.000 lalu tarik Rp 40.000 (sisa Rp 10.000); Admin coba void setoran Rp 50.000 | Sistem menolak pembatalan (HTTP `422`) karena saldo tersisa tidak cukup untuk rollback |
| **TC-09** | Concurrency | Kirim 2 request `POST /api/tabungan` bersamaan sebesar Rp 50.000 pada nasabah bersaldo Rp 50.000 | Hanya 1 request berhasil (`201`), request kedua ditolak (`422`), saldo akhir tepat Rp 0 (tidak pernah minus) |
| **TC-10** | Hilir & Kas | Catat penjualan ke pengepul 10 kg Kardus @ Rp 1.600/kg | Stok Kardus berkurang 10 kg, tercatat Kas Masuk PKK Rp 16.000 pada laporan |
| **TC-11** | Portal & IDOR | Nasabah A mencoba memanggil `GET /api/portal/setor/{id_milik_B}` | Ditolak dengan HTTP `403` / `404` |
| **TC-12** | Export & Security | Nama warga diawali `=CMD()` lalu ekspor CSV & Excel `.xlsx` | File terunduh aman (karakter formula dinetralkan), filter tanggal diterapkan sesuai WIB |
| **TC-13** | Cetak Struk | Klik cetak struk 1 nota multi-item | Preview cetak hanya menampilkan struk berisi semua item nota tanpa sidebar/tabel halaman |
| **TC-14** | Docker | Build image `Dockerfile` dan jalankan container dengan env produksi (`EMAIL_PROVIDER=smtp`) | Container berjalan sehat, `GET /api/health` mengembalikan `200 OK`, aplikasi dapat diakses penuh |
