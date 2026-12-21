/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0b0a12",
        "bg-warm": "#170f1e",
        surface: "#17141d",
        "surface-2": "#201b27",
        "wood-border": "#5b4630",
        ink: "#f4efe6",
        muted: "#b9ad9f",
        accent: {
          amber: "#ffd23f",
          flame: "#ff8a2b",
          sunset: "#ff9e4f",
          rose: "#ff7aa2",
          green: "#2ecc5f",
          grass: "#4f9a2b",
          "grass-light": "#6cb33d",
          dirt: "#7a4a2b",
          stone: "#8a8f98",
          wood: "#9b6a3a",
          snow: "#eef4f8",
          ice: "#7ad7ff",
          // Legacy aliases mapped onto warm palette so no old blue/violet leaks
          cyan: "#7ad7ff",
          blue: "#9b6a3a",
          frost: "#f4efe6",
          lantern: "#ffd23f",
          violet: "#ff9e4f",
          orange: "#ff8a2b",
        },
        status: {
          available: "#2ecc5f",
          reserved: "#ffd23f",
          sold: "#d9534f",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        pixel: ['"Pixelify Sans"', '"Space Grotesk"', "sans-serif"],
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #ff9e4f 0%, #ff7aa2 100%)",
        "brand-gradient-r": "linear-gradient(90deg, #ff9e4f 0%, #ff7aa2 100%)",
        "world-bg": "linear-gradient(180deg, #0b0a12 0%, #170f1e 50%, #0b0a12 100%)",
      },
      boxShadow: {
        "warm-glow": "0 0 40px -10px rgba(255, 158, 79, 0.45)",
        "panel-bevel":
          "inset 0 2px 0 rgba(255, 224, 182, 0.14), inset 0 -3px 0 rgba(11, 10, 18, 0.72), 0 26px 70px -22px rgba(0, 0, 0, 0.88)",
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
