/* ============================================================
   BUTTON — consistent control component
   ============================================================
   Rules:
   - Min-height: control-height-md (32px)
   - Min-width: control-min-width (64px)
   - Only 1 primary CTA per panel
   - Lives in panel header (secondary) or footer (primary)
   ============================================================ */

import { type FC, type ButtonHTMLAttributes } from 'react';
import './Button.css';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'cta' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button: FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className = '',
  ...rest
}) => {
  return (
    <button
      className={`btn btn--${variant} btn--${size} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <span className="btn__spinner" /> : children}
    </button>
  );
};
