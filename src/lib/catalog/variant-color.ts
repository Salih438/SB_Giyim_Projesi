const LEGACY_COLOR_SWATCHES = new Map([
  ['beyaz', '#ffffff'], ['white', '#ffffff'],
  ['siyah', '#111111'], ['black', '#111111'],
  ['lacivert', '#1e293b'], ['navy', '#1e293b'],
  ['bej', '#e6dfd5'], ['cream', '#e6dfd5'],
  ['haki', '#57534e'], ['khaki', '#57534e'],
  ['mavi', '#3b82f6'], ['blue', '#3b82f6'],
  ['kırmızı', '#ef4444'], ['red', '#ef4444'],
  ['yeşil', '#22c55e'], ['green', '#22c55e'],
  ['kahverengi', '#92400e'], ['brown', '#92400e'],
  ['gri', '#9ca3af'], ['grey', '#9ca3af'], ['gray', '#9ca3af'],
]);

const HEX_COLOR = /^#[\da-f]{6}$/i;
const DEFAULT_SWATCH = '#a8a29e';

/** Resolves a stored variant color to its shopper-facing name and swatch. */
export function describeVariantColor(color: string) {
  const [name = '', hex] = color.split('|', 2);
  const label = name.trim();

  return {
    label,
    swatch: hex && HEX_COLOR.test(hex) ? hex : LEGACY_COLOR_SWATCHES.get(label.toLowerCase()) ?? DEFAULT_SWATCH,
  };
}
