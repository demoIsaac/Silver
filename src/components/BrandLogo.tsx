import { useData } from '../context/DataContext';

export const OFFICIAL_LOGO_URL = '/assets/aistudio/Silver_Health_Official_Logo_9a337ad7.png';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'light';
  showWordmark?: boolean;
  className?: string;
  srcOverride?: string;
}

export function BrandLogo({
  size = 'md',
  variant = 'default',
  className = '',
  srcOverride,
}: BrandLogoProps) {
  const { settings } = useData();
  const logoSrc = srcOverride || settings.logoUrl || OFFICIAL_LOGO_URL;

  const heightClass =
    size === 'lg' ? 'h-12 sm:h-14' : size === 'sm' ? 'h-8 sm:h-9' : 'h-10 sm:h-11';

  if (variant === 'light') {
    return (
      <span
        className={`inline-flex items-center shrink-0 rounded-xl bg-white px-3.5 py-2 shadow-xs ${className}`}
      >
        <img
          src={logoSrc}
          alt="Silver Health Awareness Initiatives"
          className={`${heightClass} w-auto object-contain select-none`}
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center shrink-0 ${className}`}>
      <img
        src={logoSrc}
        alt="Silver Health Awareness Initiatives"
        className={`${heightClass} w-auto object-contain select-none`}
      />
    </span>
  );
}
