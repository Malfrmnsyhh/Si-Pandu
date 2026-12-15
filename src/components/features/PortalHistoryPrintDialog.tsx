'use client';
// src/components/features/PortalHistoryPrintDialog.tsx
// Dialog Cetak Rekapitulasi Riwayat Setoran Warga (merangkap seluruh history setoran)

import { useMemo, useState } from 'react';
import { FileText, Printer } from 'lucide-react';
import { formatAngka, formatRupiah, formatTanggalPendek } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import PrintPortal from './PrintPortal';
import type { PortalSetoranRow } from './PortalClientView';

interface Props {
  open: boolean;
  onClose: () => void;
  namaNasabah: string;
  kodeNasabah: string;
  rtRw?: string | null;
  saldo: number;
  totalSampahKg: number;
  totalSampahUnit: number;
  setoranList: PortalSetoranRow[];
}

type PaperSize = 'a4' | 'a5' | 'thermal';

function HistoryPrintContent({
  namaNasabah,
  kodeNasabah,
  rtRw,
  saldo,
  totalSampahKg,
  totalSampahUnit,
  setoranList,
  paperSize,
  printedAt,
}: Omit<Props, 'open' | 'onClose'> & { paperSize: PaperSize; printedAt: string }) {
  const aktifList = useMemo(
    () => setoranList.filter((s) => s.status === 'AKTIF'),
    [setoranList]
  );

  const totalNilaiAktif = useMemo(
    () => aktifList.reduce((sum, s) => sum + s.totalRupiah, 0),
    [aktifList]
  );

  const sizeClass =
    paperSize === 'a4' ? 'print-a4' : paperSize === 'a5' ? 'print-a5' : '';

  return (
    <div
      className={`print-sheet rounded-xl border border-dashed border-slate-300 bg-white p-4 text-xs text-slate-900 ${sizeClass}`}
    >
      <div className="border-b border-slate-900 pb-2.5 text-center">
        <div className="text-sm font-extrabold tracking-wide">BANK SAMPAH SI PANDU</div>
        <div className="text-[11px] font-semibold text-slate-700">
          Rekap Struk &amp; Riwayat Setoran Sampah Warga
        </div>
        <div className="text-[10px] text-slate-500">
          Dicetak: {printedAt}
        </div>
      </div>

      {/* Ringkasan Warga */}
      <div className="my-2.5 grid gap-1 border-b border-dashed border-slate-300 pb-2.5 text-[11px] sm:grid-cols-2">
        <div className="flex justify-between gap-2 sm:block">
          <span className="text-slate-500">Nama Warga: </span>
          <strong>
            {namaNasabah} ({kodeNasabah})
          </strong>
        </div>
        {rtRw && (
          <div className="flex justify-between gap-2 sm:block">
            <span className="text-slate-500">Wilayah: </span>
            <strong>{rtRw}</strong>
          </div>
        )}
        <div className="flex justify-between gap-2 sm:block">
          <span className="text-slate-500">Total Sampah: </span>
          <strong>
            {formatAngka(totalSampahKg, 2)} Kg
            {totalSampahUnit > 0 ? ` + ${formatAngka(totalSampahUnit, 1)} Buah` : ''}
          </strong>
        </div>
        <div className="flex justify-between gap-2 sm:block">
          <span className="text-slate-500">Saldo Tabungan Saat Ini: </span>
          <strong className="text-emerald-700">{formatRupiah(saldo)}</strong>
        </div>
      </div>

      {/* Daftar Riwayat Setoran */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-600">
          <span>Riwayat Setoran ({setoranList.length} Nota)</span>
          <span>Aktif: {aktifList.length} Nota</span>
        </div>

        {setoranList.length === 0 ? (
          <div className="py-4 text-center text-slate-500">Belum ada riwayat setoran.</div>
        ) : (
          <div className="divide-y divide-dashed divide-slate-300 border-y border-dashed border-slate-300">
            {setoranList.map((s) => (
              <div
                key={s.id}
                className={`py-2 break-inside-avoid ${
                  s.status === 'DIBATALKAN' ? 'opacity-60' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] font-bold text-slate-900">
                      {s.kodeNota}{' '}
                      <span className="font-sans font-normal text-slate-500">
                        • {formatTanggalPendek(s.tanggal)}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Petugas: {s.petugasNama} • {s.metode === 'TABUNGAN' ? 'Tabungan' : 'Tunai'}
                      {s.status === 'DIBATALKAN' ? ' • DIBATALKAN (VOID)' : ''}
                    </div>
                  </div>
                  <strong
                    className={`shrink-0 ${
                      s.status === 'DIBATALKAN' ? 'line-through text-slate-400' : 'text-emerald-700'
                    }`}
                  >
                    {formatRupiah(s.totalRupiah)}
                  </strong>
                </div>

                <div className="mt-1 space-y-0.5 pl-2">
                  {s.items.map((item) => (
                    <div key={item.id} className="flex justify-between gap-2 text-[11px] text-slate-700">
                      <span>
                        - {item.namaKategori} ({formatAngka(item.jumlah, 2)} {item.satuan} ×{' '}
                        {formatRupiah(item.hargaSatuan)})
                      </span>
                      <span className="shrink-0 font-medium">
                        {formatRupiah(item.subtotalRupiah)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ringkasan Akhir */}
      <div className="mt-2.5 space-y-1 pt-1">
        <div className="flex justify-between text-xs font-extrabold">
          <span>TOTAL NILAI SETORAN AKTIF:</span>
          <span className="text-emerald-700">{formatRupiah(totalNilaiAktif)}</span>
        </div>
        <div className="flex justify-between text-[11px] text-slate-600">
          <span>Saldo Tabungan Tersedia:</span>
          <strong>{formatRupiah(saldo)}</strong>
        </div>
      </div>

      <div className="mt-3 border-t border-slate-900 pt-2 text-center text-[10px] italic text-slate-600">
        &ldquo;Sampah Terpilah, Lingkungan Bersih, Warga Berdaya&rdquo;
      </div>
    </div>
  );
}

export default function PortalHistoryPrintDialog(props: Props) {
  const { open, onClose, ...rest } = props;
  const [paperSize, setPaperSize] = useState<PaperSize>('a4');
  const printedAt = formatTanggalPendek(new Date());

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader className="no-print">
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-emerald-700" />
                Cetak Rekap Riwayat Setoran
              </DialogTitle>
              <div className="inline-flex rounded-lg border p-0.5 text-xs">
                {(['a4', 'a5', 'thermal'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPaperSize(sz)}
                    className={`rounded-md px-2 py-1 font-semibold uppercase ${
                      paperSize === sz ? 'bg-emerald-700 text-white' : 'text-slate-600'
                    }`}
                  >
                    {sz === 'thermal' ? '80mm' : sz}
                  </button>
                ))}
              </div>
            </div>
          </DialogHeader>

          {open && (
            <div className="max-h-[60vh] overflow-y-auto">
              <HistoryPrintContent {...rest} paperSize={paperSize} printedAt={printedAt} />
            </div>
          )}

          <DialogFooter className="no-print">
            <Button type="button" variant="outline" onClick={onClose}>
              Tutup
            </Button>
            <Button type="button" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              <span>Cetak Riwayat</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {open && (
        <PrintPortal>
          <HistoryPrintContent {...rest} paperSize={paperSize} printedAt={printedAt} />
        </PrintPortal>
      )}
    </>
  );
}
