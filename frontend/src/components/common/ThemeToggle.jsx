import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { springs, durations } from '../../motion/tokens.js';

export default function ThemeToggle({ className = '', compact = false, id = 'theme' }) {
  const { theme, setTheme } = useTheme();

  const options = [
    { id: 'light', label: 'Light mode', icon: Sun },
    { id: 'dark', label: 'Dark mode', icon: Moon },
    { id: 'system', label: 'System theme', icon: Monitor },
  ];

  if (compact) {
    // Single cycling button for ultra-compact headers / mobile corners
    const cycleTheme = () => {
      if (theme === 'system') setTheme('light');
      else if (theme === 'light') setTheme('dark');
      else setTheme('system');
    };

    const currentOption = options.find((o) => o.id === theme) || options[2];
    const Icon = currentOption.icon;

    return (
      <m.button
        type="button"
        whileTap={{ scale: 0.98 }}
        transition={springs.snappy}
        onClick={cycleTheme}
        aria-label={`Current theme: ${currentOption.label}. Click to cycle.`}
        title={`Theme: ${currentOption.label}`}
        className={`btn btn-ghost h-10 w-10 min-w-10 p-0 ${className}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <m.span
            key={theme}
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ ...springs.snappy, duration: durations.fast }}
            className="flex items-center justify-center"
          >
            <Icon className="w-4 h-4 text-accent" />
          </m.span>
        </AnimatePresence>
      </m.button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme selection"
      className={`inline-flex items-center gap-1 rounded-sm border border-line bg-surface-2 p-1 ${className}`}
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const isSelected = theme === opt.id;

        return (
          <m.button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={opt.label}
            title={opt.label}
            whileTap={{ scale: 0.98 }}
            onClick={() => setTheme(opt.id)}
            className={`relative flex items-center justify-center rounded-sm p-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isSelected ? 'text-accent-ink' : 'text-muted hover:text-text'
            }`}
          >
            {isSelected && (
              <m.div
                // Unique per instance: the header and the mobile drawer
                // each mount a full ThemeToggle, and a shared layoutId
                // would let the sliding pill teleport between them.
                layoutId={`${id}-pill-indicator`}
                transition={springs.smooth}
                className="absolute inset-0 bg-accent rounded-sm"
              />
            )}
            <m.span
              animate={{ scale: isSelected ? 1.05 : 1 }}
              transition={springs.snappy}
              className="relative z-10 flex items-center justify-center"
            >
              <Icon className="w-3.5 h-3.5" />
            </m.span>
          </m.button>
        );
      })}
    </div>
  );
}
