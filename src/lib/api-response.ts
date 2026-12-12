// src/lib/api-response.ts
// Standar respons API JSON & validasi parameter query

import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function apiOk<T>(
  data: T,
  options?: { message?: string; pagination?: PaginationMeta; status?: number }
) {
  return NextResponse.json(
    {
      success: true,
      ...(options?.message ? { message: options.message } : {}),
      data,
      ...(options?.pagination ? { pagination: options.pagination } : {}),
    },
    { status: options?.status ?? 200 }
  );
}

export function apiError(
  message: string,
  status = 400,
  details?: Array<{ field: string; message: string }>
) {
  return NextResponse.json(
    {
      success: false,
      error: message,
      ...(details && details.length > 0 ? { details } : {}),
    },
    { status }
  );
}

export function handleApiError(error: unknown, context?: string) {
  if (error instanceof ZodError) {
    const details = error.errors.map((e) => ({
      field: e.path.join('.') || 'body',
      message: e.message,
    }));
    const firstMsg = details[0]?.message || 'Data masukan tidak valid';
    return apiError(firstMsg, 400, details);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(', ')
        : String(error.meta?.target ?? 'data');
      return apiError(`Data duplikat terdeteksi pada kolom: ${target}`, 409);
    }
    if (error.code === 'P2025') {
      return apiError('Data yang diminta tidak ditemukan', 404);
    }
    if (error.code === 'P2003') {
      return apiError('Data terkait masih digunakan oleh catatan lain', 409);
    }
  }

  if (error instanceof SyntaxError && error.message.includes('JSON')) {
    return apiError('Format JSON request tidak valid', 400);
  }

  if (context) {
    console.error(`[${context}]`, error);
  } else {
    console.error('[API Error]', error);
  }

  return apiError('Terjadi kesalahan pada server. Silakan coba lagi.', 500);
}

export function parsePagination(searchParams: URLSearchParams, defaultLimit = 20, maxLimit = 100) {
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const rawLimit = Number.parseInt(searchParams.get('limit') || String(defaultLimit), 10);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, maxLimit) : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function parsePositiveIntId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number.parseInt(raw, 10);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}
