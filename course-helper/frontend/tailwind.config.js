/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f9f4",
          100: "#d9f0e3",
          200: "#b5e1ca",
          300: "#84cba8",
          400: "#50af82",
          500: "#2f9468",
          600: "#1f7753",
          700: "#196044",
          800: "#174c38",
          900: "#143f2f",
        },
        warm: {
          50: "#FDFCF9",
          100: "#FAF7F0",
          200: "#F5EFE0",
          300: "#E8DCC5",
          400: "#D4C4A0",
          500: "#B8A47A",
        },
        gold: {
          400: "#F6B93B",
          500: "#E6A020",
        },
      },
      fontFamily: {
        sans: [
          '"Noto Sans SC"',
          '"Helvetica Neue"',
          "Arial",
          "sans-serif",
        ],
        display: [
          '"Playfair Display"',
          '"Noto Serif SC"',
          "Georgia",
          "serif",
        ],
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out",
        "slide-up": "slideUp 0.35s ease-out",
        "pulse-dot": "pulseDot 1.4s infinite ease-in-out both",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseDot: {
          "0%, 80%, 100%": { transform: "scale(0)" },
          "40%": { transform: "scale(1)" },
        },
      },
    },
  },
  plugins: [],
};
