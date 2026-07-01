/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
      },
      colors: {
        quantum: {
          dark: '#09090b',
          glass: 'rgba(15, 15, 18, 0.4)',
          accent: '#00e5ff',
          subtext: '#a1a1aa'
        }
      }
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
