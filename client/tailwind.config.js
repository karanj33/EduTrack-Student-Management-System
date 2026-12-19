/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef4ff',
          100: '#d9e6ff',
          200: '#b3ccff',
          300: '#80a8ff',
          400: '#4d7dff',
          500: '#2b5cff',
          600: '#1d44e0',
          700: '#1735b3',
          800: '#122a73',
          900: '#0b1f4d',
          950: '#071536',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(11, 31, 77, 0.08), 0 4px 12px rgba(11, 31, 77, 0.05)',
      },
    },
  },
  plugins: [],
};
