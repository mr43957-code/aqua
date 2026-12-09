/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'IBM Plex Sans Arabic', 'Segoe UI', 'Tahoma', 'sans-serif'],
        display: ['var(--font-display)', 'Alexandria', 'IBM Plex Sans Arabic', 'Segoe UI', 'Tahoma', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#effcfd',
          100: '#d7f7fa',
          200: '#b2eef2',
          300: '#7fe1e8',
          400: '#46ced8',
          500: '#14b8c4',
          600: '#0d7f8c',
          700: '#0b6d79',
          800: '#0d6570',
          900: '#06283d',
          950: '#041b2a',
        },
        navy: {
          50: '#eef4f7',
          100: '#d8e6ec',
          200: '#b4cdd8',
          300: '#86aab9',
          400: '#5b8799',
          500: '#3f6b7d',
          600: '#315463',
          700: '#294451',
          800: '#1d333e',
          900: '#06283d',
          950: '#031a29',
        },
        sand: {
          50: '#fbf8f2',
          100: '#f4eddf',
          200: '#e9dcc3',
          300: '#dcc8a2',
          400: '#cbb07c',
          500: '#b8955c',
        },
        water: '#f7fbfc',
        ink: '#0d2029',
        muted: '#5c7280',
      },
      boxShadow: {
        soft: '0 18px 60px -30px rgba(6, 40, 61, 0.38)',
        float: '0 30px 90px -40px rgba(6, 40, 61, 0.45)',
        glow: '0 0 0 1px rgba(20, 184, 196, 0.16), 0 22px 70px -30px rgba(20, 184, 196, 0.5)',
      },
      backgroundImage: {
        'water-radial': 'radial-gradient(circle at 20% 10%, rgba(20,184,196,0.14), transparent 42%), radial-gradient(circle at 80% 0%, rgba(233,220,195,0.55), transparent 38%)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-in': 'slideIn 0.3s ease-out',
        'pulse-slow': 'pulse 3s infinite',
        'scroll-cue': 'scrollCue 1.8s ease-in-out infinite',
        'ripple-drift': 'rippleDrift 18s ease-in-out infinite alternate',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0', transform: 'translateY(10px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideIn: { from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(0)' } },
        scrollCue: {
          '0%, 100%': { transform: 'translateY(0)', opacity: '0.35' },
          '50%': { transform: 'translateY(10px)', opacity: '1' },
        },
        rippleDrift: {
          '0%': { transform: 'translate3d(-2%, -1%, 0) scale(1.02)' },
          '100%': { transform: 'translate3d(2%, 1%, 0) scale(1.06)' },
        },
      },
    },
  },
  plugins: [],
};
