// src/lib/export.ts
// Utilitas ekspor Excel (.xlsx via ExcelJS) & CSV aman (anti CSV Formula Injection / CWE-1236)

import ExcelJS from 'exceljs';

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Netralkan nilai sel string yang diawali karakter formula Excel (=, +, -, @, tab, CR)
 */
export function sanitizeSpreadsheetCell(value: unknown): string | number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (FORMULA_PREFIX.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function buildSafeCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const escapeCell = (val: unknown) => {
    const safe = sanitizeSpreadsheetCell(val);
    return `"${String(safe).replace(/"/g, '""')}"`;
  };

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  // BOM UTF-8 agar Excel Indonesia langsung mengenali encoding dengan benar
  return '\uFEFF' + lines.join('\r\n');
}

export async function buildExcelBuffer(params: {
  sheetName: string;
  title: string;
  headers: string[];
  rows: Array<Array<unknown>>;
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Si Pandu PKK v2.0';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(params.sheetName.slice(0, 31));

  // Baris Judul
  sheet.mergeCells(1, 1, 1, params.headers.length);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = params.title;
  titleCell.font = { bold: true, size: 13, color: { argb: 'FF065F46' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  sheet.getRow(1).height = 26;

  // Baris Header
  const headerRow = sheet.addRow(params.headers);
  headerRow.height = 22;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF065F46' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      right: { style: 'thin', color: { argb: 'FFD1D5DB' } },
    };
  });

  // Baris Data (disanitasi)
  for (const row of params.rows) {
    const safeRow = row.map((v) => sanitizeSpreadsheetCell(v));
    const added = sheet.addRow(safeRow);
    added.eachCell((cell) => {
      cell.font = { size: 10 };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      };
    });
  }

  // Auto-width kolom
  sheet.columns.forEach((col, i) => {
    const headerLen = params.headers[i]?.length ?? 10;
    let maxLen = headerLen;
    for (const r of params.rows) {
      const len = String(r[i] ?? '').length;
      if (len > maxLen) maxLen = len;
    }
    col.width = Math.min(42, Math.max(12, maxLen + 4));
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
