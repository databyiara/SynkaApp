import React from 'react';
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function GlassCard({ children, className, ...props }: GlassCardProps) {
  return (
    <div 
      className={cn("glass-panel p-6 sm:p-8 relative overflow-hidden group border border-white/5", className)} 
      {...props}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-quantum-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none duration-500" />
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'small';
  children: React.ReactNode;
}

export function Button({ variant = 'primary', children, className, ...props }: ButtonProps) {
  let baseClass = "";
  if (variant === 'primary') baseClass = "cta-btn";
  if (variant === 'ghost') baseClass = "btn-ghost";
  if (variant === 'small') baseClass = "btn-primary-small";

  return (
    <button className={cn(baseClass, className)} {...props}>
      {variant === 'primary' ? <span>{children}</span> : children}
    </button>
  );
}
