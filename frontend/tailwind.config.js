/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Design tokens. Change colors and type here, not inside components.
      colors: {
        // Sampled from the Kapit-Bisig PH logo: navy roof and wordmark, blue, yellow sun, red.
        brand: {
          50: '#eef5fc',
          100: '#d6e6f7',
          500: '#2f7bc7',
          600: '#0756ae',
          700: '#084991',
          900: '#08254d'
        },
        ink: {
          DEFAULT: '#1f2933',
          muted: '#52606d'
        },
        surface: {
          DEFAULT: '#ffffff',
          subtle: '#f5f7fa'
        },
        // Status tones. Status is always shown with a text label too, never by color alone.
        accent: {
          100: '#fff1c2',
          500: '#faaa0d',
          700: '#7a4b00'
        },
        success: {
          100: '#dcf5e7',
          700: '#14623a'
        },
        danger: '#bc1e2d'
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
