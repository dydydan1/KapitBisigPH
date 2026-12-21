import type { ReactNode } from 'react';

export type BadgeTone = 'brand' | 'success' | 'accent' | 'neutral';

const TONE_CLASSES: Record<BadgeTone, string> = {
  brand: 'bg-brand-100 text-brand-900',
  success: 'bg-success-100 text-success-700',
  accent: 'bg-accent-100 text-accent-700',
  neutral: 'border border-brand-100 bg-surface-subtle text-ink-muted'
};

interface BadgeProps {
  tone: BadgeTone;
  children: ReactNode;
}

// Small label used for statuses and offer types. The text always carries the
// meaning; the color only reinforces it.
export function Badge({ tone, children }: BadgeProps) {
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
