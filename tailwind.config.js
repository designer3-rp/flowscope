/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg:    "#F4F6FB",   // fundo clarinho
        card:  "#FFFFFF",
        ink:   "#2B2D42",   // texto forte (azulado escuro)
        muted: "#8E94A8",
        line:  "#E7EAF3",
        brand: "#2F6BFF",   // azul vivo
        "brand-deep": "#1E4FD0", // sombra do azul (tecla)
        lime:  "#9BE312",   // verde-limão de apoio
        "lime-deep": "#76B400",
        gold:  "#FFC83D",
        "gold-deep": "#D99A00",
        packdark: "#241B4D",
      },
      fontFamily: {
        sans: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
      },
      borderRadius: { card: "24px", pill: "999px", chip: "16px" },
      boxShadow: {
        soft: "0 4px 14px rgba(43,45,66,0.08)",
        card3d: "0 6px 0 0 #E2E6F0, 0 10px 18px rgba(43,45,66,0.10)",
        hero: "0 16px 34px rgba(36,27,77,0.30)",
      },
    },
  },
  plugins: [],
};
