/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0A0A0F",
        surface: "#12121A",
        "surface-2": "#181824",
        ink: "#F5F5F7",
        muted: "#A1A1AA",
        accent: {
          violet: "#7C3AED",
          orange: "#FF6B35",
        },
        status: {
          available: "#B6FF3B",
          reserved: "#FFB020",
          sold: "#6B7280",
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #7C3AED 0%, #FF6B35 100%)",
        "brand-gradient-r": "linear-gradient(90deg, #7C3AED 0%, #FF6B35 100%)",
      },
      animation: {
        marquee: "marquee 28s linear infinite",
        "border-spin": "border-spin 6s linear infinite",
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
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
