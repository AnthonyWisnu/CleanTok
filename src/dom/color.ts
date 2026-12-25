/**
 * Color parsing and chromatic classifiers for TikTok SVG action icons.
 */

export interface RgbColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

const RGB_PATTERN =
  /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*(\d*\.\d+|\d+))?\s*\)$/;
const HEX_PATTERN = /^#([0-9a-f]{3}|[0-9a-f]{6})$/;

export function parseColorToRgb(value: string | null | undefined): RgbColor | null {
  if (!value) {
    return null;
  }
  const normalized = value.trim().toLowerCase();
  if (
    !normalized ||
    normalized === 'currentcolor' ||
    normalized === 'inherit' ||
    normalized === 'none' ||
    normalized === 'transparent'
  ) {
    return null;
  }

  const rgbMatch = RGB_PATTERN.exec(normalized);
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
      a: rgbMatch[4] !== undefined ? Number(rgbMatch[4]) : 1,
    };
  }

  const hexMatch = HEX_PATTERN.exec(normalized);
  if (hexMatch?.[1]) {
    const hex = hexMatch[1];
    if (hex.length === 3) {
      return {
        r: parseInt(hex[0]! + hex[0]!, 16),
        g: parseInt(hex[1]! + hex[1]!, 16),
        b: parseInt(hex[2]! + hex[2]!, 16),
        a: 1,
      };
    }
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: 1,
    };
  }

  return null;
}

/** Vivid red/crimson TikTok active Like heart (#FE2C55, #FF3B5C, etc.). */
export function isVividHeartRed(rgb: RgbColor): boolean {
  return rgb.a > 0 && rgb.r >= 195 && rgb.g <= 105 && rgb.b <= 135 && rgb.r - rgb.g >= 110;
}

/** Vivid warm gold TikTok active Bookmark icon (#FACE15 / rgb(250, 206, 21)). */
export function isBookmarkGold(rgb: RgbColor): boolean {
  return rgb.a > 0 && rgb.r >= 200 && rgb.g >= 150 && rgb.b <= 95 && rgb.r - rgb.b >= 120;
}

/** Neutral grayscale (white, light gray, dark charcoal ink) for inactive icons. */
export function isAchromaticNeutral(rgb: RgbColor): boolean {
  if (rgb.a === 0) {
    return false;
  }
  const chroma = Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b);
  return chroma <= 22;
}
