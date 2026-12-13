import React from 'react';

export interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  onClick?: () => void;
  className?: string;
}

const SIZE_MAP = {
  sm: {
    box: 'w-9 h-9 rounded-xl',
    icon: 'w-5 h-5',
    title: 'text-base sm:text-lg',
    subtitle: 'text-[10px]',
    gap: 'gap-2.5',
  },
  md: {
    box: 'w-11 h-11 rounded-xl',
    icon: 'w-6 h-6',
    title: 'text-xl sm:text-2xl',
    subtitle: 'text-[11px]',
    gap: 'gap-3',
  },
  lg: {
    box: 'w-12 h-12 rounded-2xl',
    icon: 'w-7 h-7',
    title: 'text-2xl sm:text-3xl',
    subtitle: 'text-xs',
    gap: 'gap-3.5',
  },
};

const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'sm',
  showSubtitle = false,
  onClick,
  className = '',
}) => {
  const styles = SIZE_MAP[size];

  const inner = (
    <span className={`inline-flex items-center ${styles.gap} select-none ${className}`}>
      <span
        className={`${styles.box} relative flex items-center justify-center bg-gradient-to-br from-cyan-500 via-sky-500 to-indigo-600 text-white shadow-md shadow-cyan-500/25 ring-1 ring-white/25 shrink-0`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" fill="none" className={styles.icon} stroke="currentColor" strokeWidth={1.9}>
          <rect x="6" y="6" width="12" height="12" rx="2.5" className="fill-white/10" />
          <path strokeLinecap="round" d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M12.5 8.5L10 12h4l-2.5 3.5" />
        </svg>
      </span>

      <span className="flex flex-col text-left leading-none">
        <span className={`font-brand font-bold tracking-tight ${styles.title} flex items-baseline gap-1.5`}>
          <span className="bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-600 dark:from-cyan-300 dark:via-sky-300 dark:to-indigo-400 bg-clip-text text-transparent">
            AI
          </span>
          <span className="text-gray-900 dark:text-white">Proto</span>
          <span className="text-cyan-600 dark:text-cyan-400">School</span>
        </span>
        {showSubtitle && (
          <span className={`${styles.subtitle} font-semibold tracking-wider uppercase text-gray-500 dark:text-gray-400 mt-1`}>
            Interactive Hardware Lab
          </span>
        )}
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-transform hover:scale-[1.01]"
        aria-label="AI Proto School Home"
      >
        {inner}
      </button>
    );
  }

  return inner;
};

export default BrandLogo;
