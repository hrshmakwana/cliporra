/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['var(--font-inter)', 'sans-serif'] },
      colors: {
        coral: { DEFAULT: '#FF6B4A', rose: '#FF4E8C' },
        bg: { DEFAULT: '#FDF8F3', warm: '#F8F3EE' },
        success: '#00C48C',
      },
      borderRadius: { '4xl': '2rem' },
      height: { dvh: '100dvh' },
      screens: { mobile: { max: '430px' } },
    },
  },
  plugins: [],
}
