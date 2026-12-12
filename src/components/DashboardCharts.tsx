'use client';
// src/components/DashboardCharts.tsx
// Chart.js Charts untuk Dashboard (Client Component)

import { useEffect, useRef } from 'react';
import type { Chart as ChartInstance } from 'chart.js';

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

      // Tren Chart (7 Hari Terakhir)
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
                backgroundColor: 'rgba(25, 135, 84, 0.7)',
                borderColor: '#198754',
                borderWidth: 2,
                borderRadius: 6,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              y: {
                beginAtZero: true,
                ticks: { callback: (v) => `${v} Kg` },
              },
            },
          },
        });
      }

      // Distribusi Donut Chart
      if (distribusiRef.current && distribusiKategori.length > 0) {
        Chart.getChart(distribusiRef.current)?.destroy();
        distribusiChart = new Chart(distribusiRef.current, {
          type: 'doughnut',
          data: {
            labels: distribusiKategori.map((d) => d.kategori),
            datasets: [
              {
                data: distribusiKategori.map((d) => Number(d.totalBerat)),
                backgroundColor: ['#198754', '#0d6efd', '#ffc107', '#dc3545', '#20c997', '#6f42c1'],
                borderWidth: 2,
                borderColor: '#fff',
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } },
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
    <div className="row g-4 mb-4">
      <div className="col-lg-7">
        <div className="content-card h-100">
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h6 className="fw-bold text-dark mb-0">
              <i className="bi bi-graph-up text-success me-2"></i>Tren Pengumpulan Sampah (7 Hari Terakhir)
            </h6>
            <span className="badge bg-light text-muted border">Kilogram (Kg)</span>
          </div>
          <div style={{ height: 260, position: 'relative' }}>
            {tren7Hari.length === 0 ? (
              <div className="h-100 d-flex flex-column align-items-center justify-content-center text-muted small">
                <i className="bi bi-bar-chart fs-2 mb-2 opacity-50"></i>
                <span>Belum ada data setoran dalam 7 hari terakhir.</span>
              </div>
            ) : (
              <canvas ref={trenRef}></canvas>
            )}
          </div>
        </div>
      </div>
      <div className="col-lg-5">
        <div className="content-card h-100">
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h6 className="fw-bold text-dark mb-0">
              <i className="bi bi-pie-chart text-primary me-2"></i>Komposisi Jenis Sampah
            </h6>
          </div>
          <div style={{ height: 260, position: 'relative' }}>
            {distribusiKategori.length === 0 ? (
              <div className="h-100 d-flex flex-column align-items-center justify-content-center text-muted small">
                <i className="bi bi-pie-chart fs-2 mb-2 opacity-50"></i>
                <span>Belum ada komposisi sampah tercatat.</span>
              </div>
            ) : (
              <canvas ref={distribusiRef}></canvas>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
