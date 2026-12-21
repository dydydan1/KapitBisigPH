import type { ReactNode } from 'react';
import { buttonClasses } from './buttonStyles';
import type { ButtonVariant } from './buttonStyles';

interface ButtonProps {
  onClick: () => void;
  disabled?: boolean;
  variant?: ButtonVariant;
  children: ReactNode;
}

// A real button, for actions on the page itself such as clearing filters.
export function Button({ onClick, disabled = false, variant = 'secondary', children }: ButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${buttonClasses(variant)} disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {children}
    </button>
  );
}
