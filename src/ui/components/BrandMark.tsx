interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * Custom Logo A brand mark: geometric precision 'C' monogram on a dark squircle
 * with restrained TikTok-native Cyan and Red diagonal sweep ticks.
 */
export function BrandMark({ size = 28, className }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        fill="#111317"
        stroke="#272C36"
        strokeWidth="0.75"
      />
      <path
        d="M 22.85 9.35 A 9.4 9.4 0 1 0 22.85 22.65 L 19.88 19.68 A 5.2 5.2 0 1 1 19.88 12.32 Z"
        fill="#F8FAFC"
      />
      <polygon points="21.70,13.30 24.30,10.70 25.60,12.00 23.00,14.60" fill="#25F4EE" />
      <polygon points="21.70,18.70 24.30,21.30 25.60,20.00 23.00,17.40" fill="#FE2C55" />
    </svg>
  );
}
