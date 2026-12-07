import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#090512",
          card: "#140B29",
        },
        accent: {
          purple: "#8B5CF6",
          violet: "#7C3AED",
          light: "#C084FC",
          green: "#22C55E",
          yellow: "#EAB308",
          red: "#EF4444",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Impact", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        body: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        neon: "0 0 25px rgba(139, 92, 246, 0.45)",
        "neon-strong": "0 0 40px rgba(192, 132, 252, 0.65)",
      },
    },
  },
  plugins: [],
};
export default config;
