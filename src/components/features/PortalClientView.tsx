'use client';
// src/components/features/PortalClientView.tsx
// Tampilan interaktif Portal Warga: Riwayat Setoran (+ Cetak Struk Pribadi), Penarikan, & Profil Akun

import { useMemo, useState } from 'react';
import { Banknote, CalendarRange, FileText, Printer, Scale, ShieldCheck } from 'lucide-react';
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
import PortalHistoryPrintDialog from './PortalHistoryPrintDialog';
import ProfilAccountPanel from './ProfilAccountPanel';
import StrukReceiptDialog, { type StrukNotaData } from './StrukReceiptDialog';

export interface PortalSetoranRow {
  id: number;
  kodeNota: string;
  tanggal: string;
  periodeId?: number | null;
  periodeNama?: string | null;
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

export interface PortalPeriodeOption {
  id: number;
  kode: string;
  nama: string;
  status: 'AKTIF' | 'DITUTUP';
}

export interface PortalRingkasanPeriode {
  id: number;
  periodeNama: string;
  periodeKode: string;
  totalSampahKg: number;
  totalSampahUnit: number;
  totalNilaiSetor: number;
  saldoAkhir: number;
}

interface Props {
  namaNasabah: string;
  kodeNasabah: string;
  rtRw?: string | null;
  saldo: number;
  totalSampahKg: number;
  totalSampahUnit: number;
  periodeOptions?: PortalPeriodeOption[];
  ringkasanPeriode?: PortalRingkasanPeriode[];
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
  rtRw,
  saldo,
  totalSampahKg,
  totalSampahUnit,
  periodeOptions = [],
  ringkasanPeriode = [],
  setoranList,
  penarikanList,
  accountUser,
}: Props) {
  const [strukNota, setStrukNota] = useState<StrukNotaData | null>(null);
  const [openHistoryPrint, setOpenHistoryPrint] = useState(false);
  const [selectedPeriodeId, setSelectedPeriodeId] = useState<string>('all');

  const filteredSetoranList = useMemo(() => {
    if (selectedPeriodeId === 'all') return setoranList;
    const targetId = Number.parseInt(selectedPeriodeId, 10);
    return setoranList.filter((s) => s.periodeId === targetId);
  }, [setoranList, selectedPeriodeId]);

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
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <CardTitle>Riwayat Setoran Sampah Anda</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                {periodeOptions.length > 0 && (
                  <select
                    aria-label="Filter periode setoran"
                    value={selectedPeriodeId}
                    onChange={(e) => setSelectedPeriodeId(e.target.value)}
                    className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="all">Semua Periode</option>
                    {periodeOptions.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.nama} ({p.status === 'AKTIF' ? 'Aktif' : 'Arsip'})
                      </option>
                    ))}
                  </select>
                )}
                {filteredSetoranList.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setOpenHistoryPrint(true)}
                  >
                    <FileText className="h-4 w-4" />
                    <span>Cetak Semua Riwayat</span>
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {ringkasanPeriode.length > 0 && (
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                    <CalendarRange className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Arsip Periode Sebelumnya (Saldo tetap tersimpan)</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {ringkasanPeriode.map((rp) => (
                      <div
                        key={rp.id}
                        className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs"
                      >
                        <div className="font-bold text-slate-900">{rp.periodeNama}</div>
                        <div className="mt-0.5 text-slate-600">
                          Setor: <strong>{formatAngka(rp.totalSampahKg, 2)} Kg</strong>
                          {rp.totalSampahUnit > 0
                            ? ` + ${formatAngka(rp.totalSampahUnit, 1)} Buah`
                            : ''}{' '}
                          ({formatRupiah(rp.totalNilaiSetor)})
                        </div>
                        <div className="text-[11px] text-emerald-700">
                          Saldo dibawa: <strong>{formatRupiah(rp.saldoAkhir)}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mobile Card View (< md) */}
              <div className="space-y-3 md:hidden">
                {filteredSetoranList.length === 0 ? (
                  <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
                    Belum ada catatan setoran sampah.
                  </div>
                ) : (
                  filteredSetoranList.map((s) => (
                    <div
                      key={s.id}
                      className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${
                        s.status === 'DIBATALKAN' ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-xs font-bold text-emerald-800">
                            {s.kodeNota}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatTanggalPendek(s.tanggal)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div
                            className={`text-base font-extrabold ${
                              s.status === 'DIBATALKAN'
                                ? 'line-through text-slate-400'
                                : 'text-emerald-700'
                            }`}
                          >
                            {formatRupiah(s.totalRupiah)}
                          </div>
                          <div className="mt-1 flex justify-end gap-1">
                            <Badge variant={s.metode === 'TABUNGAN' ? 'success' : 'info'}>
                              {s.metode === 'TABUNGAN' ? 'Tabungan' : 'Tunai'}
                            </Badge>
                            {s.status === 'DIBATALKAN' && (
                              <Badge variant="destructive">Dibatalkan</Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <ul className="mt-2.5 space-y-1 border-t border-slate-100 pt-2.5 text-xs text-slate-700">
                        {s.items.map((it) => (
                          <li key={it.id} className="flex justify-between gap-2">
                            <span>{it.namaKategori}</span>
                            <strong>
                              {formatAngka(it.jumlah, 2)} {it.satuan}
                            </strong>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-3 flex justify-end border-t border-slate-100 pt-2.5">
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
                          <span>Lihat &amp; Cetak Struk</span>
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop Table View (>= md) */}
              <div className="hidden md:block">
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
                  {filteredSetoranList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                        Belum ada catatan setoran sampah.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredSetoranList.map((s) => (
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
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="penarikan">
          <Card>
            <CardHeader>
              <CardTitle>Riwayat Pencairan Saldo</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Mobile Card View (< md) */}
              <div className="space-y-3 md:hidden">
                {penarikanList.length === 0 ? (
                  <div className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">
                    Belum ada riwayat penarikan saldo.
                  </div>
                ) : (
                  penarikanList.map((p) => (
                    <div
                      key={p.id}
                      className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${
                        p.status === 'DIBATALKAN' ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-xs font-bold text-slate-900">
                            {p.kodePenarikan}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatTanggalPendek(p.tanggal)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-base font-extrabold text-rose-700">
                            - {formatRupiah(p.nominal)}
                          </div>
                          <Badge
                            variant={p.status === 'AKTIF' ? 'success' : 'destructive'}
                            className="mt-1"
                          >
                            {p.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="mt-2.5 border-t border-slate-100 pt-2 text-xs text-slate-600">
                        <div>{p.catatan || 'Pencairan tunai di sekretariat'}</div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          Petugas: {p.petugasNama}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop Table View (>= md) */}
              <div className="hidden md:block">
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
                            {p.catatan || 'Pencairan tunai di sekretariat'}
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
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="akun">
          <ProfilAccountPanel user={accountUser} />
        </TabsContent>
      </Tabs>

      <StrukReceiptDialog
        nota={strukNota}
        onClose={() => setStrukNota(null)}
        onOpenHistoryPrint={
          filteredSetoranList.length > 0 ? () => setOpenHistoryPrint(true) : undefined
        }
      />

      <PortalHistoryPrintDialog
        open={openHistoryPrint}
        onClose={() => setOpenHistoryPrint(false)}
        namaNasabah={namaNasabah}
        kodeNasabah={kodeNasabah}
        rtRw={rtRw}
        saldo={saldo}
        totalSampahKg={totalSampahKg}
        totalSampahUnit={totalSampahUnit}
        setoranList={filteredSetoranList}
      />
    </>
  );
}
