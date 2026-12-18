'use client';
// src/components/DashboardCharts.tsx
// Chart.js Charts untuk Dashboard v2 (Tailwind + shadcn Card, Strict Mode safe)

import { useEffect, useRef } from 'react';
import type { Chart as ChartInstance } from 'chart.js';
import { BarChart3, PieChart } from 'lucide-react';
import { formatAngka, formatRupiah } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface TrenHarianItem {
  tanggal: string;
  totalBerat: number;
  totalNilai: number;
}

export interface DistribusiKategoriItem {
  kategori: string;
  totalBerat: number;
}

interface DashboardChartsProps {
  tren7Hari: TrenHarianItem[];
  distribusiKategori: DistribusiKategoriItem[];
}

function formatLabelTanggal(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
  return localDate.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export default function DashboardCharts({ tren7Hari, distribusiKategori }: DashboardChartsProps) {
  const trenRef = useRef<HTMLCanvasElement>(null);
  const distribusiRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let trenChart: ChartInstance | null = null;
    let distribusiChart: ChartInstance | null = null;

    const loadCharts = async () => {
      const { Chart, registerables } = await import('chart.js');
      if (cancelled) return;
      Chart.register(...registerables);

      if (trenRef.current && tren7Hari.length > 0) {
        Chart.getChart(trenRef.current)?.destroy();
        trenChart = new Chart(trenRef.current, {
          type: 'bar',
          data: {
            labels: tren7Hari.map((t) => formatLabelTanggal(t.tanggal)),
            datasets: [
              {
                label: 'Berat Sampah (Kg)',
                data: tren7Hari.map((t) => Number(t.totalBerat)),
                backgroundColor: 'rgba(56, 163, 165, 0.82)',
                borderColor: '#22577a',
                borderWidth: 1.5,
                borderRadius: 8,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: (ctx) => {
                    const idx = ctx.dataIndex;
                    const item = tren7Hari[idx];
                    if (!item) return `${ctx.parsed.y} Kg`;
                    return [
                      `Berat: ${formatAngka(item.totalBerat, 2)} Kg`,
                      `Nilai: ${formatRupiah(item.totalNilai)}`,
                    ];
                  },
                },
              },
            },
            scales: {
              y: {
                beginAtZero: true,
                ticks: { callback: (v) => `${v} Kg` },
              },
            },
          },
        });
      }

      if (distribusiRef.current && distribusiKategori.length > 0) {
        Chart.getChart(distribusiRef.current)?.destroy();
        distribusiChart = new Chart(distribusiRef.current, {
          type: 'doughnut',
          data: {
            labels: distribusiKategori.map((d) => d.kategori),
            datasets: [
              {
                data: distribusiKategori.map((d) => Number(d.totalBerat)),
                backgroundColor: ['#22577a', '#38a3a5', '#57cc99', '#80ed99', '#f59e0b', '#e11d48'],
                borderWidth: 2,
                borderColor: '#ffffff',
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: 'bottom' },
              tooltip: {
                callbacks: {
                  label: (ctx) => {
                    const val = Number(ctx.parsed) || 0;
                    return ` ${ctx.label}: ${formatAngka(val, 2)} Kg`;
                  },
                },
              },
            },
          },
        });
      }
    };

    loadCharts();

    return () => {
      cancelled = true;
      trenChart?.destroy();
      distribusiChart?.destroy();
    };
  }, [tren7Hari, distribusiKategori]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-emerald-700" />
            Tren Pengumpulan Sampah (7 Hari Terakhir)
          </CardTitle>
          <Badge variant="outline">Kilogram (Kg)</Badge>
        </CardHeader>
        <CardContent>
          <div className="relative h-64">
            {tren7Hari.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <BarChart3 className="h-9 w-9 opacity-30" />
                <span>Belum ada data setoran dalam 7 hari terakhir.</span>
              </div>
            ) : (
              <canvas ref={trenRef} />
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5">
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-sky-700" />
            Komposisi Kategori Sampah (Kg)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative h-64">
            {distribusiKategori.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <PieChart className="h-9 w-9 opacity-30" />
                <span>Belum ada komposisi sampah tercatat.</span>
              </div>
            ) : (
              <canvas ref={distribusiRef} />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
