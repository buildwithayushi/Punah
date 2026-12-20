/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#04070f",
        surface: "#0b1326",
        "surface-2": "#101c36",
        ink: "#f0f7ff",
        muted: "#94a3b8",
        accent: {
          cyan: "#38bdf8",
          blue: "#2563eb",
          frost: "#e0f2fe",
          lantern: "#ff9f43",
          grass: "#2d6a4f",
          snow: "#e6f2ff",
          violet: "#38bdf8",
          orange: "#ff9f43",
        },
        status: {
          available: "#22c55e",
          reserved: "#f59e0b",
          sold: "#ef4444",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        pixel: ['"Silkscreen"', "ui-monospace", "monospace"],
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)",
        "brand-gradient-r": "linear-gradient(90deg, #38bdf8 0%, #2563eb 100%)",
      },
      boxShadow: {
        "ice-glow": "0 0 40px -10px rgba(56, 189, 248, 0.55)",
        "ice-card": "inset 0 1px 0 0 rgba(224, 242, 254, 0.14), 0 24px 64px -20px rgba(2, 6, 23, 0.85)",
      },
      animation: {
        marquee: "marquee 28s linear infinite",
        "border-spin": "border-spin 6s linear infinite",
        "pulse-slow": "pulse 4.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float-slow": "float 7s ease-in-out infinite",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "border-spin": {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
    },
  },
  plugins: [],
};
