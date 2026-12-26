import { useState } from 'react';
import { API_BASE_PATH } from '../services/apiClient';

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join('')
    .toUpperCase();

const SIZES = { small: 'h-10 w-10 text-sm', large: 'h-16 w-16 text-xl' } as const;

// The photo, or the person's initials when there is none. Decorative: the name is always
// written next to it. Give it a new `key` to load the photo again.
export function Avatar({ name, src, size = 'small' }: { name: string; src: string; size?: keyof typeof SIZES }) {
  const [missing, setMissing] = useState(false);
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 font-bold text-brand-900 ${SIZES[size]}`}
    >
      {missing ? (
        initials(name)
      ) : (
        <img src={src} alt="" className="h-full w-full object-cover" onError={() => setMissing(true)} />
      )}
    </span>
  );
}

export const memberPhoto = (membershipId: string) => `${API_BASE_PATH}/members/${encodeURIComponent(membershipId)}/photo`;
