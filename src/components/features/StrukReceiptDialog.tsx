'use client';
// src/components/features/StrukReceiptDialog.tsx
// Dialog Cetak Struk 1 Nota Multi-Item terisolasi (mendukung Thermal 80mm & A5)

import { useState } from 'react';
import { FileText, Printer, Receipt } from 'lucide-react';
import { formatAngka, formatRupiah, formatTanggalPendek } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import PrintPortal from './PrintPortal';

export interface StrukNotaData {
  kodeNota: string;
  tanggal: string;
  namaNasabah: string;
  kodeNasabah: string;
  petugasNama: string;
  metode: 'TABUNGAN' | 'TUNAI';
  status: 'AKTIF' | 'DIBATALKAN';
  alasanBatal?: string | null;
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

interface Props {
  nota: StrukNotaData | null;
  onClose: () => void;
  onOpenHistoryPrint?: () => void;
}

function StrukReceiptContent({
  nota,
  paperSize,
  id,
}: {
  nota: StrukNotaData;
  paperSize: 'thermal' | 'a5';
  id?: string;
}) {
  return (
    <div
      id={id}
      className={`print-sheet rounded-xl border border-dashed border-slate-300 bg-white p-4 text-xs text-slate-900 ${
        paperSize === 'a5' ? 'print-a5' : ''
      }`}
    >
      <div className="border-b border-slate-900 pb-2 text-center">
        <div className="text-sm font-extrabold tracking-wide">BANK SAMPAH SI PANDU</div>
        <div className="text-[11px] text-slate-600">Sekretariat Bank Sampah • Simpanan Terpadu</div>
        {nota.status === 'DIBATALKAN' && (
          <div className="mt-1 inline-block rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
            NOTA DIBATALKAN (VOID)
          </div>
        )}
      </div>

      <div className="my-2.5 space-y-1 border-b border-dashed border-slate-300 pb-2.5">
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">No. Nota:</span>
          <strong className="font-mono">{nota.kodeNota}</strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Waktu (WIB):</span>
          <strong>{formatTanggalPendek(nota.tanggal)}</strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Warga:</span>
          <strong>
            {nota.namaNasabah} ({nota.kodeNasabah})
          </strong>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Petugas:</span>
          <strong>{nota.petugasNama}</strong>
        </div>
      </div>

      {/* Rincian Item */}
      <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-2.5">
        <div className="text-[11px] font-bold uppercase text-slate-500">Rincian Setoran</div>
        {nota.items.map((item) => (
          <div key={item.id} className="flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold text-slate-900">{item.namaKategori}</div>
              <div className="text-[11px] text-slate-500">
                {formatAngka(item.jumlah, 2)} {item.satuan} × {formatRupiah(item.hargaSatuan)}
              </div>
            </div>
            <strong className="shrink-0">{formatRupiah(item.subtotalRupiah)}</strong>
          </div>
        ))}
      </div>

      {/* Ringkasan Total */}
      <div className="my-2.5 space-y-1">
        {nota.totalKg > 0 && (
          <div className="flex justify-between text-[11px] text-slate-600">
            <span>Total Berat:</span>
            <strong>{formatAngka(nota.totalKg, 2)} Kg</strong>
          </div>
        )}
        {nota.totalUnit > 0 && (
          <div className="flex justify-between text-[11px] text-slate-600">
            <span>Total Satuan:</span>
            <strong>{formatAngka(nota.totalUnit, 1)} Buah</strong>
          </div>
        )}
        <div className="flex justify-between pt-1 text-sm font-extrabold">
          <span>TOTAL NILAI:</span>
          <span className="text-emerald-700">{formatRupiah(nota.totalRupiah)}</span>
        </div>
        <div className="pt-1.5 text-center">
          <Badge variant={nota.metode === 'TABUNGAN' ? 'success' : 'info'}>
            {nota.metode === 'TABUNGAN' ? 'Masuk ke Buku Tabungan Warga' : 'Dibayar Tunai Langsung'}
          </Badge>
        </div>
        {nota.status === 'DIBATALKAN' && nota.alasanBatal && (
          <div className="mt-2 rounded bg-rose-50 p-2 text-[11px] text-rose-700">
            Alasan batal: {nota.alasanBatal}
          </div>
        )}
      </div>

      <div className="border-t border-slate-900 pt-2 text-center text-[11px] italic text-slate-600">
        &ldquo;Sampah Terpilah, Lingkungan Bersih, Warga Berdaya&rdquo;
        <br />
        Terima kasih atas partisipasi Anda!
      </div>
    </div>
  );
}

export default function StrukReceiptDialog({ nota, onClose, onOpenHistoryPrint }: Props) {
  const [paperSize, setPaperSize] = useState<'thermal' | 'a5'>('thermal');

  return (
    <>
      <Dialog open={Boolean(nota)} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader className="no-print">
            <div className="flex items-center justify-between pr-6">
              <DialogTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-emerald-700" />
                Bukti Penerimaan Sampah
              </DialogTitle>
              <div className="inline-flex rounded-lg border p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPaperSize('thermal')}
                  className={`rounded-md px-2 py-1 font-semibold ${
                    paperSize === 'thermal' ? 'bg-emerald-700 text-white' : 'text-slate-600'
                  }`}
                >
                  80mm
                </button>
                <button
                  type="button"
                  onClick={() => setPaperSize('a5')}
                  className={`rounded-md px-2 py-1 font-semibold ${
                    paperSize === 'a5' ? 'bg-emerald-700 text-white' : 'text-slate-600'
                  }`}
                >
                  A5
                </button>
              </div>
            </div>
          </DialogHeader>

          {nota && <StrukReceiptContent nota={nota} paperSize={paperSize} id="area-cetak-struk" />}

          <DialogFooter className="no-print flex-wrap gap-2">
            {onOpenHistoryPrint && (
              <Button
                type="button"
                variant="secondary"
                className="sm:mr-auto"
                onClick={() => {
                  onClose();
                  onOpenHistoryPrint();
                }}
              >
                <FileText className="h-4 w-4" />
                <span>Cetak Semua Riwayat</span>
              </Button>
            )}
            <Button type="button" variant="outline" onClick={onClose}>
              Tutup
            </Button>
            <Button type="button" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              <span>Cetak Struk</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {nota && (
        <PrintPortal>
          <StrukReceiptContent nota={nota} paperSize={paperSize} />
        </PrintPortal>
      )}
    </>
  );
}
