import { useId } from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export function BrandLogo({ size = 28, className = "" }: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`j-bg-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="55%" stopColor="#090f20" />
          <stop offset="100%" stopColor="#1b1340" />
        </linearGradient>
        <linearGradient id={`j-ring-${uid}`} x1="2" y1="2" x2="62" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id={`j-mark-${uid}`} x1="18" y1="14" x2="42" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#j-bg-${uid})`} />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14.5"
        stroke={`url(#j-ring-${uid})`}
        strokeWidth="2"
      />
      <path
        d="M39.5 16.5v21a11.2 11.2 0 1 1-22.4 0"
        stroke={`url(#j-mark-${uid})`}
        strokeWidth="5.6"
        strokeLinecap="round"
      />
      <circle cx="39.5" cy="16.5" r="3.6" fill="#a5f3fc" />
      <circle cx="28.3" cy="26.2" r="2.3" fill="#818cf8" />
    </svg>
  );
}
