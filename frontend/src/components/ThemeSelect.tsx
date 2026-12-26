import { parseThemeChoice, setTheme, THEME_CHOICES, useThemeChoice } from '../theme';
import { SelectField } from './FormField';

const LABELS = { system: 'Same as my device', light: 'Light', dark: 'Dark' } as const;

export function ThemeSelect() {
  const choice = useThemeChoice();
  return (
    <SelectField
      label="Appearance"
      placeholder={null}
      value={choice}
      onChange={(event) => setTheme(parseThemeChoice(event.target.value))}
      options={THEME_CHOICES.map((id) => ({ id, label: LABELS[id] }))}
    />
  );
}
