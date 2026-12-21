import type { ReactNode } from 'react';
import { buttonClasses } from './buttonStyles';
import type { ButtonVariant } from './buttonStyles';

interface ButtonProps {
  onClick: () => void;
  variant?: ButtonVariant;
  children: ReactNode;
}

// A real button, for actions on the page itself such as clearing filters.
export function Button({ onClick, variant = 'secondary', children }: ButtonProps) {
  return (
    <button type="button" onClick={onClick} className={buttonClasses(variant)}>
      {children}
    </button>
  );
}
