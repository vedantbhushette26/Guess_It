import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface RetroButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary';
  shape?: 'rect' | 'hex';
  stars?: boolean;
}

export function RetroButton({
  children,
  variant = 'primary',
  shape = 'rect',
  stars = false,
  className = '',
  disabled,
  ...props
}: RetroButtonProps) {
  const isPrimary = variant === 'primary';
  const colors = isPrimary
    ? 'bg-[#403631] text-[#F8F3EA] hover:bg-[#52453E] active:translate-y-px border-[#6B5B50]'
    : 'bg-[#E7DDCE] text-[#403631] hover:bg-[#DFD2BF] active:translate-y-px border-[#B6A58F]';
  const innerBorder = isPrimary ? 'border-[#E7DDCE]/45' : 'border-[#6B5B50]/55';

  if (shape === 'hex') {
    return (
      <button
        disabled={disabled}
        className={`group relative inline-flex min-h-[44px] items-center justify-center px-7 py-2.5 font-heading text-xs sm:text-sm font-extrabold uppercase tracking-[0.12em] shadow-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#403631] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F0E8] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer retro-hex-btn ${colors} ${className}`}
        {...props}
      >
        <span className="inline-flex items-center justify-center gap-2">
          {stars && <span aria-hidden="true" className="text-[10px]">★</span>}
          <span className="inline-flex items-center justify-center gap-2">{children}</span>
          {stars && <span aria-hidden="true" className="text-[10px]">★</span>}
        </span>
      </button>
    );
  }

  return (
    <button
      disabled={disabled}
      className={`inline-flex min-h-[44px] items-center justify-center rounded-sm border p-1 shadow-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#403631] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F5F0E8] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${colors} ${className}`}
      {...props}
    >
      <span
        className={`inline-flex w-full h-full items-center justify-center gap-2 border border-dotted px-4 py-1.5 font-heading text-xs sm:text-sm font-extrabold uppercase tracking-[0.1em] ${innerBorder}`}
      >
        {stars && <span aria-hidden="true" className="text-[10px]">★</span>}
        {children}
        {stars && <span aria-hidden="true" className="text-[10px]">★</span>}
      </span>
    </button>
  );
}
