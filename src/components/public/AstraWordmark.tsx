import Link from 'next/link';

export function AstraWordmark({
  href = '/',
  tone = 'light',
  size = 'default',
}: {
  href?: string;
  tone?: 'light' | 'dark';
  size?: 'default' | 'large';
}) {
  const mainColor = tone === 'light' ? 'text-offwhite' : 'text-charcoal';
  const subColor = tone === 'light' ? 'text-champagne' : 'text-champagne-dark';
  const textSize = size === 'large' ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-[1.7rem]';

  return (
    <Link
      href={href}
      aria-label="Astra Homes — Home"
      className={`inline-flex items-start gap-1.5 select-none group ${mainColor}`}
    >
      <span
        className={`font-editorial tracking-[0.06em] leading-[0.82] font-normal ${textSize}`}
      >
        ASTRA
      </span>
      <span
        className={`font-sans text-[0.55rem] font-semibold tracking-[0.26em] uppercase mt-1 ${subColor} transition-colors group-hover:text-champagne`}
      >
        HOMES
      </span>
    </Link>
  );
}

export function AstraMonogram({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-grid place-items-center bg-charcoal text-offwhite border border-champagne/40 font-editorial text-lg leading-none ${className}`}
    >
      A
    </span>
  );
}
