// prisma/seed.ts
// Seeder untuk 57 Jenis Sampah Resmi BSI Surabaya + Akun Demo (Admin, Petugas, 3 Nasabah)

import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const katalogSampah = [
  // 1. KERTAS
  { kode: 'KRT-01', kategori: 'KERTAS', nama: 'Kardus Bagus', hargaBeli: 1300, hargaJualEst: 1600, satuan: 'kg', deskripsi: 'Kardus warna coklat kering, selotip sedikit, kondisi masih bagus' },
  { kode: 'KRT-02', kategori: 'KERTAS', nama: 'Kardus Jelek', hargaBeli: 1200, hargaJualEst: 1450, satuan: 'kg', deskripsi: 'Kardus berwarna, kardus sedikit berminyak, banyak selotip, kondisi rusak' },
  { kode: 'KRT-03', kategori: 'KERTAS', nama: 'Koran', hargaBeli: 3500, hargaJualEst: 4000, satuan: 'kg', deskripsi: 'Kertas koran masih dalam kondisi baik, tidak basah, tidak terlalu kusut' },
  { kode: 'KRT-04', kategori: 'KERTAS', nama: 'HVS', hargaBeli: 2000, hargaJualEst: 2400, satuan: 'kg', deskripsi: 'Kertas putih, kertas print, bekas skripsi, lembar ujian sekolah' },
  { kode: 'KRT-05', kategori: 'KERTAS', nama: 'Buram', hargaBeli: 1200, hargaJualEst: 1500, satuan: 'kg', deskripsi: 'Kertas putih kebiruan/keabuan/kekuningan/kecoklatan, LKS, buku tulis bercover' },
  { kode: 'KRT-06', kategori: 'KERTAS', nama: 'Majalah', hargaBeli: 1000, hargaJualEst: 1250, satuan: 'kg', deskripsi: 'Majalah dan tabloid bekas' },
  { kode: 'KRT-07', kategori: 'KERTAS', nama: 'Sak Semen', hargaBeli: 1200, hargaJualEst: 1500, satuan: 'kg', deskripsi: 'Kantong semen segala merek tanpa campuran plastik' },
  { kode: 'KRT-08', kategori: 'KERTAS', nama: 'Duplek', hargaBeli: 600, hargaJualEst: 800, satuan: 'kg', deskripsi: 'Kotak produk makanan bersih, kotak susu bubuk, HVS warna, brosur, dll' },
  // 2. PLASTIK 1 (PET)
  { kode: 'PET-01', kategori: 'PLASTIK 1 (PET)', nama: 'Botol PET Bening Bersih', hargaBeli: 3700, hargaJualEst: 4300, satuan: 'kg', deskripsi: 'Botol air minuman putih bening tanpa label tanpa tutup' },
  { kode: 'PET-02', kategori: 'PLASTIK 1 (PET)', nama: 'Botol PET Biru Muda Bersih', hargaBeli: 2700, hargaJualEst: 3200, satuan: 'kg', deskripsi: 'Botol air minuman biru muda bening tanpa label tanpa tutup' },
  { kode: 'PET-03', kategori: 'PLASTIK 1 (PET)', nama: 'Botol PET Warna Bersih', hargaBeli: 1800, hargaJualEst: 2200, satuan: 'kg', deskripsi: 'Botol air minuman berwarna tanpa label tanpa tutup' },
  { kode: 'PET-04', kategori: 'PLASTIK 1 (PET)', nama: 'Botol PET Kotor', hargaBeli: 1400, hargaJualEst: 1700, satuan: 'kg', deskripsi: 'Botol air minuman masih terdapat label dan tutup, segala warna' },
  { kode: 'PET-05', kategori: 'PLASTIK 1 (PET)', nama: 'Botol PET Jelek/Minyak', hargaBeli: 100, hargaJualEst: 200, satuan: 'kg', deskripsi: 'Botol produk berkode 1: bekas jamu, handsanitizer, kecap, kosmetik' },
  // 3. PLASTIK 2 & 4
  { kode: 'PLS-02', kategori: 'PLASTIK 2 & 4', nama: 'Tutup Botol Minuman', hargaBeli: 1900, hargaJualEst: 2300, satuan: 'kg', deskripsi: 'Tutup botol air minuman dalam kemasan (AMDK)' },
  { kode: 'PLS-03', kategori: 'PLASTIK 2 & 4', nama: 'Tutup Galon', hargaBeli: 2900, hargaJualEst: 3400, satuan: 'kg', deskripsi: 'Tutup galon air minum bermerk maupun isi ulang' },
  { kode: 'PLS-04', kategori: 'PLASTIK 2 & 4', nama: 'Tutup Campur', hargaBeli: 900, hargaJualEst: 1150, satuan: 'kg', deskripsi: 'Tutup AMDK dan Galon bercampur' },
  // 4. PLASTIK 3 (PVC)
  { kode: 'PVC-01', kategori: 'PLASTIK 3 (PVC)', nama: 'PVC/Paralon/Talang', hargaBeli: 700, hargaJualEst: 950, satuan: 'kg', deskripsi: 'Pipa paralon PVC, talang plastik, pintu kamar mandi dari plastik' },
  { kode: 'PVC-02', kategori: 'PLASTIK 3 (PVC)', nama: 'Selang', hargaBeli: 900, hargaJualEst: 1150, satuan: 'kg', deskripsi: 'Selang air' },
  // 5. PLASTIK 5 (PP)
  { kode: 'PP-01', kategori: 'PLASTIK 5 (PP)', nama: 'Gelas Pl Bening Bersih', hargaBeli: 4000, hargaJualEst: 4600, satuan: 'kg', deskripsi: 'Gelas air mineral bening tanpa label, tanpa sablon, tanpa gelang berwarna' },
  { kode: 'PP-02', kategori: 'PLASTIK 5 (PP)', nama: 'Gelas Pl Bening Kotor', hargaBeli: 2300, hargaJualEst: 2750, satuan: 'kg', deskripsi: 'Gelas air mineral bening masih terdapat label ataupun gelang berwarna' },
  { kode: 'PP-03', kategori: 'PLASTIK 5 (PP)', nama: 'Gelas Pl Sablon & Sedotan', hargaBeli: 2200, hargaJualEst: 2600, satuan: 'kg', deskripsi: 'Gelas minuman bersablon, cincin gelas berwarna, sedotan plastik' },
  // 6. PLASTIK 6 (PS)
  { kode: 'PS-01', kategori: 'PLASTIK 6 (PS)', nama: 'Plastik PS Kaca', hargaBeli: 1500, hargaJualEst: 1850, satuan: 'kg', deskripsi: 'Toples kue, botol yakult, mika bento, mika wadah CD' },
  // 7. PLASTIK 7 (OTHER)
  { kode: 'OTH-01', kategori: 'PLASTIK 7 (OTHER)', nama: 'CD', hargaBeli: 3800, hargaJualEst: 4400, satuan: 'kg', deskripsi: 'Keping CD bekas. VCD, DVD, PS, CD komputer' },
  { kode: 'OTH-02', kategori: 'PLASTIK 7 (OTHER)', nama: 'Galon Utuh (Aqua, Club)', hargaBeli: 3800, hargaJualEst: 4500, satuan: 'kg', deskripsi: 'Galon air tidak pecah (non sekali pakai) merk akua, klub' },
  // 8. PLASTIK CAMPUR
  { kode: 'PLC-01', kategori: 'PLASTIK CAMPUR', nama: 'Bak/Emberan Fix', hargaBeli: 2200, hargaJualEst: 2650, satuan: 'kg', deskripsi: 'Plastik bak, ember, baskom, gayung, botol shampo, jirigen' },
  { kode: 'PLC-02', kategori: 'PLASTIK CAMPUR', nama: 'Bak Hitam', hargaBeli: 1100, hargaJualEst: 1350, satuan: 'kg', deskripsi: 'Plastik Bak yang berwarna hitam' },
  { kode: 'PLC-03', kategori: 'PLASTIK CAMPUR', nama: 'Keras', hargaBeli: 300, hargaJualEst: 450, satuan: 'kg', deskripsi: 'Mainan anak, helm, cover printer, kulit kabel, kepala charger, jas hujan' },
  { kode: 'PLC-04', kategori: 'PLASTIK CAMPUR', nama: 'Bak Campur (Bak-Keras)', hargaBeli: 800, hargaJualEst: 1050, satuan: 'kg', deskripsi: 'Kategori Bak Campur yang bercampur dengan kategori Keras' },
  // 9. BESI
  { kode: 'BSI-01', kategori: 'BESI', nama: 'Besi Tebal', hargaBeli: 3100, hargaJualEst: 3600, satuan: 'kg', deskripsi: 'Besi Tebal, Betoniser, rantai, gear, skok, dll (menempel magnet)' },
  { kode: 'BSI-02', kategori: 'BESI', nama: 'Besi B/Paku/Sepeda', hargaBeli: 1700, hargaJualEst: 2100, satuan: 'kg', deskripsi: 'Paku bekas, sepeda bekas, tong, dll (menempel magnet)' },
  { kode: 'BSI-03', kategori: 'BESI', nama: 'Besi Tipis/Greed/Grabang', hargaBeli: 1100, hargaJualEst: 1400, satuan: 'kg', deskripsi: 'Besi berongga, rangka payung, kompor, logam tipis (menempel magnet)' },
  { kode: 'BSI-04', kategori: 'BESI', nama: 'Kaleng', hargaBeli: 1500, hargaJualEst: 1850, satuan: 'kg', deskripsi: 'Kaleng susu, kaleng biskuit, dll (menempel magnet)' },
  { kode: 'BSI-05', kategori: 'BESI', nama: 'Seng', hargaBeli: 500, hargaJualEst: 700, satuan: 'kg', deskripsi: 'Atap seng bekas' },
  // 10. LOGAM
  { kode: 'LGM-01', kategori: 'LOGAM', nama: 'Tembaga', hargaBeli: 60000, hargaJualEst: 68000, satuan: 'kg', deskripsi: 'Isi kabel tembaga, tembaga isi dinamo, pipa tembaga AC' },
  { kode: 'LGM-02', kategori: 'LOGAM', nama: 'Kuningan', hargaBeli: 30000, hargaJualEst: 35000, satuan: 'kg', deskripsi: 'Kran air kuningan, kunci kuningan, perapian kompor gas' },
  { kode: 'LGM-03', kategori: 'LOGAM', nama: 'Diral/Babet/Perunggu/Wajan', hargaBeli: 8000, hargaJualEst: 9500, satuan: 'kg', deskripsi: 'Wajan, kampas rem motor, kran air, blok mesin' },
  { kode: 'LGM-04', kategori: 'LOGAM', nama: 'Aluminium', hargaBeli: 9000, hargaJualEst: 10500, satuan: 'kg', deskripsi: 'Kaleng minuman soda/bir, velg, panci, plat nomor, kusen, teflon' },
  // 11. KACA/BELING
  { kode: 'KCA-01', kategori: 'KACA/BELING', nama: 'Botol Sirup Bagus', hargaBeli: 125, hargaJualEst: 200, satuan: 'buah', deskripsi: 'Botol kaca sirup berbagai merk' },
  { kode: 'KCA-02', kategori: 'KACA/BELING', nama: 'Botol Kecap/Saos Besar', hargaBeli: 400, hargaJualEst: 550, satuan: 'buah', deskripsi: 'Botol kaca besar kemasan kecap & saos berbagai merk' },
  { kode: 'KCA-03', kategori: 'KACA/BELING', nama: 'Botol Bensin Besar', hargaBeli: 1000, hargaJualEst: 1250, satuan: 'buah', deskripsi: 'Botol kaca literan bensin' },
  { kode: 'KCA-04', kategori: 'KACA/BELING', nama: 'Botol Bir Bintang Besar', hargaBeli: 600, hargaJualEst: 800, satuan: 'buah', deskripsi: 'Botol kaca bir merk bintang besar' },
  { kode: 'KCA-05', kategori: 'KACA/BELING', nama: 'Botol/Beling Warna', hargaBeli: 50, hargaJualEst: 100, satuan: 'kg', deskripsi: 'Segala botol kaca besar kecil berwarna' },
  { kode: 'KCA-06', kategori: 'KACA/BELING', nama: 'Botol/Beling Putih', hargaBeli: 150, hargaJualEst: 225, satuan: 'kg', deskripsi: 'Segala botol kaca besar kecil putih bening' },
  // 12. PLASTIK LEMBAR
  { kode: 'LMB-01', kategori: 'PLASTIK LEMBAR', nama: 'Plastik Bening', hargaBeli: 900, hargaJualEst: 1150, satuan: 'kg', deskripsi: 'Plastik lembaran putih bening tanpa sablon' },
  { kode: 'LMB-02', kategori: 'PLASTIK LEMBAR', nama: 'Kresek', hargaBeli: 300, hargaJualEst: 450, satuan: 'kg', deskripsi: 'Segala kresek berbagai warna, Bubble wrap' },
  { kode: 'LMB-03', kategori: 'PLASTIK LEMBAR', nama: 'Sablon Tipis', hargaBeli: 300, hargaJualEst: 450, satuan: 'kg', deskripsi: 'Plastik lembaran tipis bersablon/berwarna' },
  { kode: 'LMB-04', kategori: 'PLASTIK LEMBAR', nama: 'Sachet/Kemasan Metalis', hargaBeli: 50, hargaJualEst: 100, satuan: 'kg', deskripsi: 'Plastik lembaran bermetalis: kemasan ciki, permen, wafer, deterjen' },
  { kode: 'LMB-05', kategori: 'PLASTIK LEMBAR', nama: 'Karung Kecil/Rusak', hargaBeli: 400, hargaJualEst: 550, satuan: 'kg', deskripsi: 'Plastik karung kapasitas 5kg s/d 50 kg' },
  { kode: 'LMB-06', kategori: 'PLASTIK LEMBAR', nama: 'Sablon Tebal', hargaBeli: 300, hargaJualEst: 450, satuan: 'kg', deskripsi: 'Plastik lembaran tebal slopan: kemasan refill minyak goreng, sabun' },
  { kode: 'LMB-07', kategori: 'PLASTIK LEMBAR', nama: 'Lembaran Campur', hargaBeli: 150, hargaJualEst: 250, satuan: 'kg', deskripsi: 'Plastik lembaran diatas yang campur-campur' },
  // 13. KARUNG BESAR
  { kode: 'KRG-01', kategori: 'KARUNG BESAR', nama: 'Glangsing 100', hargaBeli: 1500, hargaJualEst: 1850, satuan: 'buah', deskripsi: 'Karung glangsing ukuran 100 kg' },
  { kode: 'KRG-02', kategori: 'KARUNG BESAR', nama: 'Glangsing 200', hargaBeli: 2000, hargaJualEst: 2450, satuan: 'buah', deskripsi: 'Karung glangsing ukuran diatas 100 kg (jumbo)' },
  // 14. LAIN-LAIN
  { kode: 'LNN-01', kategori: 'LAIN-LAIN', nama: 'Minyak Bekas/Jelantah', hargaBeli: 6000, hargaJualEst: 7000, satuan: 'kg', deskripsi: 'Minyak goreng bekas pakai' },
  { kode: 'LNN-02', kategori: 'LAIN-LAIN', nama: 'Karak', hargaBeli: 2000, hargaJualEst: 2400, satuan: 'kg', deskripsi: 'Nasi Kering' },
  { kode: 'LNN-03', kategori: 'LAIN-LAIN', nama: 'Kabel Listrik (Besar)', hargaBeli: 4000, hargaJualEst: 4800, satuan: 'kg', deskripsi: 'Kabel listrik yang berukuran besar dan isi besar' },
  { kode: 'LNN-04', kategori: 'LAIN-LAIN', nama: 'Gembos', hargaBeli: 300, hargaJualEst: 450, satuan: 'kg', deskripsi: 'Sandal dan sepatu bekas' },
  { kode: 'LNN-05', kategori: 'LAIN-LAIN', nama: 'Karpet Mie', hargaBeli: 1500, hargaJualEst: 1850, satuan: 'kg', deskripsi: 'Karpet yang terbuat dari bahan karet, berbentuk seperti mie' },
];

const demoNasabah = [
  {
    kodeNasabah: 'W-001',
    nama: 'Ibu Siti Rahma',
    noHp: '081234567801',
    rt: '02',
    rw: '03',
    username: 'w-001',
    email: 'siti.rahma@example.com',
  },
  {
    kodeNasabah: 'W-002',
    nama: 'Bapak Budi Santoso',
    noHp: '081234567802',
    rt: '02',
    rw: '03',
    username: 'w-002',
    email: 'budi.santoso@example.com',
  },
  {
    kodeNasabah: 'W-003',
    nama: 'Ibu Dewi Lestari',
    noHp: '081234567803',
    rt: '02',
    rw: '03',
    username: 'w-003',
    email: 'dewi.lestari@example.com',
  },
];

async function main() {
  console.log('🌱 Memulai seeder database Si Pandu v2.0...');

  // 1. Akun Admin (Ketua Bank Sampah)
  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const adminHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { username: adminUsername },
    update: { role: Role.ADMIN, aktif: true },
    create: {
      username: adminUsername,
      email: 'admin.pkk@example.com',
      emailVerifiedAt: new Date(),
      password: adminHash,
      nama: 'Ketua Bank Sampah',
      role: Role.ADMIN,
      aktif: true,
    },
  });
  console.log(`✅ Akun ADMIN siap (username: ${adminUsername})`);

  // 2. Akun Petugas Contoh
  const petugasHash = await bcrypt.hash('petugas123', 12);
  await prisma.user.upsert({
    where: { username: 'petugas1' },
    update: {},
    create: {
      username: 'petugas1',
      email: 'petugas.pkk@example.com',
      emailVerifiedAt: new Date(),
      password: petugasHash,
      nama: 'Ibu Ani (Petugas Timbang)',
      role: Role.PETUGAS,
      aktif: true,
    },
  });
  console.log('✅ Akun PETUGAS contoh siap (username: petugas1, password default: petugas123)');

  // 3. Seed 57 Jenis Sampah BSI Surabaya (update: {} agar harga custom admin tidak tertimpa)
  let count = 0;
  for (const item of katalogSampah) {
    await prisma.kategoriSampah.upsert({
      where: { kode: item.kode },
      update: {},
      create: item,
    });
    count++;
  }
  console.log(`✅ ${count} jenis sampah BSI Surabaya siap di database`);

  // 4. Seed 3 Nasabah Demo + Akun Portal Warga
  const wargaHash = await bcrypt.hash('warga123', 12);
  for (const w of demoNasabah) {
    const nasabah = await prisma.nasabah.upsert({
      where: { kodeNasabah: w.kodeNasabah },
      update: {},
      create: {
        kodeNasabah: w.kodeNasabah,
        nama: w.nama,
        noHp: w.noHp,
        rt: w.rt,
        rw: w.rw,
        saldo: 0,
        totalSampahKg: 0,
        totalSampahUnit: 0,
        aktif: true,
      },
    });

    await prisma.user.upsert({
      where: { username: w.username },
      update: {},
      create: {
        username: w.username,
        email: w.email,
        emailVerifiedAt: new Date(),
        password: wargaHash,
        nama: w.nama,
        role: Role.NASABAH,
        aktif: true,
        nasabahId: nasabah.id,
      },
    });
  }
  console.log('✅ 3 Nasabah contoh + akun portal warga siap (w-001 / w-002 / w-003, password default: warga123)');

  // 5. Pastikan ada Periode aktif awal
  const activePeriode = await prisma.periode.findFirst({ where: { status: 'AKTIF' } });
  if (!activePeriode) {
    const year = String(new Date().getFullYear());
    await prisma.periode.upsert({
      where: { kode: year },
      update: { status: 'AKTIF' },
      create: {
        kode: year,
        nama: `Periode ${year}`,
        status: 'AKTIF',
      },
    });
    console.log(`✅ Periode aktif awal siap (Periode ${year})`);
  }

  console.log('\n🎉 Seeder Si Pandu v2.0 selesai!');
}

main()
  .catch((e) => {
    console.error('❌ Error saat seeder:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
