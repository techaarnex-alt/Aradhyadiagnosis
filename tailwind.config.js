/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  corePlugins: {
    // Disable preflight reset to preserve existing project CSS and avoid conflicts
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        // Aradhya Diagnostic logo palette: teal (primary) + orange (accent)
        blue: {
          50: '#e9f8f4',
          100: '#cdf0e8',
          200: '#9fe0d0',
          300: '#5fcdb5',
          400: '#1fb598',
          500: '#08a07f',
          600: '#03937a',
          700: '#06775f',
          800: '#055f4e',
          900: '#064a3e',
        },
        brand: { orange: '#f68a0a', teal: '#03937a', deep: '#064a3e' },
      },
    },
  },
  plugins: [],
};
