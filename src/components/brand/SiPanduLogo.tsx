// src/components/brand/SiPanduLogo.tsx
// Logo vektor resmi Si Pandu v2.0 (diekstrak dari FigCraft 00 — Brand & Assets)

import { useId } from 'react';
import { cn } from '@/lib/utils';

export type SiPanduLogoVariant = 'full' | 'dark' | 'light';
export type SiPanduLogoSize = 'sm' | 'md' | 'lg';

export interface SiPanduLogoProps {
  variant?: SiPanduLogoVariant;
  showSubtitle?: boolean;
  subtitle?: string;
  onDark?: boolean;
  size?: SiPanduLogoSize;
  className?: string;
}

const SIZE_MAP: Record<SiPanduLogoSize, { mark: string; wordmark: string; subtitle: string; gap: string }> = {
  sm: {
    mark: 'h-8 w-8',
    wordmark: 'text-base',
    subtitle: 'text-[10px]',
    gap: 'gap-2',
  },
  md: {
    mark: 'h-9 w-9',
    wordmark: 'text-lg',
    subtitle: 'text-[11px]',
    gap: 'gap-2.5',
  },
  lg: {
    mark: 'h-12 w-12',
    wordmark: 'text-2xl',
    subtitle: 'text-xs',
    gap: 'gap-3',
  },
};

export function SiPanduLogo({
  variant = 'full',
  showSubtitle = false,
  subtitle,
  onDark = false,
  size = 'md',
  className,
}: SiPanduLogoProps) {
  const gradId = useId();
  const s = SIZE_MAP[size];

  const wordmarkColor = variant === 'light' || onDark ? 'text-white' : 'text-baltic-blue-100';
  const subtitleColor = onDark
    ? 'text-emerald-200/80'
    : variant === 'light'
      ? 'text-baltic-blue-800'
      : variant === 'dark'
        ? 'text-baltic-blue-300'
        : 'text-baltic-blue-500';

  const leafFillClass =
    variant === 'full'
      ? 'fill-light-green-500'
      : variant === 'dark'
        ? 'fill-white'
        : 'fill-baltic-blue-100';

  const coinFillClass =
    variant === 'full'
      ? 'fill-white'
      : variant === 'dark'
        ? 'fill-baltic-blue-100'
        : 'fill-light-green-500';

  const ringBgClass =
    variant === 'dark'
      ? 'fill-baltic-blue-100'
      : variant === 'light'
        ? 'fill-brand-emerald-500'
        : undefined;

  return (
    <span className={cn('inline-flex items-center select-none', s.gap, className)}>
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn('shrink-0', s.mark)}
        aria-hidden="true"
      >
        {variant === 'full' && (
          <defs>
            <linearGradient id={gradId} x1="24" y1="0" x2="24" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="rgb(var(--color-baltic-blue-500))" />
              <stop offset="100%" stopColor="rgb(var(--color-tropical-teal-500))" />
            </linearGradient>
          </defs>
        )}
        <rect
          width="48"
          height="48"
          rx="14"
          fill={variant === 'full' ? `url(#${gradId})` : undefined}
          className={ringBgClass}
        />
        {/* Exact FigCraft leaf Bezier curve from 00 — Brand & Assets */}
        <path
          d="M14 34C14 20 24 12 36 12C36 26 28 36 14 36V34Z"
          className={leafFillClass}
        />
        {/* Exact FigCraft coin dot */}
        <circle cx="29" cy="24" r="5" className={coinFillClass} />
      </svg>

      <span className="flex flex-col leading-none">
        <span className={cn('font-extrabold tracking-tight', s.wordmark, wordmarkColor)}>
          SIPANDU
        </span>
        {showSubtitle && (
          <span className={cn('mt-0.5 font-semibold tracking-tight', s.subtitle, subtitleColor)}>
            {subtitle ?? 'Bank Sampah Terpadu'}
          </span>
        )}
      </span>
    </span>
  );
}

export default SiPanduLogo;
