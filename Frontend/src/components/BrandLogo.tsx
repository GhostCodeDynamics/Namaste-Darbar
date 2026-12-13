import { RESTAURANT_INFO } from '../data/restaurant';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-10 h-10 sm:w-11 sm:h-11',
  md: 'w-14 h-14 sm:w-16 sm:h-16',
  lg: 'w-20 h-20 sm:w-24 sm:h-24',
};

export function BrandLogo({ size = 'sm', className = '' }: BrandLogoProps) {
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden bg-[#0E0A0B] ring-1 ring-[#D4A853]/85 shadow-sm shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={RESTAURANT_INFO.logoUrl}
        alt="Namaste Darbar official circular emblem logo"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center scale-[1.06] select-none"
      />
    </span>
  );
}
