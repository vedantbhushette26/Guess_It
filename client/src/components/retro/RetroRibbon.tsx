import type { ReactNode } from 'react';

interface RetroRibbonProps {
  children: ReactNode;
  variant?: 'dark' | 'taupe';
  size?: 'md' | 'sm';
  className?: string;
}

export function RetroRibbon({
  children,
  variant = 'dark',
  size = 'md',
  className = '',
}: RetroRibbonProps) {
  const isDark = variant === 'dark';
  const mainBg = isDark ? 'bg-[#403631] text-[#F8F3EA]' : 'bg-[#8D7D69] text-[#F8F3EA]';
  const tailBg = isDark ? 'bg-[#2C2420]' : 'bg-[#766755]';
  const padding = size === 'md' ? 'px-6 sm:px-10 py-2 text-sm sm:text-base' : 'px-5 py-1.5 text-xs';

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      {/* Left folded tail */}
      <span
        aria-hidden="true"
        className={`hidden sm:block h-full w-6 -mr-2 translate-y-1.5 retro-ribbon-tail-left ${tailBg}`}
        style={{ height: size === 'md' ? '34px' : '26px' }}
      />
      <div
        className={`relative z-10 inline-flex items-center gap-3 font-heading font-extrabold uppercase tracking-[0.14em] shadow-md ${mainBg} ${padding}`}
      >
        <span aria-hidden="true" className="text-[11px] opacity-90">
          ★
        </span>
        <span>{children}</span>
        <span aria-hidden="true" className="text-[11px] opacity-90">
          ★
        </span>
      </div>
      {/* Right folded tail */}
      <span
        aria-hidden="true"
        className={`hidden sm:block h-full w-6 -ml-2 translate-y-1.5 retro-ribbon-tail-right ${tailBg}`}
        style={{ height: size === 'md' ? '34px' : '26px' }}
      />
    </div>
  );
}
