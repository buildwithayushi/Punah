/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#09090B",
        "bg-elevated": "#0F0F12",
        surface: "#121215",
        "surface-2": "#18181B",
        "surface-border": "rgba(255, 255, 255, 0.08)",
        ink: "#FAFAFA",
        muted: "#A1A1AA",
        emerald: {
          accent: "#10B981",
        },
        accent: {
          emerald: "#10B981",
          mint: "#34D399",
          green: "#10B981",
          amber: "#F59E0B",
          rose: "#EF4444",
          // Legacy aliases cleanly mapped to monochrome / emerald system
          flame: "#10B981",
          sunset: "#FAFAFA",
          grass: "#10B981",
          "grass-light": "#34D399",
          dirt: "#27272A",
          stone: "#71717A",
          wood: "#27272A",
          snow: "#FAFAFA",
          ice: "#A1A1AA",
          cyan: "#10B981",
          blue: "#FAFAFA",
          frost: "#FAFAFA",
          lantern: "#10B981",
          violet: "#10B981",
          orange: "#FAFAFA",
        },
        status: {
          available: "#10B981",
          reserved: "#F59E0B",
          sold: "#EF4444",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        pixel: ['"Inter"', '"Space Grotesk"', "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #FAFAFA 0%, #E4E4E7 100%)",
        "brand-gradient-r": "linear-gradient(90deg, #FAFAFA 0%, #D4D4D8 100%)",
        "world-bg": "linear-gradient(180deg, #09090B 0%, #0C0C0F 50%, #09090B 100%)",
      },
      boxShadow: {
        "mint-glow": "0 0 36px -12px rgba(16, 185, 129, 0.35)",
        "card-depth":
          "0 24px 60px -20px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.06)",
      },
      animation: {
        marquee: "marquee 28s linear infinite",
        "pulse-slow": "pulse 4.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float-slow": "float 6.5s ease-in-out infinite",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
    },
  },
  plugins: [],
};
