interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ variant = 'dark', size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 32;
  const textClass =
    variant === 'light'
      ? 'text-white'
      : 'text-slate-900';

  const subTextClass =
    variant === 'light'
      ? 'text-sky-200/80'
      : 'text-slate-500';

  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="9" fill="#0F2942" />
        <path
          d="M18 7C11.9249 7 7 11.9249 7 18C7 24.0751 11.9249 29 18 29V18H29C29 11.9249 24.0751 7 18 7Z"
          fill="#38BDF8"
          fillOpacity="0.9"
        />
        <path
          d="M20 20V28.8C24.8 27.9 28.4 23.9 28.9 20H20Z"
          fill="#10B981"
        />
        <circle cx="18" cy="18" r="3.2" fill="#FFFFFF" />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight whitespace-nowrap ${
            size === 'lg' ? 'text-xl' : 'text-base'
          } ${textClass}`}
        >
          SegmaPlan
        </span>
        {size === 'lg' && (
          <span className={`text-[11px] mt-1 font-medium ${subTextClass}`}>
            Campaign & Audience Intelligence
          </span>
        )}
      </div>
    </div>
  );
}
