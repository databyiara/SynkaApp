import React from 'react';
import { cn } from '../../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'small';
  children: React.ReactNode;
}

export function Button({ variant = 'primary', className, children, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        variant === 'primary' && 'cta-btn',
        variant === 'ghost' && 'btn-ghost',
        variant === 'small' && 'btn-primary-small',
        className
      )}
      {...props}
    >
      {variant === 'primary' ? <span>{children}</span> : children}
    </button>
  );
}
