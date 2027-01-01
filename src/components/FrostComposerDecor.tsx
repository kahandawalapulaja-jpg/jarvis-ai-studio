/**
 * Decorative frosted ice-blue glass accents & 4 charming gliding winter companions
 * closely inspired by the user's reference composer aesthetic.
 * Pure CSS + inline SVG (zero network requests, pointer-events-none).
 */
export function FrostComposerDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px]"
    >
      {/* Subtle icy top specular glaze */}
      <div className="absolute inset-x-3 top-0 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-white/95 to-transparent dark:via-sky-200/45" />

      {/* Top-right intricate crystalline frost branch */}
      <svg
        viewBox="0 0 210 100"
        className="absolute -right-2 -top-2 h-24 w-48 text-sky-500/45 dark:text-sky-200/25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M210 2 L148 34 L106 46 L72 52" />
        <path d="M182 16 L176 2 M182 16 L198 18" />
        <path d="M164 25 L160 10 M164 25 L178 34" />
        <path d="M142 36 L133 21 M142 36 L151 49" />
        <path d="M122 42 L113 30 M122 42 L128 56" />
        <path d="M210 28 L170 52 L146 76" />
        <path d="M188 41 L181 29 M188 41 L202 45" />
        <path d="M166 56 L157 46 M166 56 L174 68" />
        <path d="M210 58 L184 74" />
      </svg>

      {/* Top-left delicate frost etching */}
      <svg
        viewBox="0 0 110 60"
        className="absolute -left-1 -top-1 h-14 w-28 text-sky-400/40 dark:text-sky-200/20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      >
        <path d="M0 10 L26 22 L48 26" />
        <path d="M16 17 L20 6 M16 17 L10 28" />
        <path d="M32 23 L37 12 M32 23 L29 36" />
      </svg>

      {/* Sweeping white etched ice-skate ribbon trails across the glass */}
      <svg
        viewBox="0 0 720 110"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full text-white/75 dark:text-sky-200/22"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
      >
        <path
          d="M-10 74 Q 120 66, 250 86 T 510 78 Q 615 74, 730 92"
          strokeWidth="1.5"
          strokeDasharray="10 6 3 6"
          opacity="0.7"
        />
        <path
          d="M40 94 Q 190 78, 340 92 T 660 80"
          strokeWidth="1.15"
          opacity="0.55"
        />
        <path
          d="M215 10 L 265 98"
          strokeWidth="1.2"
          strokeDasharray="2 4"
          opacity="0.45"
        />
        <path
          d="M492 8 L 456 96"
          strokeWidth="1.1"
          strokeDasharray="3 5"
          opacity="0.35"
        />
      </svg>

      {/* Soft diagonal sunlit ice shimmer */}
      <div className="frost-glint absolute -top-8 left-[22%] h-28 w-32 -rotate-12 bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-sky-200/12" />

      {/* Crisp 4-point diamond star sparkles */}
      <svg
        viewBox="0 0 16 16"
        className="frost-sparkle absolute left-[16%] top-[22%] h-2.5 w-2.5 text-white drop-shadow-[0_0_4px_rgba(255,255,255,0.9)] dark:text-sky-200/80"
        fill="currentColor"
      >
        <path d="M8 0 L9.4 6.6 L16 8 L9.4 9.4 L8 16 L6.6 9.4 L0 8 L6.6 6.6 Z" />
      </svg>
      <svg
        viewBox="0 0 16 16"
        className="frost-sparkle absolute right-[21%] top-[19%] h-2 w-2 text-white/90 delay-300 dark:text-cyan-200/75"
        fill="currentColor"
      >
        <path d="M8 0 L9.4 6.6 L16 8 L9.4 9.4 L8 16 L6.6 9.4 L0 8 L6.6 6.6 Z" />
      </svg>
      <svg
        viewBox="0 0 16 16"
        className="frost-sparkle absolute left-[48%] top-[34%] h-2 w-2 text-sky-50/95 delay-700 dark:text-white/55"
        fill="currentColor"
      >
        <path d="M8 0 L9.4 6.6 L16 8 L9.4 9.4 L8 16 L6.6 9.4 L0 8 L6.6 6.6 Z" />
      </svg>
      <span className="frost-sparkle absolute right-[38%] top-[28%] h-1 w-1 rounded-full bg-white/90 delay-500 dark:bg-sky-200/60" />

      {/* 1) Sage-green hooded traveler with patterned warm scarf */}
      <div className="frost-skater-a absolute bottom-1 left-0 flex items-end gap-0.5">
        <span className="mb-1 h-[2px] w-9 rounded-full bg-gradient-to-r from-transparent via-white/55 to-white/90 dark:via-sky-200/25 dark:to-sky-200/65" />
        <svg viewBox="0 0 32 34" className="h-[27px] w-[26px] drop-shadow-[0_2px_2px_rgba(14,116,144,0.3)]">
          {/* Ice contact shadow */}
          <ellipse cx="16" cy="31" rx="8" ry="2" fill="rgba(15,23,42,0.22)" />
          {/* Fluttering warm beige-brown striped scarf */}
          <path d="M12 16 Q5 14 2 19 Q5 21 10 18.5 Z" fill="#a8a29e" className="frost-scarf" />
          <path d="M9 16.5 L5 18.5" stroke="#fde68a" strokeWidth="1" className="frost-scarf" />
          {/* Sage-green winter parka */}
          <rect x="10.5" y="16" width="11" height="10.5" rx="3.4" fill="#64748b" />
          <rect x="12" y="16.5" width="8" height="9.5" rx="2.6" fill="#7c9082" />
          {/* Cream fur trim */}
          <rect x="14.5" y="16" width="3" height="10" rx="1" fill="#f1f5f9" />
          {/* Tiny mittens */}
          <circle cx="9.8" cy="21" r="1.7" fill="#475569" />
          <circle cx="22.2" cy="21" r="1.7" fill="#475569" />
          {/* Skating boots + blades */}
          <rect x="11.5" y="26.5" width="3.5" height="3" rx="1" fill="#1e293b" />
          <rect x="17" y="26.5" width="3.5" height="3" rx="1" fill="#1e293b" />
          <line x1="10.5" y1="30" x2="15.8" y2="30" stroke="#e0f2fe" strokeWidth="1" strokeLinecap="round" />
          <line x1="16.2" y1="30" x2="21.5" y2="30" stroke="#e0f2fe" strokeWidth="1" strokeLinecap="round" />
          {/* Head + ear-flap hood */}
          <circle cx="16" cy="10.8" r="6" fill="#526558" />
          <circle cx="16" cy="11.8" r="4.1" fill="#fde6d2" />
          {/* Eyes + rosy cheeks */}
          <circle cx="14.4" cy="11.5" r="0.8" fill="#0f172a" />
          <circle cx="17.6" cy="11.5" r="0.8" fill="#0f172a" />
          <circle cx="13.4" cy="13" r="0.7" fill="#fda4af" opacity="0.65" />
          <circle cx="18.6" cy="13" r="0.7" fill="#fda4af" opacity="0.65" />
          {/* Fluffy pom-pom */}
          <circle cx="16" cy="4" r="2.1" fill="#f8fafc" />
        </svg>
      </div>

      {/* 2) Cobalt-blue winter coat kid with cream scarf & pom-pom beanie */}
      <div className="frost-skater-b absolute bottom-1 left-0 flex items-end gap-0.5">
        <span className="mb-1 h-[2px] w-8 rounded-full bg-gradient-to-r from-transparent via-white/55 to-white/90 dark:via-sky-200/25 dark:to-sky-200/65" />
        <svg viewBox="0 0 32 34" className="h-[27px] w-[26px] drop-shadow-[0_2px_2px_rgba(14,116,144,0.3)]">
          <ellipse cx="16" cy="31" rx="8" ry="2" fill="rgba(15,23,42,0.22)" />
          {/* Fluttering golden-cream scarf */}
          <path d="M12 16 Q5 13 2 17 Q6 19.5 11 18 Z" fill="#f59e0b" className="frost-scarf" />
          <path d="M8 16 L4.5 17" stroke="#fef3c7" strokeWidth="1" className="frost-scarf" />
          {/* Cozy cobalt winter coat */}
          <rect x="9.8" y="16" width="12.4" height="10.5" rx="3.8" fill="#2563eb" />
          {/* Cream collar & button row */}
          <path d="M12 16.2 L16 20.8 L20 16.2" fill="#fef3c7" />
          <circle cx="16" cy="22.5" r="0.7" fill="#dbeafe" />
          <circle cx="16" cy="24.8" r="0.7" fill="#dbeafe" />
          {/* Mittens */}
          <circle cx="9.2" cy="21" r="1.7" fill="#f59e0b" />
          <circle cx="22.8" cy="21" r="1.7" fill="#f59e0b" />
          {/* Boots + blades */}
          <rect x="11.5" y="26.5" width="3.5" height="3" rx="1" fill="#0f172a" />
          <rect x="17" y="26.5" width="3.5" height="3" rx="1" fill="#0f172a" />
          <line x1="10.5" y1="30" x2="15.8" y2="30" stroke="#e0f2fe" strokeWidth="1" strokeLinecap="round" />
          <line x1="16.2" y1="30" x2="21.5" y2="30" stroke="#e0f2fe" strokeWidth="1" strokeLinecap="round" />
          {/* Knit hat */}
          <circle cx="16" cy="10.5" r="6" fill="#1e3a8a" />
          <rect x="10.5" y="7.8" width="11" height="2.4" rx="1.2" fill="#3b82f6" />
          <circle cx="16" cy="12" r="4.1" fill="#fde6d2" />
          <circle cx="14.4" cy="11.7" r="0.8" fill="#0f172a" />
          <circle cx="17.6" cy="11.7" r="0.8" fill="#0f172a" />
          <circle cx="13.2" cy="13.2" r="0.8" fill="#fda4af" opacity="0.75" />
          <circle cx="18.8" cy="13.2" r="0.8" fill="#fda4af" opacity="0.75" />
          <circle cx="16" cy="3.8" r="2.2" fill="#f8fafc" />
        </svg>
      </div>

      {/* 3) Forest-teal parka traveler with vibrant tangerine beanie (right pair) */}
      <div className="frost-skater-d absolute bottom-1 right-0 flex flex-row-reverse items-end gap-0.5">
        <span className="mb-1 h-[2px] w-7 rounded-full bg-gradient-to-l from-transparent via-white/55 to-white/90 dark:via-sky-200/25 dark:to-sky-200/65" />
        <svg viewBox="0 0 32 34" className="h-[27px] w-[26px] drop-shadow-[0_2px_2px_rgba(14,116,144,0.3)]">
          <ellipse cx="16" cy="31" rx="7.8" ry="2" fill="rgba(15,23,42,0.22)" />
          {/* Tangerine-white trailing scarf */}
          <path d="M20 16 Q27 13.5 30 17.5 Q26 20 21 18 Z" fill="#f97316" className="frost-scarf-r" />
          <path d="M23 16.5 L27 17.5" stroke="#fff7ed" strokeWidth="1" className="frost-scarf-r" />
          {/* Teal winter coat */}
          <rect x="10.2" y="16" width="11.6" height="10.5" rx="3.4" fill="#0f766e" />
          <rect x="14.5" y="16" width="3" height="10" rx="1" fill="#f1f5f9" />
          <circle cx="9.6" cy="21" r="1.6" fill="#115e59" />
          <circle cx="22.4" cy="21" r="1.6" fill="#115e59" />
          {/* Boots + blades */}
          <rect x="11.5" y="26.5" width="3.5" height="3" rx="1" fill="#1e293b" />
          <rect x="17" y="26.5" width="3.5" height="3" rx="1" fill="#1e293b" />
          <line x1="10.5" y1="30" x2="15.8" y2="30" stroke="#e0f2fe" strokeWidth="1" strokeLinecap="round" />
          <line x1="16.2" y1="30" x2="21.5" y2="30" stroke="#e0f2fe" strokeWidth="1" strokeLinecap="round" />
          {/* Warm tangerine beanie */}
          <circle cx="16" cy="10.5" r="6" fill="#ea580c" />
          <rect x="10.4" y="8" width="11.2" height="2.2" rx="1.1" fill="#fb923c" />
          <circle cx="16" cy="12" r="4.1" fill="#fde6d2" />
          <circle cx="14.4" cy="11.7" r="0.8" fill="#0f172a" />
          <circle cx="17.6" cy="11.7" r="0.8" fill="#0f172a" />
          <circle cx="13.2" cy="13.1" r="0.7" fill="#fda4af" opacity="0.7" />
          <circle cx="18.8" cy="13.1" r="0.7" fill="#fda4af" opacity="0.7" />
          <circle cx="16" cy="3.9" r="2.1" fill="#fff7ed" />
        </svg>
      </div>

      {/* 4) Cute white-and-cyan JARVIS mini companion robot */}
      <div className="frost-skater-c absolute bottom-1 right-0 flex flex-row-reverse items-end gap-0.5">
        <span className="mb-1 h-[2px] w-8 rounded-full bg-gradient-to-l from-transparent via-cyan-200/65 to-white/95 dark:via-sky-300/25 dark:to-sky-200/65" />
        <svg viewBox="0 0 32 34" className="h-[26px] w-[25px] drop-shadow-[0_2px_3px_rgba(14,165,233,0.35)]">
          <ellipse cx="16" cy="31" rx="7" ry="1.9" fill="rgba(14,116,144,0.22)" />
          {/* Little fluttering cyan scarf */}
          <path d="M20 15.8 Q26 14 29 17.2 Q25 19 20.5 17.5 Z" fill="#38bdf8" className="frost-scarf-r" />
          {/* Compact white chassis */}
          <rect x="10.2" y="15.5" width="11.6" height="10.5" rx="3.5" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.9" />
          {/* Glowing chest core */}
          <rect x="12.5" y="18.5" width="7" height="3.2" rx="1.6" fill="#0f172a" />
          <rect x="13.8" y="19.3" width="4.4" height="1.6" rx="0.8" fill="#38bdf8" />
          {/* Feet + cyan skate shimmer */}
          <rect x="11.8" y="26.2" width="3.2" height="2.8" rx="1" fill="#334155" />
          <rect x="17" y="26.2" width="3.2" height="2.8" rx="1" fill="#334155" />
          <line x1="10.8" y1="29.8" x2="15.8" y2="29.8" stroke="#7dd3fc" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="16.2" y1="29.8" x2="21.2" y2="29.8" stroke="#7dd3fc" strokeWidth="1.2" strokeLinecap="round" />
          {/* Rounded visor head */}
          <rect x="9.2" y="6.8" width="13.6" height="9" rx="3.8" fill="#ffffff" stroke="#94a3b8" strokeWidth="0.9" />
          <rect x="11.2" y="9.2" width="9.6" height="4.2" rx="2" fill="#0f172a" />
          {/* Expressive glowing cyan eyes */}
          <circle cx="13.8" cy="11.3" r="1.15" fill="#38bdf8" />
          <circle cx="18.2" cy="11.3" r="1.15" fill="#38bdf8" />
          <circle cx="13.4" cy="10.9" r="0.38" fill="#e0f2fe" />
          <circle cx="17.8" cy="10.9" r="0.38" fill="#e0f2fe" />
          {/* Cute antenna */}
          <line x1="16" y1="6.8" x2="16" y2="3.4" stroke="#64748b" strokeWidth="1.1" />
          <circle cx="16" cy="2.9" r="1.6" fill="#38bdf8" />
        </svg>
      </div>
    </div>
  );
}
