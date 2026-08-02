/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#d4af37', // Ana Altın Rengi
          50: '#fbf8e9',
          100: '#f6f0c9',
          200: '#edde99',
          300: '#e3ca69',
          400: '#d4af37', // Esas renk
          500: '#b8932f',
          600: '#9d7826',
          700: '#7d5c21',
          800: '#664921',
          900: '#543c20',
          950: '#2e1f0f',
        },
        dark: {
          DEFAULT: '#0a0a0a', // Ana Siyah Rengi
          50: '#f6f6f6',
          100: '#e7e7e7',
          200: '#d1d1d1',
          300: '#b0b0b0',
          400: '#888888',
          500: '#6d6d6d',
          600: '#5d5d5d',
          700: '#4f4f4f',
          800: '#454545',
          900: '#3d3d3d',
          950: '#0a0a0a', // Esas renk (en koyu)
        },
      },
      fontFamily: {
        sans: ['Poppins', 'sans-serif'], // Daha modern bir font (Index.html'e ekleyeceğiz)
      },
    },
  },
  plugins: [],
}