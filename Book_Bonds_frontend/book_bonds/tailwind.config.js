/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        parchment: '#F6F2EA',
        ivory: '#FFFDF9',
        linen: '#EFE9DD',
        sand: '#E4DACB',
        pine: {
          DEFAULT: '#1F4B3F',
          dark: '#16382F',
          light: '#2C6656',
          soft: '#E7EFEA',
        },
        terracotta: {
          DEFAULT: '#C45C3E',
          dark: '#A84A2F',
          soft: '#F7E7E1',
        },
        espresso: '#1E1B18',
        stone: '#6B6258',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 30px -12px rgba(30, 27, 24, 0.10)',
        soft: '0 4px 16px -6px rgba(30, 27, 24, 0.08)',
      },
    },
  },
  plugins: [],
};
