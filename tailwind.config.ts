import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        primary: {
          DEFAULT: "#0E7C66",
          dark: "#0B5E4F",
          deep: "#084C40",
          soft: "#E7F1EC",
          "soft-strong": "#D5E8DF",
        },
        accent: {
          orange: "#EA7A1A",
          "orange-soft": "#FDF0E3",
          blue: "#3F82F6",
          "blue-soft": "#EAF1FE",
          violet: "#8B5CF6",
          "violet-soft": "#F1ECFE",
          green: "#22A45D",
          "green-soft": "#E7F6EE",
          red: "#E05252",
          "red-soft": "#FCECEC",
          amber: "#D99A1B",
          "amber-soft": "#FBF3E2",
        },
        surface: "#FFFFFF",
        canvas: "#F2F5F4",
        line: "#E4E9E7",
        ink: "#1F2A33",
        body: "#5B6B75",
        muted: "#8FA0A8",
      },
      borderColor: {
        DEFAULT: "#E4E9E7",
      },
      borderRadius: {
        card: "20px",
        panel: "24px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(18, 48, 40, 0.04), 0 10px 28px -18px rgba(18, 48, 40, 0.22)",
        lift: "0 2px 6px rgba(18, 48, 40, 0.05), 0 18px 42px -22px rgba(18, 48, 40, 0.3)",
        ring: "0 0 0 4px rgba(14, 124, 102, 0.12)",
      },
      spacing: {
        18: "4.5rem",
        21: "5.25rem",
        sidebar: "264px",
      },
      maxWidth: {
        content: "1400px",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-in-right": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        "slide-in-left": {
          from: { transform: "translateX(-100%)" },
          to: { transform: "translateX(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.97)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-in": "fade-in 160ms ease-out",
        "slide-in-right": "slide-in-right 240ms cubic-bezier(0.32, 0.72, 0, 1)",
        "slide-in-left": "slide-in-left 240ms cubic-bezier(0.32, 0.72, 0, 1)",
        "scale-in": "scale-in 160ms ease-out",
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
