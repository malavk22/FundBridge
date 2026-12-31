import type { Config } from 'tailwindcss';
import { dangerLine, dangerWash, darkGreys, dashedBorder, palette } from './src/lib/colors';

// Tokens from docs/design/tailwind.tokens.js (source of truth: docs/12-design.md)
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: palette.ink,
        body: palette.body,
        muted: palette.muted,
        line: palette.line,
        'line-soft': palette.lineSoft,
        'line-dashed': dashedBorder,
        'danger-line': dangerLine,
        'danger-wash': dangerWash,
        field: palette.field,
        placeholder: palette.placeholder,
        canvas: palette.canvas,
        kanban: palette.kanban,
        green: {
          DEFAULT: palette.green,
          ink: palette.greenInk,
          tint: palette.greenTint,
          'on-dark': palette.greenOnDark,
        },
        amber: {
          ink: palette.amberInk,
          tint: palette.amberTint,
        },
        danger: palette.danger,
        'danger-tint': palette.dangerTint,
        'dark-line': palette.darkLine,
        'dark-text': darkGreys.text,
        'dark-muted': darkGreys.muted,
        'dark-link': darkGreys.link,
        'dark-faint': darkGreys.faint,
        'dark-rule': darkGreys.rule,
      },
      fontFamily: {
        sans: ['"Geist Variable"', 'Geist', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono Variable"', '"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        hero: ['86px', { lineHeight: '1.02', letterSpacing: '-0.05em', fontWeight: '500' }],
        title: ['48px', { lineHeight: '1.05', letterSpacing: '-0.045em', fontWeight: '500' }],
        label: ['11px', { lineHeight: '1.4', letterSpacing: '0.08em' }],
      },
      borderRadius: {
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '14px',
        '2xl': '16px',
      },
      maxWidth: {
        site: '1280px',
        app: '1360px',
      },
      boxShadow: {
        preview: '0 30px 60px -40px rgba(17,18,20,0.35)',
      },
      backgroundImage: {
        dots: `radial-gradient(${palette.dot} 1px, transparent 1px)`,
      },
      backgroundSize: {
        dots: '18px 18px',
      },
    },
  },
} satisfies Config;
