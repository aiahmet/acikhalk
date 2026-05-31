import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "#f7f8f3",
        foreground: "#1a1c1a",
        card: "#fffffc",
        muted: "#e8ecde",
        accent: "#0f766e",
        accentForeground: "#ecfeff",
        border: "#d4d9c7",
        warning: "#f59e0b",
        danger: "#dc2626"
      },
      fontFamily: {
        sans: ["var(--font-manrope)", "ui-sans-serif", "sans-serif"],
        display: ["var(--font-space-grotesk)", "ui-sans-serif", "sans-serif"]
      },
      boxShadow: {
        soft: "0 20px 50px -30px rgba(15, 118, 110, 0.35)"
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem"
      }
    }
  },
  plugins: []
};

export default config;
