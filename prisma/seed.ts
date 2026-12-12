// prisma/seed.ts
// Seeder untuk 57 Jenis Sampah Resmi BSI Surabaya + Admin Awal

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const katalogSampah = [
  // 1. KERTAS
  { kode: 'KRT-01', kategori: 'KERTAS', nama: 'Kardus Bagus', harga: 1300, satuan: 'kg', deskripsi: 'Kardus warna coklat kering, selotip sedikit, kondisi masih bagus' },
  { kode: 'KRT-02', kategori: 'KERTAS', nama: 'Kardus Jelek', harga: 1200, satuan: 'kg', deskripsi: 'Kardus berwarna, kardus sedikit berminyak, banyak selotip, kondisi rusak' },
  { kode: 'KRT-03', kategori: 'KERTAS', nama: 'Koran', harga: 3500, satuan: 'kg', deskripsi: 'Kertas koran masih dalam kondisi baik, tidak basah, tidak terlalu kusut' },
  { kode: 'KRT-04', kategori: 'KERTAS', nama: 'HVS', harga: 2000, satuan: 'kg', deskripsi: 'Kertas putih, kertas print, bekas skripsi, lembar ujian sekolah' },
  { kode: 'KRT-05', kategori: 'KERTAS', nama: 'Buram', harga: 1200, satuan: 'kg', deskripsi: 'Kertas putih kebiruan/keabuan/kekuningan/kecoklatan, LKS, buku tulis bercover' },
  { kode: 'KRT-06', kategori: 'KERTAS', nama: 'Majalah', harga: 1000, satuan: 'kg', deskripsi: 'Majalah dan tabloid bekas' },
  { kode: 'KRT-07', kategori: 'KERTAS', nama: 'Sak Semen', harga: 1200, satuan: 'kg', deskripsi: 'Kantong semen segala merek tanpa campuran plastik' },
  { kode: 'KRT-08', kategori: 'KERTAS', nama: 'Duplek', harga: 600, satuan: 'kg', deskripsi: 'Kotak produk makanan bersih, kotak susu bubuk, HVS warna, brosur, dll' },
  // 2. PLASTIK 1 (PET)
  { kode: 'PET-01', kategori: 'PLASTIK 1 (PET)', nama: 'Botol PET Bening Bersih', harga: 3700, satuan: 'kg', deskripsi: 'Botol air minuman putih bening tanpa label tanpa tutup' },
  { kode: 'PET-02', kategori: 'PLASTIK 1 (PET)', nama: 'Botol PET Biru Muda Bersih', harga: 2700, satuan: 'kg', deskripsi: 'Botol air minuman biru muda bening tanpa label tanpa tutup' },
  { kode: 'PET-03', kategori: 'PLASTIK 1 (PET)', nama: 'Botol PET Warna Bersih', harga: 1800, satuan: 'kg', deskripsi: 'Botol air minuman berwarna tanpa label tanpa tutup' },
  { kode: 'PET-04', kategori: 'PLASTIK 1 (PET)', nama: 'Botol PET Kotor', harga: 1400, satuan: 'kg', deskripsi: 'Botol air minuman masih terdapat label dan tutup, segala warna' },
  { kode: 'PET-05', kategori: 'PLASTIK 1 (PET)', nama: 'Botol PET Jelek/Minyak', harga: 100, satuan: 'kg', deskripsi: 'Botol produk berkode 1: bekas jamu, handsanitizer, kecap, kosmetik' },
  // 3. PLASTIK 2 & 4
  { kode: 'PLS-02', kategori: 'PLASTIK 2 & 4', nama: 'Tutup Botol Minuman', harga: 1900, satuan: 'kg', deskripsi: 'Tutup botol air minuman dalam kemasan (AMDK)' },
  { kode: 'PLS-03', kategori: 'PLASTIK 2 & 4', nama: 'Tutup Galon', harga: 2900, satuan: 'kg', deskripsi: 'Tutup galon air minum bermerk maupun isi ulang' },
  { kode: 'PLS-04', kategori: 'PLASTIK 2 & 4', nama: 'Tutup Campur', harga: 900, satuan: 'kg', deskripsi: 'Tutup AMDK dan Galon bercampur' },
  // 4. PLASTIK 3 (PVC)
  { kode: 'PVC-01', kategori: 'PLASTIK 3 (PVC)', nama: 'PVC/Paralon/Talang', harga: 700, satuan: 'kg', deskripsi: 'Pipa paralon PVC, talang plastik, pintu kamar mandi dari plastik' },
  { kode: 'PVC-02', kategori: 'PLASTIK 3 (PVC)', nama: 'Selang', harga: 900, satuan: 'kg', deskripsi: 'Selang air' },
  // 5. PLASTIK 5 (PP)
  { kode: 'PP-01', kategori: 'PLASTIK 5 (PP)', nama: 'Gelas Pl Bening Bersih', harga: 4000, satuan: 'kg', deskripsi: 'Gelas air mineral bening tanpa label, tanpa sablon, tanpa gelang berwarna' },
  { kode: 'PP-02', kategori: 'PLASTIK 5 (PP)', nama: 'Gelas Pl Bening Kotor', harga: 2300, satuan: 'kg', deskripsi: 'Gelas air mineral bening masih terdapat label ataupun gelang berwarna' },
  { kode: 'PP-03', kategori: 'PLASTIK 5 (PP)', nama: 'Gelas Pl Sablon & Sedotan', harga: 2200, satuan: 'kg', deskripsi: 'Gelas minuman bersablon, cincin gelas berwarna, sedotan plastik' },
  // 6. PLASTIK 6 (PS)
  { kode: 'PS-01', kategori: 'PLASTIK 6 (PS)', nama: 'Plastik PS Kaca', harga: 1500, satuan: 'kg', deskripsi: 'Toples kue, botol yakult, mika bento, mika wadah CD' },
  // 7. PLASTIK 7 (OTHER)
  { kode: 'OTH-01', kategori: 'PLASTIK 7 (OTHER)', nama: 'CD', harga: 3800, satuan: 'kg', deskripsi: 'Keping CD bekas. VCD, DVD, PS, CD komputer' },
  { kode: 'OTH-02', kategori: 'PLASTIK 7 (OTHER)', nama: 'Galon Utuh (Aqua, Club)', harga: 3800, satuan: 'kg', deskripsi: 'Galon air tidak pecah (non sekali pakai) merk akua, klub' },
  // 8. PLASTIK CAMPUR
  { kode: 'PLC-01', kategori: 'PLASTIK CAMPUR', nama: 'Bak/Emberan Fix', harga: 2200, satuan: 'kg', deskripsi: 'Plastik bak, ember, baskom, gayung, botol shampo, jirigen' },
  { kode: 'PLC-02', kategori: 'PLASTIK CAMPUR', nama: 'Bak Hitam', harga: 1100, satuan: 'kg', deskripsi: 'Plastik Bak yang berwarna hitam' },
  { kode: 'PLC-03', kategori: 'PLASTIK CAMPUR', nama: 'Keras', harga: 300, satuan: 'kg', deskripsi: 'Mainan anak, helm, cover printer, kulit kabel, kepala charger, jas hujan' },
  { kode: 'PLC-04', kategori: 'PLASTIK CAMPUR', nama: 'Bak Campur (Bak-Keras)', harga: 800, satuan: 'kg', deskripsi: 'Kategori Bak Campur yang bercampur dengan kategori Keras' },
  // 9. BESI
  { kode: 'BSI-01', kategori: 'BESI', nama: 'Besi Tebal', harga: 3100, satuan: 'kg', deskripsi: 'Besi Tebal, Betoniser, rantai, gear, skok, dll (menempel magnet)' },
  { kode: 'BSI-02', kategori: 'BESI', nama: 'Besi B/Paku/Sepeda', harga: 1700, satuan: 'kg', deskripsi: 'Paku bekas, sepeda bekas, tong, dll (menempel magnet)' },
  { kode: 'BSI-03', kategori: 'BESI', nama: 'Besi Tipis/Greed/Grabang', harga: 1100, satuan: 'kg', deskripsi: 'Besi berongga, rangka payung, kompor, logam tipis (menempel magnet)' },
  { kode: 'BSI-04', kategori: 'BESI', nama: 'Kaleng', harga: 1500, satuan: 'kg', deskripsi: 'Kaleng susu, kaleng biskuit, dll (menempel magnet)' },
  { kode: 'BSI-05', kategori: 'BESI', nama: 'Seng', harga: 500, satuan: 'kg', deskripsi: 'Atap seng bekas' },
  // 10. LOGAM
  { kode: 'LGM-01', kategori: 'LOGAM', nama: 'Tembaga', harga: 60000, satuan: 'kg', deskripsi: 'Isi kabel tembaga, tembaga isi dinamo, pipa tembaga AC' },
  { kode: 'LGM-02', kategori: 'LOGAM', nama: 'Kuningan', harga: 30000, satuan: 'kg', deskripsi: 'Kran air kuningan, kunci kuningan, perapian kompor gas' },
  { kode: 'LGM-03', kategori: 'LOGAM', nama: 'Diral/Babet/Perunggu/Wajan', harga: 8000, satuan: 'kg', deskripsi: 'Wajan, kampas rem motor, kran air, blok mesin' },
  { kode: 'LGM-04', kategori: 'LOGAM', nama: 'Aluminium', harga: 9000, satuan: 'kg', deskripsi: 'Kaleng minuman soda/bir, velg, panci, plat nomor, kusen, teflon' },
  // 11. KACA/BELING
  { kode: 'KCA-01', kategori: 'KACA/BELING', nama: 'Botol Sirup Bagus', harga: 125, satuan: 'buah', deskripsi: 'Botol kaca sirup berbagai merk' },
  { kode: 'KCA-02', kategori: 'KACA/BELING', nama: 'Botol Kecap/Saos Besar', harga: 400, satuan: 'buah', deskripsi: 'Botol kaca besar kemasan kecap & saos berbagai merk' },
  { kode: 'KCA-03', kategori: 'KACA/BELING', nama: 'Botol Bensin Besar', harga: 1000, satuan: 'buah', deskripsi: 'Botol kaca literan bensin' },
  { kode: 'KCA-04', kategori: 'KACA/BELING', nama: 'Botol Bir Bintang Besar', harga: 600, satuan: 'buah', deskripsi: 'Botol kaca bir merk bintang besar' },
  { kode: 'KCA-05', kategori: 'KACA/BELING', nama: 'Botol/Beling Warna', harga: 50, satuan: 'kg', deskripsi: 'Segala botol kaca besar kecil berwarna' },
  { kode: 'KCA-06', kategori: 'KACA/BELING', nama: 'Botol/Beling Putih', harga: 150, satuan: 'kg', deskripsi: 'Segala botol kaca besar kecil putih bening' },
  // 12. PLASTIK LEMBAR
  { kode: 'LMB-01', kategori: 'PLASTIK LEMBAR', nama: 'Plastik Bening', harga: 900, satuan: 'kg', deskripsi: 'Plastik lembaran putih bening tanpa sablon' },
  { kode: 'LMB-02', kategori: 'PLASTIK LEMBAR', nama: 'Kresek', harga: 300, satuan: 'kg', deskripsi: 'Segala kresek berbagai warna, Bubble wrap' },
  { kode: 'LMB-03', kategori: 'PLASTIK LEMBAR', nama: 'Sablon Tipis', harga: 300, satuan: 'kg', deskripsi: 'Plastik lembaran tipis bersablon/berwarna' },
  { kode: 'LMB-04', kategori: 'PLASTIK LEMBAR', nama: 'Sachet/Kemasan Metalis', harga: 50, satuan: 'kg', deskripsi: 'Plastik lembaran bermetalis: kemasan ciki, permen, wafer, deterjen' },
  { kode: 'LMB-05', kategori: 'PLASTIK LEMBAR', nama: 'Karung Kecil/Rusak', harga: 400, satuan: 'kg', deskripsi: 'Plastik karung kapasitas 5kg s/d 50 kg' },
  { kode: 'LMB-06', kategori: 'PLASTIK LEMBAR', nama: 'Sablon Tebal', harga: 300, satuan: 'kg', deskripsi: 'Plastik lembaran tebal slopan: kemasan refill minyak goreng, sabun' },
  { kode: 'LMB-07', kategori: 'PLASTIK LEMBAR', nama: 'Lembaran Campur', harga: 150, satuan: 'kg', deskripsi: 'Plastik lembaran diatas yang campur-campur' },
  // 13. KARUNG BESAR
  { kode: 'KRG-01', kategori: 'KARUNG BESAR', nama: 'Glangsing 100', harga: 1500, satuan: 'buah', deskripsi: 'Karung glangsing ukuran 100 kg' },
  { kode: 'KRG-02', kategori: 'KARUNG BESAR', nama: 'Glangsing 200', harga: 2000, satuan: 'buah', deskripsi: 'Karung glangsing ukuran diatas 100 kg (jumbo)' },
  // 14. LAIN-LAIN
  { kode: 'LNN-01', kategori: 'LAIN-LAIN', nama: 'Minyak Bekas/Jelantah', harga: 6000, satuan: 'kg', deskripsi: 'Minyak goreng bekas pakai' },
  { kode: 'LNN-02', kategori: 'LAIN-LAIN', nama: 'Karak', harga: 2000, satuan: 'kg', deskripsi: 'Nasi Kering' },
  { kode: 'LNN-03', kategori: 'LAIN-LAIN', nama: 'Kabel Listrik (Besar)', harga: 4000, satuan: 'kg', deskripsi: 'Kabel listrik yang berukuran besar dan isi besar' },
  { kode: 'LNN-04', kategori: 'LAIN-LAIN', nama: 'Gembos', harga: 300, satuan: 'kg', deskripsi: 'Sandal dan sepatu bekas' },
  { kode: 'LNN-05', kategori: 'LAIN-LAIN', nama: 'Karpet Mie', harga: 1500, satuan: 'kg', deskripsi: 'Karpet yang terbuat dari bahan karet, berbentuk seperti mie' },
];

async function main() {
  console.log('🌱 Memulai seeder database Si Pandu...');

  // 1. Buat Akun Admin
  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const hashedPassword = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({
    where: { username: adminUsername },
    update: {},
    create: {
      username: adminUsername,
      password: hashedPassword,
      nama: 'Admin PKK',
    },
  });
  console.log(`✅ Akun admin berhasil dibuat (username: ${adminUsername})`);

  // 2. Seed 57 Jenis Sampah BSI Surabaya
  let count = 0;
  for (const item of katalogSampah) {
    await prisma.kategoriSampah.upsert({
      where: { kode: item.kode },
      update: { harga: item.harga },
      create: item,
    });
    count++;
  }
  console.log(`✅ ${count} jenis sampah BSI Surabaya berhasil dimuat ke database`);
  console.log('\n🎉 Seeder selesai! Jalankan: npm run dev');
}

main()
  .catch((e) => {
    console.error('❌ Error saat seeder:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
