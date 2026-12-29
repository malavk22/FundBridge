import type { Config } from 'tailwindcss';
import { dangerLine, dangerWash, darkGreys, dashedBorder } from './src/lib/colors';

// Tokens from docs/design/tailwind.tokens.js (source of truth: docs/12-design.md)
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#111214',
        body: '#4A4D55',
        muted: '#6B6E76',
        line: '#E5E6E8',
        'line-soft': '#F1F2F4',
        'line-dashed': dashedBorder,
        'danger-line': dangerLine,
        'danger-wash': dangerWash,
        field: '#D9DBDF',
        placeholder: '#73767D',
        canvas: '#F5F5F6',
        kanban: '#EDEEF0',
        green: {
          DEFAULT: '#14A06A',
          ink: '#0E7A4F',
          tint: '#E4F4EC',
          'on-dark': '#4FD69A',
        },
        amber: {
          ink: '#8A5A00',
          tint: '#FDF1D6',
        },
        danger: '#B42318',
        // not in tailwind.tokens.js: the pale red behind USER.BAN badges and error boxes in screen 20
        'danger-tint': '#FDECEA',
        'dark-line': '#2A2C31',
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
        section: ['44px', { lineHeight: '1.1', letterSpacing: '-0.035em', fontWeight: '400' }],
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
        dots: 'radial-gradient(#DADCE0 1px, transparent 1px)',
      },
      backgroundSize: {
        dots: '18px 18px',
      },
    },
  },
} satisfies Config;
