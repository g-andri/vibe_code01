import type { Config } from 'tailwindcss'
import { fontFamily } from 'tailwindcss/defaultTheme'

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background:   '#F5F3EF',
        surface:      '#FFFFFF',
        border:       '#E2DDD7',
        ink:          '#1A1714',
        'ink-muted':  '#8A837A',
        accent:       '#C84B2F',
        'accent-light': '#FEF2EE',
        green:        '#2D6A4F',
        gold:         '#B5860D',
        blue:         '#2563A8',
      },
      fontFamily: {
        serif: ['var(--font-instrument-serif)', ...fontFamily.serif],
        sans:  ['var(--font-geist)', ...fontFamily.sans],
        mono:  ['var(--font-geist-mono)', ...fontFamily.mono],
      },
      animation: {
        'fade-in':    'fade-in 0.3s ease-out both',
        'slide-up':   'slide-up 0.4s ease-out both',
        'pulse-soft': 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
export default config
