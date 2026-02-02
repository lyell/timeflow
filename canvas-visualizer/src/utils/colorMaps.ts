import type { ColorTheme, ThemeConfig } from '../types/sp500';

const THEMES: Record<ColorTheme, ThemeConfig> = {
  'red-green': {
    hueStart: 0,
    hueEnd: 120,
    saturation: 70,
    lightness: 50,
  },
  'blue-yellow': {
    hueStart: 240,
    hueEnd: 60,
    saturation: 70,
    lightness: 50,
  },
  'purple-cyan': {
    hueStart: 280,
    hueEnd: 180,
    saturation: 70,
    lightness: 50,
  },
  monochrome: {
    hueStart: 0,
    hueEnd: 0,
    saturation: 0,
    lightness: 50,
  },
};

const GRAY_ZONE_THRESHOLD = 0.5; // % change less than this shows as gray
const PERCENT_CLAMP = 20; // Clamp % change to ±20%

export function getColorForPercent(
  percentChange: number,
  theme: ColorTheme
): string {
  // Gray zone for near-zero changes - use lighter gray that blends with gradient
  if (Math.abs(percentChange) < GRAY_ZONE_THRESHOLD) {
    return 'hsl(0, 0%, 78%)';
  }

  // Clamp to ±PERCENT_CLAMP range
  const clamped = Math.max(-PERCENT_CLAMP, Math.min(PERCENT_CLAMP, percentChange));

  // Normalize to 0-1 range (0 = most negative, 1 = most positive)
  const normalized = (clamped + PERCENT_CLAMP) / (PERCENT_CLAMP * 2);

  const config = THEMES[theme];

  // Monochrome theme: use lightness instead of hue
  if (theme === 'monochrome') {
    const lightness = 20 + normalized * 60; // 20% to 80%
    return `hsl(0, 0%, ${lightness}%)`;
  }

  // Calculate hue based on normalized value
  const hue = config.hueStart + normalized * (config.hueEnd - config.hueStart);

  return `hsl(${hue}, ${config.saturation}%, ${config.lightness}%)`;
}

export function getThemeLabel(theme: ColorTheme): string {
  switch (theme) {
    case 'red-green':
      return 'Classic (Red-Green)';
    case 'blue-yellow':
      return 'CVD-Friendly (Blue-Yellow)';
    case 'purple-cyan':
      return 'Purple-Cyan';
    case 'monochrome':
      return 'Monochrome';
    default:
      return theme;
  }
}
