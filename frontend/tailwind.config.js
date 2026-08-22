/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        odoo: {
          50: '#FBF8FA',
          100: '#F4EFF3',
          200: '#E4D5E1',
          300: '#D0B6CA',
          400: '#B084A5',
          500: '#8F5381',
          600: '#714B67', // Odoo Primary Signature Color
          700: '#582C83', // Deep Purple Accent
          800: '#432163',
          900: '#2E1544',
          950: '#1B0B2A'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif']
      }
    },
  },
  plugins: [],
}
