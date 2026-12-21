import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/portal/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#071A4A",
          950: "#040F2E",
          900: "#051238",
          800: "#0A2260",
          700: "#123070",
        },
        gold: {
          DEFAULT: "#D6A51D",
          600: "#B88A0F",
          400: "#E7BC47",
          200: "#F5E3AE",
          100: "#FBF1D6",
        },
        cream: {
          DEFAULT: "#FFF6E7",
          50: "#FFFBF3",
          100: "#FBF3E4",
          200: "#F3E7D2",
        },
        ink: "#202A3B",
        muted: "#667085",
        line: "#E6E8EE",
        success: "#15803D",
        danger: "#B42318",
        brand: {
          gold: "#D6A51D",
          "gold-dark": "#B88A0F",
          "gold-light": "#FBF1D6",
          red: "#0A2260",
          "red-dark": "#071A4A",
          ink: "#071A4A",
          slate: "#1C2A45",
          cream: "#FFF6E7",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      maxWidth: {
        container: "78rem",
        prose: "68ch",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(7, 26, 74, 0.04), 0 12px 32px -12px rgba(7, 26, 74, 0.16)",
        lift: "0 2px 4px rgba(7, 26, 74, 0.05), 0 24px 48px -20px rgba(7, 26, 74, 0.28)",
        gold: "0 18px 40px -18px rgba(214, 165, 29, 0.6)",
        brand: "0 18px 40px -12px rgba(7, 26, 74, 0.28)",
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.75rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "draw-line": {
          from: { strokeDashoffset: "300" },
          to: { strokeDashoffset: "0" },
        },
        "slow-zoom": {
          from: { transform: "scale(1)" },
          to: { transform: "scale(1.06)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.6s ease-out both",
        "fade-in": "fade-in 0.5s ease-out both",
        "draw-line": "draw-line 1.6s ease-out both",
        "slow-zoom": "slow-zoom 14s ease-in-out infinite alternate",
      },
    },
  },
  plugins: [],
};

export default config;
