import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-[10px] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#FF5A36] focus-visible:outline-offset-2 active:scale-[0.98]';

  const variants = {
    primary: 'bg-[#FF5A36] text-white hover:bg-[#e84b28] shadow-sm shadow-[#FF5A36]/20',
    secondary: 'bg-[#191C24] text-white border border-[#292D37] hover:bg-[#222631] hover:border-[#383D4B]',
    ghost: 'bg-transparent text-[#A4A8B5] hover:text-white hover:bg-[#191C24]',
    danger: 'bg-red-600/90 text-white hover:bg-red-600',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 min-h-[36px]',
    md: 'text-sm px-4 py-2 min-h-[42px]',
    lg: 'text-sm px-6 py-3 min-h-[46px]',
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
