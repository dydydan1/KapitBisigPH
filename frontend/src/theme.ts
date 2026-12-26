// Light or dark. "system" follows the device. The choice is kept in this browser only.
import { useSyncExternalStore } from 'react';

export const THEME_CHOICES = ['system', 'light', 'dark'] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];

const KEY = 'kb-theme';
const listeners = new Set<() => void>();
let choice: ThemeChoice = 'system';

export const parseThemeChoice = (value: string | null): ThemeChoice =>
  THEME_CHOICES.find((option) => option === value) ?? 'system';

export const resolveTheme = (selected: ThemeChoice, systemDark: boolean): 'light' | 'dark' =>
  selected === 'system' ? (systemDark ? 'dark' : 'light') : selected;

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)');

function apply() {
  document.documentElement.dataset.theme = resolveTheme(choice, systemDark().matches);
  listeners.forEach((listener) => listener());
}

// Storage can be blocked by the browser. The theme then lasts until the page is closed.
function stored(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setTheme(next: ThemeChoice) {
  choice = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    // Not saved: see stored().
  }
  apply();
}

export function startTheme() {
  choice = parseThemeChoice(stored());
  apply();
  systemDark().addEventListener('change', apply);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useThemeChoice = () => useSyncExternalStore(subscribe, () => choice, () => choice);

// The theme on screen now, whether it was chosen or comes from the device.
export const useShownTheme = () =>
  useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'),
    () => 'light' as const
  );
