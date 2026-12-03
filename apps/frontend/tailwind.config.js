/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0F3470', dark: '#061A40', light: '#E6EEF9' },
        gold: { DEFAULT: '#E5A50F', dark: '#C98E08' },
        canvas: '#F3F7FC',
        line: '#DCE5F2',
        ink: '#1B2B45',
        muted: '#64748B',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgba(18,63,122,.06)' },
    },
  },
  plugins: [],
}
