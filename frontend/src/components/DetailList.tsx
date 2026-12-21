import type { ReactNode } from 'react';

interface DetailListProps {
  items: readonly { label: string; value: ReactNode }[];
}

// Label and value pairs for detail pages. Stacks on phones, two columns from
// the small breakpoint up.
export function DetailList({ items }: DetailListProps) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[10rem_1fr]">
      {items.map((item) => (
        <div key={item.label} className="contents">
          <dt className="text-sm font-medium text-ink-muted">{item.label}</dt>
          <dd className="text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
