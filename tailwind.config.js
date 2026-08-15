/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        magy: {
          'dark-bg': '#2C2C2C',
          'light-bg': '#FFFFFF',
          'violet-primary': '#BF7CE8',
          'violet-secondary': '#E4B6FF',
          'lime-primary': '#C7EA46',
          'lime-secondary': '#A1C938',
          'teal-primary': '#1ABC9C',
          'teal-secondary': '#48C9B0',
          'error': '#FFCACA',
          'info': '#0EA5E9',
          'warning': '#FDE88A',
          'success': '#9BFCD0',
        }
      },
      fontFamily: {
        heading: ['JetBrains Mono', 'monospace', 'sans-serif'],
        body: ['Comfortaa', 'cursive', 'sans-serif'],
      }
    },
  },
  plugins: [],
}