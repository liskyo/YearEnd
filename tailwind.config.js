/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        stage: {
          void: '#060A08',
          elevated: '#0B130F',
          card: '#111D17',
          border: '#1F352A',
        },
        sprout: {
          DEFAULT: '#34D399',
          bright: '#6EE7B7',
          deep: '#059669',
        },
        gold: {
          DEFAULT: '#F5C451',
          bright: '#FFE28A',
          deep: '#C69214',
        },
        crimson: {
          DEFAULT: '#FF2E54',
          glow: '#FF5C7A',
        },
        amber: {
          energy: '#FF7A1A',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans TC"', 'system-ui', 'sans-serif'],
        display: ['"Orbitron"', '"Noto Sans TC"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      gridTemplateColumns: {
        24: 'repeat(24, minmax(0, 1fr))',
      },
      boxShadow: {
        'gold-glow': '0 0 28px rgba(245, 196, 81, 0.32)',
        'crimson-glow': '0 0 28px rgba(255, 46, 84, 0.42)',
        'energy-glow': '0 0 24px rgba(255, 122, 26, 0.38)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        wave: {
          '0%, 100%': { transform: 'scaleY(0.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
        pulseBorder: {
          '0%, 100%': { boxShadow: '0 0 12px rgba(245, 196, 81, 0.25)' },
          '50%': { boxShadow: '0 0 28px rgba(245, 196, 81, 0.6)' },
        },
      },
      animation: {
        shimmer: 'shimmer 3s linear infinite',
        wave: 'wave 0.7s ease-in-out infinite',
        'pulse-border': 'pulseBorder 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
