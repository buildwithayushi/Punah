/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        maroon: {
          DEFAULT: "#551B2B",
          deep: "#35131F",
          darker: "#250D16",
          hero: "#1D0A11",
          footer: "#1B090F",
          soft: "#6E283B",
        },
        brass: {
          DEFAULT: "#B28A4A",
          light: "#CFA869",
          pale: "#E4CD9E",
          dark: "#8C6932",
        },
        ivory: {
          DEFAULT: "#F3EBDD",
          pure: "#FAF5EC",
          warm: "#EDE2CF",
        },
        sandstone: {
          DEFAULT: "#C8AD87",
          light: "#D8C7AE",
          deep: "#A58861",
          stone: "#DDD0BE",
        },
        river: {
          DEFAULT: "#466B68",
          light: "#5A8480",
          deep: "#314D4B",
          tint: "#E6ECEB",
        },
        charcoal: {
          DEFAULT: "#201C1A",
          soft: "#3A332F",
          muted: "#665B53",
          light: "#8E8278",
        },
        bg: "#F3EBDD",
        "bg-elevated": "#FAF5EC",
        surface: "#FAF5EC",
        "surface-2": "#EDE2CF",
        "surface-border": "rgba(200, 173, 135, 0.65)",
        ink: "#201C1A",
        muted: "#665B53",
        accent: {
          emerald: "#466B68",
          mint: "#5A8480",
          green: "#466B68",
          amber: "#B28A4A",
          rose: "#6E283B",
        },
        status: {
          available: "#466B68",
          reserved: "#B28A4A",
          sold: "#665B53",
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', "Georgia", "serif"],
        editorial: ['"Cormorant Garamond"', '"Playfair Display"', "Georgia", "serif"],
        display: ['"Cormorant Garamond"', '"Playfair Display"', "Georgia", "serif"],
        sans: ['"Plus Jakarta Sans"', '"Inter"', "system-ui", "sans-serif"],
        devanagari: ['"Noto Serif Devanagari"', "serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
        pixel: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        heritage: "0 20px 50px -18px rgba(53, 19, 31, 0.22)",
        card: "0 12px 32px -12px rgba(32, 28, 26, 0.14), 0 2px 8px -2px rgba(32, 28, 26, 0.06)",
        "card-hover":
          "0 24px 52px -16px rgba(53, 19, 31, 0.24), 0 6px 16px -4px rgba(178, 138, 74, 0.14)",
        brass: "0 10px 26px -8px rgba(178, 138, 74, 0.38)",
        innerline: "inset 0 0 0 1px rgba(178, 138, 74, 0.28)",
      },
      backgroundImage: {
        "heritage-radial":
          "radial-gradient(ellipse 80% 70% at 72% 46%, rgba(178, 138, 74, 0.16) 0%, rgba(85, 27, 43, 0.55) 45%, #35131F 100%)",
        "ivory-grain":
          "radial-gradient(circle at 20% 20%, rgba(200, 173, 135, 0.16), transparent 45%), radial-gradient(circle at 80% 0%, rgba(178, 138, 74, 0.1), transparent 40%)",
      },
      animation: {
        marquee: "punahMarquee 36s linear infinite",
        "pulse-slow": "pulse 4.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float-slow": "floatSlow 7s ease-in-out infinite",
        "fade-in-up": "fadeInUp 0.6s ease-out both",
      },
      keyframes: {
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        fadeInUp: {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
