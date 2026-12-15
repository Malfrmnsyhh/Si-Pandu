'use client';
// src/components/features/PrintPortal.tsx
// Merender area cetak langsung di bawah document.body agar terbebas dari transform/overflow Radix Dialog saat @media print

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export default function PrintPortal({ children }: { children: React.ReactNode }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    let el = document.getElementById('print-portal-root');
    if (!el) {
      el = document.createElement('div');
      el.id = 'print-portal-root';
      el.className = 'hidden print:block';
      document.body.appendChild(el);
    }
    setContainer(el);
  }, []);

  if (!container) return null;
  return createPortal(children, container);
}
