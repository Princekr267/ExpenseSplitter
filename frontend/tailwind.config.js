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
        /* Editorial brutalism: one condensed display face (Anton), one
           grotesque text face (Archivo), one typewriter mono for
           labels, numbers and amounts (Space Mono). No Inter anywhere
           — it is the AI-slop tell this redesign is leaving behind. */
        display: ['Anton', 'Archivo', 'sans-serif'],
        body: ['Archivo', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Archivo', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Space Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        /* Contract tokens (from the --* vars in index.css). */
        text: 'var(--fg)',
        bg: 'var(--bg)',
        surface: {
          DEFAULT: 'var(--surface)',
          2: 'var(--surface-2)',
          raised: 'var(--surface-2)',
        },
        line: {
          DEFAULT: 'var(--line)',
          strong: 'var(--line-strong)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          ink: 'var(--accent-ink)',
        },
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
        muted: 'var(--muted)',
        faint: 'var(--faint)',
        ring: 'var(--ring)',
        /* Status colours, for the .status pills in index.css and any
           component that needs a status tone directly. */
        'status-paid': 'var(--status-paid)',
        'status-pending': 'var(--status-pending)',
        'status-half': 'var(--status-half)',
        'status-cleared': 'var(--status-cleared)',
        /* Legacy aliases: app components still in the old naming
           (sibling is restyling them) keep resolving to the new
           tokens, so nothing goes unstyled mid-migration. */
        background: 'var(--bg)',
        border: 'var(--line)',
        ink: {
          DEFAULT: 'var(--fg)',
          foreground: 'var(--bg)',
        },
        primary: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-ink)',
        },
        'primary-foreground': 'var(--accent-ink)',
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
      },
      boxShadow: {
        /* The only shadow in the new language: a hard offset shadow.
           No soft, diffuse or dual shadows anywhere. */
        hard: 'var(--shadow-hard)',
        'hard-sm': 'var(--shadow-hard-sm)',
        'hard-lg': 'var(--shadow-hard-lg)',
        none: 'var(--shadow-none)',
        /* Legacy elevation names map onto the hard shadow so existing
           shadow-low/med/high call sites keep rendering. */
        xs: 'var(--shadow-hard-sm)',
        low: 'var(--shadow-hard-sm)',
        med: 'var(--shadow-hard)',
        high: 'var(--shadow-hard-lg)',
      },
      borderRadius: {
        sm: 'var(--radius)',
        DEFAULT: 'var(--radius)',
        md: 'var(--radius)',
        lg: 'var(--radius)',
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
        /* Ticker strip (landing): the track holds two copies of the
           line and slides exactly one copy left, so the loop is
           seamless. */
        ticker: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        skeletonPulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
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
        ticker: 'ticker 28s linear infinite',
        'skeleton-pulse': 'skeletonPulse 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
