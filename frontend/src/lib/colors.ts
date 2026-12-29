// Colours that are used outside the normal Tailwind tokens. Change them here only.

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

// Recharts takes colour values, not classes. These match `field`, `ink` and `muted` in tailwind.config.ts.
export const chartColors = {
  bar: '#D9DBDF',
  latestBar: '#111214',
  label: '#111214',
  axis: '#6B6E76',
};
