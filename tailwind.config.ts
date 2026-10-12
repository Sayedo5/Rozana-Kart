import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#16307A',
          dark: '#0F2357',
          light: '#2A4A9E',
        },
        accent: {
          DEFAULT: '#24867C',
          dark: '#2C8C81',
          light: '#E6F5F2',
        },
        surface: '#F4F1EC',
        card: '#FFFFFF',
        ink: {
          DEFAULT: '#141414',
          muted: '#5A5A5A',
          faint: '#6D6D6D',
        },
        line: '#E3DED2',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-poppins)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      // One shared type scale so pages don't each invent their own heading sizes.
      fontSize: {
        'display-lg': [
          'clamp(2rem, 5vw, 3.5rem)',
          { lineHeight: '1.05', letterSpacing: '-0.02em' },
        ],
        display: ['clamp(1.75rem, 4vw, 2.5rem)', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        heading: [
          'clamp(1.25rem, 2.5vw, 1.625rem)',
          { lineHeight: '1.2', letterSpacing: '-0.01em' },
        ],
        subheading: ['1.0625rem', { lineHeight: '1.35', letterSpacing: '-0.005em' }],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,20,20,0.04), 0 1px 3px rgba(20,20,20,0.06)',
        lift: '0 10px 24px -6px rgba(22,48,122,0.16), 0 3px 8px -2px rgba(20,20,20,0.06)',
        header: '0 1px 0 rgba(227,222,210,1)',
      },
      borderRadius: {
        card: '0.875rem',
      },
      maxWidth: {
        shell: '80rem',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(12px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 240ms ease-out both',
        'toast-in': 'toast-in 200ms ease-out both',
      },
    },
  },
  plugins: [],
}

export default config
