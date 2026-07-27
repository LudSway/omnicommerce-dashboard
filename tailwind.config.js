/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Canvas - warm-white, not the cream-and-terracotta default.
        paper: '#FAFAF8',
        surface: '#FFFFFF',
        // Sidebar - deep indigo-navy, separate zone from the canvas for wayfinding.
        ink: {
          DEFAULT: '#14161F',
          light: '#1E2130',
          border: '#2A2D3E',
        },
        // Body text
        text: {
          DEFAULT: '#1A1D29',
          muted: '#6B7280',
          faint: '#9CA3AF',
        },
        border: '#E7E5E1',
        // Brand accent - kente-gold amber, used sparingly for primary actions
        // and active states only.
        gold: {
          DEFAULT: '#C8961E',
          light: '#F3E4BE',
          dark: '#9C7415',
        },
        // Semantic status colors
        ok: { DEFAULT: '#1F9D55', light: '#E3F6EA' },
        warn: { DEFAULT: '#D97706', light: '#FDF0DD' },
        danger: { DEFAULT: '#DC2626', light: '#FBE7E7' },
        info: { DEFAULT: '#2563EB', light: '#E4ECFC' },
      },
      fontFamily: {
        display: ['var(--font-space-grotesk)', 'sans-serif'],
        sans: ['var(--font-inter)', 'sans-serif'],
        mono: ['var(--font-plex-mono)', 'monospace'],
      },
      borderRadius: {
        sm: '6px',
        DEFAULT: '10px',
        lg: '14px',
      },
    },
  },
  plugins: [],
};
