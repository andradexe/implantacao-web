/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        dcx: {
          navy: '#0B304B',
          'navy-dark': '#072236',
          'navy-light': '#144468',
          orange: '#F47A16',
          'orange-hover': '#DE6A0B',
          bg: '#F5F6F8',
          border: '#D9DDE2',
          muted: '#555D66',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(11, 48, 75, 0.06), 0 1px 2px rgba(11, 48, 75, 0.04)',
        header: '0 1px 4px rgba(11, 48, 75, 0.06)',
      },
    },
  },
  plugins: [],
};
