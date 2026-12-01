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
        // Green primary palette used throughout the signed-in workspace.
        blue: {
          50: '#eff8f0',
          100: '#dbefdf',
          200: '#b9dfc1',
          300: '#86c795',
          400: '#4ea765',
          500: '#267c40',
          600: '#196936',
          700: '#155a2e',
          800: '#124a27',
          900: '#103c21',
        },
        brand: { orange: '#f68a0a', teal: '#196936', deep: '#103c21' },
      },
    },
  },
  plugins: [],
};
