import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface ListingCardProps {
  to: string;
  title: string;
  description: string;
  badges: ReactNode;
  meta: ReactNode;
}

// The whole card is one link, so the title is the accessible name and the
// tap target is large on phones.
export function ListingCard({ to, title, description, badges, meta }: ListingCardProps) {
  return (
    <Link
      to={to}
      className="flex w-full flex-col gap-2 rounded-lg border border-brand-100 bg-surface p-4 hover:border-brand-500"
    >
      <div className="flex flex-wrap gap-2">{badges}</div>
      <h2 className="text-lg font-semibold text-brand-900">{title}</h2>
      <p className="line-clamp-3 text-ink-muted">{description}</p>
      <p className="mt-auto pt-2 text-sm text-ink-muted">{meta}</p>
    </Link>
  );
}
