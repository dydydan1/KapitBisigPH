/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Design tokens. Change colors and type here, not inside components.
      // The light and dark values of each token are in src/index.css.
      colors: {
        // Sampled from the Kapit-Bisig PH logo: navy roof and wordmark, blue, yellow sun, red.
        brand: {
          50: 'rgb(var(--brand-50) / <alpha-value>)',
          100: 'rgb(var(--brand-100) / <alpha-value>)',
          500: 'rgb(var(--brand-500) / <alpha-value>)',
          600: 'rgb(var(--brand-600) / <alpha-value>)',
          700: 'rgb(var(--brand-700) / <alpha-value>)',
          900: 'rgb(var(--brand-900) / <alpha-value>)'
        },
        ink: { DEFAULT: 'rgb(var(--ink) / <alpha-value>)', muted: 'rgb(var(--ink-muted) / <alpha-value>)' },
        surface: { DEFAULT: 'rgb(var(--surface) / <alpha-value>)', subtle: 'rgb(var(--surface-subtle) / <alpha-value>)' },
        // Status tones. Status is always shown with a text label too, never by color alone.
        accent: { 100: 'rgb(var(--accent-100) / <alpha-value>)', 500: 'rgb(var(--accent-500) / <alpha-value>)', 700: 'rgb(var(--accent-700) / <alpha-value>)' },
        success: { 100: 'rgb(var(--success-100) / <alpha-value>)', 700: 'rgb(var(--success-700) / <alpha-value>)' },
        danger: 'rgb(var(--danger) / <alpha-value>)',
        // The navy band on the home page stays navy in both themes.
        band: { DEFAULT: '#08254d', muted: '#d6e6f7' }
      },
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif'
        ]
      }
    }
  },
  plugins: []
};
