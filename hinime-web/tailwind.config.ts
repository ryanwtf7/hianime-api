import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: 'rgb(var(--bg-rgb) / <alpha-value>)',
        panel: 'rgb(var(--panel-rgb) / <alpha-value>)',
        panelsoft: 'rgb(var(--panel2-rgb) / <alpha-value>)',
        ink: 'rgb(var(--text-rgb) / <alpha-value>)',
        muted: 'rgb(var(--muted-rgb) / <alpha-value>)',
        line: 'rgb(var(--border-rgb) / <alpha-value>)',
        pastel: '#ffbade',
        sub: '#a8f0c0',
        dub: '#a9d4ff',
      },
      backgroundImage: {
        'spotlight-fade':
          'linear-gradient(90deg, rgb(var(--bg-rgb)) 0%, rgb(var(--bg-rgb) / 0.92) 38%, rgb(var(--bg-rgb) / 0.55) 62%, rgb(var(--bg-rgb) / 0) 100%)',
      },
    },
  },
  plugins: [],
};

export default config;
