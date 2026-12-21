import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { buttonClasses } from './buttonStyles';
import type { ButtonVariant } from './buttonStyles';

interface ButtonLinkProps {
  to: string;
  variant?: ButtonVariant;
  children: ReactNode;
}

// A link styled as a button, for navigation.
export function ButtonLink({ to, variant = 'primary', children }: ButtonLinkProps) {
  return (
    <Link to={to} className={buttonClasses(variant)}>
      {children}
    </Link>
  );
}
