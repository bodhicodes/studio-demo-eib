/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EDF7F4',  100: '#D3ECE5', 200: '#A6D9CC',
          300: '#6FC0AE', 400: '#3BA48D', 500: '#1E8A73',
          600: '#147060', 700: '#0F5A4D', 800: '#0D4740',
          900: '#0B3A34', 950: '#062420',
          DEFAULT: '#147060',
        },
        slate: {
          50: '#F8FAFC',  100: '#F1F5F9', 200: '#E2E8F0',
          300: '#CBD5E1', 400: '#94A3B8', 500: '#64748B',
          600: '#475569', 700: '#334155', 800: '#1E293B',
          900: '#0F172A', 950: '#020617',
        },
        chart: {
          1: '#0F766E', 2: '#F59E0B', 3: '#2563EB',
          4: '#E11D48', 5: '#7C3AED', 6: '#65A30D',
        },
        success: '#16A34A',
        warning: '#D97706',
        error:   '#DC2626',
        info:    '#2563EB',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        display: ['3rem',     { lineHeight: '1.08', letterSpacing: '-0.025em', fontWeight: '600' }],
        h1:      ['2.25rem',  { lineHeight: '1.15', letterSpacing: '-0.02em',  fontWeight: '600' }],
        h2:      ['1.875rem', { lineHeight: '1.2',  letterSpacing: '-0.015em', fontWeight: '600' }],
        h3:      ['1.5rem',   { lineHeight: '1.3',  letterSpacing: '-0.01em',  fontWeight: '600' }],
        h4:      ['1.25rem',  { lineHeight: '1.4',  fontWeight: '600' }],
        'body-lg':['1.125rem',{ lineHeight: '1.6' }],
        body:    ['1rem',     { lineHeight: '1.6' }],
        'body-sm':['0.875rem',{ lineHeight: '1.55' }],
        caption: ['0.75rem',  { lineHeight: '1.4', letterSpacing: '0.02em' }],
      },
      spacing: {
        px: '1px', 0.5: '2px', 1: '4px', 2: '8px', 3: '12px',
        4: '16px', 5: '20px', 6: '24px', 8: '32px', 10: '40px',
        12: '48px', 16: '64px', 20: '80px', 24: '96px',
      },
      borderRadius: {
        sm: '4px', md: '6px', lg: '8px', xl: '12px', '2xl': '16px', full: '9999px',
      },
      boxShadow: {
        xs: '0 1px 2px rgba(15,23,42,0.06)',
        sm: '0 1px 3px rgba(15,23,42,0.08), 0 1px 2px rgba(15,23,42,0.04)',
        md: '0 4px 8px -2px rgba(15,23,42,0.10), 0 2px 4px -2px rgba(15,23,42,0.06)',
        lg: '0 12px 20px -4px rgba(15,23,42,0.10), 0 4px 8px -4px rgba(15,23,42,0.06)',
        xl: '0 24px 32px -8px rgba(15,23,42,0.14)',
      },
    },
  },
}
