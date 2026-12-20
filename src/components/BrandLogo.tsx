interface BrandLogoProps {
  size?: number;
  className?: string;
}

export function BrandLogo({ size = 28, className = "" }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="16" className="fill-slate-900 dark:fill-slate-900" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        className="stroke-sky-500/40"
        strokeWidth="2"
      />
      <path
        d="M39 16v22a11 11 0 1 1-22 0"
        stroke="#38bdf8"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <circle cx="39" cy="16" r="3.5" fill="#7dd3fc" />
      <path
        d="M28 24h0"
        stroke="#38bdf8"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
