'use client';
// src/components/features/PortalClientView.tsx
// Tampilan interaktif Portal Warga: Riwayat Setoran (+ Cetak Struk Pribadi), Penarikan, & Profil Akun

import { useState } from 'react';
import { Banknote, Printer, Scale, ShieldCheck } from 'lucide-react';
import { formatAngka, formatRupiah, formatTanggalPendek } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ProfilAccountPanel from './ProfilAccountPanel';
import StrukReceiptDialog, { type StrukNotaData } from './StrukReceiptDialog';

export interface PortalSetoranRow {
  id: number;
  kodeNota: string;
  tanggal: string;
  petugasNama: string;
  metode: 'TABUNGAN' | 'TUNAI';
  status: 'AKTIF' | 'DIBATALKAN';
  alasanBatal: string | null;
  totalKg: number;
  totalUnit: number;
  totalRupiah: number;
  items: Array<{
    id: number;
    namaKategori: string;
    jumlah: number;
    satuan: string;
    hargaSatuan: number;
    subtotalRupiah: number;
  }>;
}

export interface PortalPenarikanRow {
  id: number;
  kodePenarikan: string;
  tanggal: string;
  nominal: number;
  catatan: string | null;
  status: 'AKTIF' | 'DIBATALKAN';
  petugasNama: string;
}

interface Props {
  namaNasabah: string;
  kodeNasabah: string;
  setoranList: PortalSetoranRow[];
  penarikanList: PortalPenarikanRow[];
  accountUser: {
    username: string;
    nama: string;
    email: string | null;
    emailVerifiedAt: string | null;
    role: string;
  };
}

export default function PortalClientView({
  namaNasabah,
  kodeNasabah,
  setoranList,
  penarikanList,
  accountUser,
}: Props) {
  const [strukNota, setStrukNota] = useState<StrukNotaData | null>(null);

  return (
    <>
      <Tabs defaultValue="setoran">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="setoran" className="gap-1.5">
            <Scale className="h-4 w-4" />
            <span>Riwayat Setoran ({setoranList.length})</span>
          </TabsTrigger>
          <TabsTrigger value="penarikan" className="gap-1.5">
            <Banknote className="h-4 w-4" />
            <span>Penarikan Saldo ({penarikanList.length})</span>
          </TabsTrigger>
          <TabsTrigger value="akun" className="gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            <span>Akun &amp; OTP</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="setoran">
          <Card>
            <CardHeader>
              <CardTitle>Riwayat Setoran Sampah Anda</CardTitle>
            </CardHeader>
            <CardContent>
              <Table wrapperLabel="Riwayat setoran pribadi">
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Nota / Waktu</TableHead>
                    <TableHead>Rincian Sampah</TableHead>
                    <TableHead>Nilai &amp; Metode</TableHead>
                    <TableHead className="text-right">Struk</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {setoranList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                        Belum ada catatan setoran sampah.
                      </TableCell>
                    </TableRow>
                  ) : (
                    setoranList.map((s) => (
                      <TableRow key={s.id} className={s.status === 'DIBATALKAN' ? 'opacity-60' : undefined}>
                        <TableCell>
                          <div className="font-mono text-xs font-bold">{s.kodeNota}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatTanggalPendek(s.tanggal)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <ul className="space-y-0.5 text-xs">
                            {s.items.map((it) => (
                              <li key={it.id}>
                                <strong>{it.namaKategori}</strong> ({formatAngka(it.jumlah, 2)}{' '}
                                {it.satuan})
                              </li>
                            ))}
                          </ul>
                        </TableCell>
                        <TableCell>
                          <div
                            className={`font-bold ${
                              s.status === 'DIBATALKAN' ? 'line-through text-slate-400' : 'text-emerald-700'
                            }`}
                          >
                            {formatRupiah(s.totalRupiah)}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            <Badge variant={s.metode === 'TABUNGAN' ? 'success' : 'info'}>
                              {s.metode === 'TABUNGAN' ? 'Tabungan' : 'Tunai'}
                            </Badge>
                            {s.status === 'DIBATALKAN' && (
                              <Badge variant="destructive">Dibatalkan</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setStrukNota({
                                kodeNota: s.kodeNota,
                                tanggal: s.tanggal,
                                namaNasabah,
                                kodeNasabah,
                                petugasNama: s.petugasNama,
                                metode: s.metode,
                                status: s.status,
                                alasanBatal: s.alasanBatal,
                                totalKg: s.totalKg,
                                totalUnit: s.totalUnit,
                                totalRupiah: s.totalRupiah,
                                items: s.items,
                              })
                            }
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Struk</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="penarikan">
          <Card>
            <CardHeader>
              <CardTitle>Riwayat Pencairan Saldo</CardTitle>
            </CardHeader>
            <CardContent>
              <Table wrapperLabel="Riwayat penarikan pribadi">
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode / Waktu</TableHead>
                    <TableHead>Nominal Dicairkan</TableHead>
                    <TableHead>Catatan &amp; Status</TableHead>
                    <TableHead>Petugas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {penarikanList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                        Belum ada riwayat penarikan saldo.
                      </TableCell>
                    </TableRow>
                  ) : (
                    penarikanList.map((p) => (
                      <TableRow key={p.id} className={p.status === 'DIBATALKAN' ? 'opacity-60' : undefined}>
                        <TableCell>
                          <div className="font-mono text-xs font-bold">{p.kodePenarikan}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatTanggalPendek(p.tanggal)}
                          </div>
                        </TableCell>
                        <TableCell className="font-bold text-rose-700">
                          - {formatRupiah(p.nominal)}
                        </TableCell>
                        <TableCell>
                          <div className="text-xs text-slate-700">
                            {p.catatan || 'Pencairan tunai di sekretariat PKK'}
                          </div>
                          <div className="mt-1">
                            <Badge variant={p.status === 'AKTIF' ? 'success' : 'destructive'}>
                              {p.status}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {p.petugasNama}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="akun">
          <ProfilAccountPanel user={accountUser} />
        </TabsContent>
      </Tabs>

      <StrukReceiptDialog nota={strukNota} onClose={() => setStrukNota(null)} />
    </>
  );
}
