import type { Config } from 'tailwindcss';

// Colours and fonts from docs/08-pages.md
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#1E2A47',
        teal: { DEFAULT: '#0E7C6E', dark: '#0A5E53' },
        mint: '#7ED6CB',
        page: '#F6F8F7',
        card: '#FCFDFC',
        tint: '#E4F2EF',
        line: '#CFE3DE',
        body: '#44506A',
        muted: '#6B7489',
        danger: '#B42318',
        warning: '#B54708',
      },
      fontFamily: {
        heading: ['Poppins', 'sans-serif'],
        sans: ['Lato', 'sans-serif'],
      },
      borderRadius: { input: '10px', card: '16px' },
    },
  },
} satisfies Config;
