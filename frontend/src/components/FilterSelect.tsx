import { useId } from 'react';

interface FilterOption {
  id: string;
  label: string;
}

interface FilterSelectProps {
  label: string;
  value: string;
  options: readonly FilterOption[];
  allLabel: string;
  onChange: (value: string) => void;
}

// A labeled dropdown with a leading "all" choice whose value is 'all'.
export function FilterSelect({ label, value, options, allLabel, onChange }: FilterSelectProps) {
  const selectId = useId();
  return (
    <div>
      <label htmlFor={selectId} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-[44px] w-full rounded-md border border-ink-muted/40 bg-surface px-3 text-base text-ink"
      >
        <option value="all">{allLabel}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
