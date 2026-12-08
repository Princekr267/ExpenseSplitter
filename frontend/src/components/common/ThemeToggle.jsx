import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { springs, durations } from '../../motion/tokens.js';

export default function ThemeToggle({ className = '', compact = false }) {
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
        className={`neu-btn neu-btn-ghost neu-btn-icon ${className}`}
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
            <Icon className="w-4 h-4 text-primary" />
          </m.span>
        </AnimatePresence>
      </m.button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme selection"
      className={`neu-segmented ${className}`}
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
            className={`neu-segmented-item relative p-1.5 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isSelected ? 'is-active text-primary font-bold' : 'text-text-muted hover:text-text'
            }`}
          >
            {isSelected && (
              <m.div
                layoutId="theme-pill-indicator"
                transition={springs.smooth}
                style={{ borderRadius: 9999 }}
                className="absolute inset-0 bg-surface shadow-neu-sm rounded-full"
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
