/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#00ACCD",
          secondary: "#8DC73F",
          dark: "#101827"
        }
      }
    }
  },
  plugins: []
};
