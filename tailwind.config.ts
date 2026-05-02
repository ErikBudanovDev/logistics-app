import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy:  "#0A1628",
        navy2: "#13243F",
        mint:  "#00D4A0",
        mintLight: "#E6FFF7",
        coral: "#FF6B6B",
        amber: "#F59E0B",
        bg:    "#F8FAFC",
        ink:   "#0A1628",
        muted: "#64748B",
        line:  "#E2E8F0",
      },
      fontFamily: {
        sans:    ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto"],
        display: ["Georgia", "ui-serif", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
