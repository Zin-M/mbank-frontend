/**
 * Design tokens for the customer surface — "Direction 3b" from the
 * `MBank Customer.dc.html` design doc: white top nav, #f4f5f9 canvas,
 * soft-elevation bento cards and the purple brand gradient.
 *
 * The same palette is mirrored as CSS custom properties in
 * `src/styles/customer.css`; keep the two in step.
 */
export const mb = {
  brand: '#667eea',
  brandDeep: '#764ba2',
  gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  // Vertical-ish variant used by the home balance card.
  gradientTall: 'linear-gradient(160deg, #667eea 0%, #764ba2 100%)',

  canvas: '#f4f5f9',
  surface: '#ffffff',
  border: '#ecedf2',
  field: '#fafbfd',

  ink: '#1a1a2e',
  inkSoft: '#6b6b80',
  muted: '#9a9aae',
  faint: '#b3b3c2',

  brandBg: '#eef1fd',
  pos: '#3f8600',
  posBg: '#e9f7ef',
  neg: '#cf1322',
  negBg: '#fdecec',
  warn: '#d48806',
  warnBg: '#fef8e6',
  volcano: '#d4380d',
  volcanoBg: '#fdeee7',

  cardShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
  ctaShadow: '0 10px 24px -8px rgba(102, 126, 234, 0.6)',
  heroShadow: '0 16px 40px -12px rgba(102, 126, 234, 0.5)',
} as const;

/** Semantic colour pair for an amount / status chip. */
export type Tone = 'positive' | 'negative' | 'warning' | 'volcano' | 'brand' | 'neutral';

export const tone = (value: Tone): { fg: string; bg: string } => {
  switch (value) {
    case 'positive':
      return { fg: mb.pos, bg: mb.posBg };
    case 'negative':
      return { fg: mb.neg, bg: mb.negBg };
    case 'warning':
      return { fg: mb.warn, bg: mb.warnBg };
    case 'volcano':
      return { fg: mb.volcano, bg: mb.volcanoBg };
    case 'brand':
      return { fg: mb.brand, bg: mb.brandBg };
    default:
      return { fg: mb.inkSoft, bg: '#f0f1f6' };
  }
};
