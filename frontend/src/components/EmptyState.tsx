import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  message: string;
  action?: ReactNode;
}

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className="rounded-lg border border-dashed border-brand-500/50 bg-surface p-6 text-center">
      <h2 className="text-lg font-semibold text-brand-900">{title}</h2>
      <p className="mx-auto mt-1 max-w-prose text-ink-muted">{message}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
