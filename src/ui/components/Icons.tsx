export interface IconProps {
  size?: number;
  className?: string;
  filled?: boolean;
}

const SVG_BASE = {
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'square' as const,
  strokeLinejoin: 'miter' as const,
  'aria-hidden': true as const,
  focusable: 'false' as const,
};

export function HeartIcon({ size = 16, className, filled = false }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path
        d="M10 16.6L3.6 10.6C2.3 9.3 2.3 7 3.6 5.6C4.9 4.2 7.1 4.2 8.4 5.6L10 7.3L11.6 5.6C12.9 4.2 15.1 4.2 16.4 5.6C17.7 7 17.7 9.3 16.4 10.6L10 16.6Z"
        fill={filled ? 'currentColor' : 'none'}
        fillOpacity={filled ? 0.16 : 0}
      />
    </svg>
  );
}

export function BookmarkIcon({ size = 16, className, filled = false }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path
        d="M5 3.25H15V16.75L10 13.4L5 16.75V3.25Z"
        fill={filled ? 'currentColor' : 'none'}
        fillOpacity={filled ? 0.16 : 0}
      />
    </svg>
  );
}

export function RepostIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path d="M13.75 3.5L16.5 6.25L13.75 9" />
      <path d="M15.75 6.25H5.25V9.5" />
      <path d="M6.25 16.5L3.5 13.75L6.25 11" />
      <path d="M4.25 13.75H14.75V10.5" />
    </svg>
  );
}

export function FolderIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path d="M2.75 4.5H8.1L9.75 6.5H17.25V15.75H2.75V4.5Z" />
    </svg>
  );
}

export function ShieldCheckIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path d="M10 2.75L16.25 5.25V10.1C16.25 13.6 13.6 16.2 10 17.5C6.4 16.2 3.75 13.6 3.75 10.1V5.25L10 2.75Z" />
      <path d="M7.25 10.1L9.2 12L13 8.1" />
    </svg>
  );
}

export function ClockIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <circle cx="10" cy="10" r="6.75" />
      <path d="M10 6.5V10.25H13" />
    </svg>
  );
}

export function VolumeOffIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path d="M3 8H6.2L10.25 4.75V15.25L6.2 12H3V8Z" />
      <path d="M13.5 7.75L17.25 11.5" />
      <path d="M17.25 7.75L13.5 11.5" />
    </svg>
  );
}

export function WindowDetachIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path d="M16.5 11.5V16.25H3.75V4.5H8.5" />
      <path d="M11.75 3.75H16.25V8.25" />
      <path d="M16 4L9.75 10.25" />
    </svg>
  );
}

export function SunIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <circle cx="10" cy="10" r="3.25" />
      <path d="M10 2.5V4.25" />
      <path d="M10 15.75V17.5" />
      <path d="M2.5 10H4.25" />
      <path d="M15.75 10H17.5" />
      <path d="M4.7 4.7L5.95 5.95" />
      <path d="M14.05 14.05L15.3 15.3" />
      <path d="M15.3 4.7L14.05 5.95" />
      <path d="M5.95 14.05L4.7 15.3" />
    </svg>
  );
}

export function MoonIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path d="M15.6 12.1A6.25 6.25 0 0 1 7.9 4.4A6.5 6.5 0 1 0 15.6 12.1Z" />
    </svg>
  );
}

export function CheckMarkIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path d="M4.25 10.4L8.1 14.1L15.75 6.25" />
    </svg>
  );
}

export function ChevronIcon({
  size = 14,
  className,
  rotated = false,
}: IconProps & { rotated?: boolean }) {
  return (
    <svg
      {...SVG_BASE}
      width={size}
      height={size}
      className={`transition-transform duration-150 ${rotated ? 'rotate-180' : ''} ${className ?? ''}`}
    >
      <path d="M5.25 7.75L10 12.5L14.75 7.75" />
    </svg>
  );
}

export function DownloadIcon({ size = 15, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path d="M10 3.5V12.25" />
      <path d="M6.75 9.5L10 12.75L13.25 9.5" />
      <path d="M3.75 15.75H16.25" />
    </svg>
  );
}

export function CloseIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...SVG_BASE} width={size} height={size} className={className}>
      <path d="M5.25 5.25L14.75 14.75" />
      <path d="M14.75 5.25L5.25 14.75" />
    </svg>
  );
}
