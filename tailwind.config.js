/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ce: {
          green: '#008241', dark: '#2A7050', sky: '#87D1E6',
          yellow: '#FFC805', turquoise: '#56A7B2', orange: '#F59C00',
          paper: '#F6F8F6'
        }
      },
      boxShadow: { soft: '0 12px 35px rgba(20, 70, 45, .08)' }
    }
  },
  plugins: []
}
