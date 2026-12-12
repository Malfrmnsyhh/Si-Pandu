'use client';
// src/components/TopNavbar.tsx

import { signOut } from 'next-auth/react';

interface TopNavbarProps {
  adminName: string;
  tanggalHariIni: string;
}

export default function TopNavbar({ adminName, tanggalHariIni }: TopNavbarProps) {

  return (
    <header
      className="d-flex align-items-center justify-content-between sticky-top"
      style={{
        background: '#ffffff',
        borderBottom: '1px solid #e9ecef',
        padding: '0 1.5rem',
        height: 68,
        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        zIndex: 999,
      }}
    >
      <div className="d-flex align-items-center gap-3">
        <div>
          <h5 className="mb-0 fw-bold" style={{ color: '#1e293b' }}>
            Sistem Pengelolaan Bank Sampah
          </h5>
          <span className="badge bg-light text-muted border small">{tanggalHariIni}</span>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2">
        <div className="dropdown">
          <button
            className="btn btn-light border dropdown-toggle d-flex align-items-center gap-2 py-1 px-2"
            type="button"
            data-bs-toggle="dropdown"
          >
            <span
              className="rounded-circle bg-success text-white d-inline-flex align-items-center justify-content-center"
              style={{ width: 32, height: 32, flexShrink: 0 }}
            >
              <i className="bi bi-person-fill"></i>
            </span>
            <span className="d-none d-md-inline fw-semibold text-dark small">
              {adminName.toUpperCase()}
            </span>
          </button>
          <ul className="dropdown-menu dropdown-menu-end shadow-sm">
            <li><h6 className="dropdown-header">Petugas Admin</h6></li>
            <li>
              <span className="dropdown-item-text text-muted small">
                <i className="bi bi-geo-alt me-1"></i>Sekretariat PKK
              </span>
            </li>
            <li><hr className="dropdown-divider" /></li>
            <li>
              <button
                className="dropdown-item text-danger fw-bold"
                onClick={() => signOut({ callbackUrl: '/login' })}
              >
                <i className="bi bi-box-arrow-right me-2"></i>Keluar (Logout)
              </button>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}
