/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      colors: {
        background: 'var(--background)',
        surface: {
          DEFAULT: 'var(--surface)',
          raised: 'var(--surface-raised)',
        },
        border: 'var(--border)',
        text: {
          DEFAULT: 'var(--text)',
          muted: 'var(--text-muted)',
        },
        ink: {
          DEFAULT: 'var(--ink)',
          foreground: 'var(--ink-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
        },
        muted: 'var(--text-muted)',
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
        },
        'primary-foreground': 'var(--primary-foreground)',
        success: {
          DEFAULT: 'var(--success)',
          foreground: 'var(--success-foreground)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          foreground: 'var(--warning-foreground)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
          foreground: 'var(--danger-foreground)',
        },
        info: {
          DEFAULT: 'var(--info)',
          foreground: 'var(--info-foreground)',
        },
        ring: 'var(--ring)',
        chart: {
          owes: 'var(--chart-owes)',
          owed: 'var(--chart-owed)',
          pending: 'var(--chart-pending)',
          primary: 'var(--chart-primary)',
          secondary: 'var(--chart-secondary)',
          track: 'var(--chart-track)',
          grid: 'var(--chart-grid)',
          axis: 'var(--chart-axis)',
        },
        brand: {
          50: '#f2f6f9',
          100: '#e2eaf0',
          200: '#c3d4e0',
          300: '#9db9ce',
          400: '#7fa8c9',
          500: '#5e8cad',
          600: '#3f6e93',
          700: '#34597a',
          800: '#2b4a66',
          900: '#233d55',
        },
      },
      boxShadow: {
        none: 'var(--shadow-none)',
        xs: 'var(--shadow-low)',
        low: 'var(--shadow-low)',
        med: 'var(--shadow-med)',
        high: 'var(--shadow-high)',
        // Neumorphic dual shadows (see index.css for the stacks)
        neu: 'var(--neu-raised)',
        'neu-sm': 'var(--neu-raised-sm)',
        'neu-lg': 'var(--neu-raised-lg)',
        'neu-hover': 'var(--neu-raised-hover)',
        'neu-inset': 'var(--neu-inset)',
        'neu-inset-sm': 'var(--neu-inset-sm)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeOut: {
          '0%': { opacity: '1', transform: 'translateY(0)' },
          '100%': { opacity: '0', transform: 'translateY(6px)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          '0%': { opacity: '0', transform: 'translateY(-12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'fade-out': 'fadeOut 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'slide-up': 'slideUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'slide-down': 'slideDown 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'scale-in': 'scaleIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'pop-in': 'popIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'pulse-glow': 'pulseGlow 2.8s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
}
