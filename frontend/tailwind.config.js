/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Design tokens. Change colors and type here, not inside components.
      colors: {
        brand: {
          50: '#effaf6',
          100: '#d6f2e5',
          500: '#1f9d6b',
          600: '#178057',
          700: '#136746',
          900: '#0c3d2a'
        },
        ink: {
          DEFAULT: '#1f2933',
          muted: '#52606d'
        },
        surface: {
          DEFAULT: '#ffffff',
          subtle: '#f5f7fa'
        },
        danger: '#b42318'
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
