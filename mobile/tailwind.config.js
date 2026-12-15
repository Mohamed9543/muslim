/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}", "./features/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Calm, premium palette — greens/golds/off-white. No neon, no gradients.
        primary: {
          50: "#EAF3EC",
          100: "#CFE4D4",
          200: "#A6CEB0",
          300: "#7CB88C",
          400: "#4E9C63",
          500: "#2E7D46",
          600: "#1F6236",
          700: "#17502C",
          800: "#176B50",
          900: "#123C32",
        },
        gold: {
          100: "#F7EDD3",
          300: "#EAD49B",
          500: "#C6A45C",
          700: "#8A6D2C",
        },
        ink: {
          50: "#F8F6EF",
          100: "#F0EDE3",
          400: "#8A8A82",
          600: "#6B736B",
          800: "#2B2B26",
          900: "#202923",
        },
      },
      fontFamily: {
        // TODO: verify actual bundled font files under assets/fonts before shipping.
        cairo: ["Cairo_400Regular"],
        cairoBold: ["Cairo_700Bold"],
      },
    },
  },
  plugins: [],
};
