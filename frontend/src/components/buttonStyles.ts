export type ButtonVariant = 'primary' | 'secondary';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-brand-700 text-surface hover:bg-brand-900',
  secondary: 'border border-brand-600 bg-surface text-brand-700 hover:bg-brand-50'
};

// One source of truth for button styling, shared by links and real buttons.
export function buttonClasses(variant: ButtonVariant): string {
  return `inline-flex min-h-[44px] items-center justify-center rounded-md px-5 py-2 text-base font-semibold ${VARIANT_CLASSES[variant]}`;
}
