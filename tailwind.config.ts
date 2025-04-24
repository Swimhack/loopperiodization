
import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        'sm': '640px',
        'md': '768px',
        'lg': '1024px',
        'xl': '1280px',
        '2xl': '1400px'
      }
    },
    extend: {
      colors: {
        // Enhance existing color palette for better contrast
        'brand-red': {
          DEFAULT: '#FF1A1A',
          dark: '#CC0000',
          light: '#FF4D4D'
        },
        'jet-black': {
          DEFAULT: '#0D0D0D',
          light: '#1A1A1A'
        },
        'metallic-silver': {
          DEFAULT: '#CFCFCF',
          dark: '#A0A0A0'
        },
        // Add more contrast-aware color variations
        'text-primary': '#FFFFFF',
        'text-secondary': '#E0E0E0',
        'background-dark': '#0D0D0D',
        'background-medium': '#1A1A1A',
      },
      textColor: {
        'high-contrast': '#FFFFFF',
        'medium-contrast': '#E0E0E0',
        'low-contrast': '#A0A0A0'
      },
      backgroundColor: {
        'high-contrast-red': '#FF1A1A',
        'medium-contrast-red': '#CC0000'
      }
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
