import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}", "./lib/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        dastak: {
          cyan: "#00c3d9",
          teal: "#0f766e",
          green: "#12a87c",
          ink: "#14221c",
          muted: "#5c6b64",
          mist: "#f3fafb",
          line: "#d7e4df",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Source Sans Pro"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 18px 40px rgba(15, 40, 32, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
