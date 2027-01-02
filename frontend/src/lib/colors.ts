// Every colour of the site. This is the only file with raw hex values. Change them here only.
// Source: docs/12-design.md. tailwind.config.ts turns these into class names (bg-ink, text-body ...).

export const palette = {
  ink: '#111214',
  body: '#4A4D55',
  muted: '#6B6E76',
  line: '#E5E6E8',
  lineSoft: '#F1F2F4',
  field: '#D9DBDF',
  placeholder: '#73767D',
  canvas: '#F5F5F6',
  kanban: '#EDEEF0',
  green: '#14A06A',
  greenInk: '#0E7A4F',
  greenTint: '#E4F4EC',
  greenOnDark: '#4FD69A',
  amberInk: '#8A5A00',
  amberTint: '#FDF1D6',
  danger: '#B42318',
  // Not in tailwind.tokens.js: the pale red behind USER.BAN badges and error boxes in screen 20
  dangerTint: '#FDECEA',
  darkLine: '#2A2C31',
  // Dots of the dotted background
  dot: '#DADCE0',
};

// Colours that are used outside the normal Tailwind tokens.

// Dashed border of locked cards and empty Kanban columns. Tailwind gets it as `line-dashed`.
export const dashedBorder = '#C9CBD0';

// Error boxes and error toasts (screen 20). Tailwind gets them as `danger-line` and `danger-wash`.
export const dangerLine = '#F3C7C2';
export const dangerWash = '#FDF4F3';

// Greys for text on the black ticker, footer and dark card. Tailwind gets them as `dark-text`, `dark-muted`, `dark-link`, `dark-faint` and `dark-rule`.
export const darkGreys = {
  text: '#C9CBD0',
  muted: '#9EA1A8',
  link: '#D9DADE',
  faint: '#7C7F87',
  rule: '#3A3C42',
};

// The slices of the use-of-funds pie, one fixed colour per category. Dark and light take turns,
// so neighbours stay easy to tell apart. The rows next to the pie carry the names and numbers.
export const usageColors = {
  PRODUCT: palette.ink,
  HIRING: palette.green,
  MARKETING: palette.muted,
  OPERATIONS: palette.greenOnDark,
  CAPEX: darkGreys.muted,
  OTHER: palette.field,
};
export const usageRest = palette.lineSoft;

// Recharts takes colour values, not classes. These match `field`, `ink` and `muted` in tailwind.config.ts.
export const chartColors = {
  bar: '#D9DBDF',
  latestBar: '#111214',
  label: '#111214',
  axis: '#6B6E76',
};
