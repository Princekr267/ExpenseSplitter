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
            // 44px tap targets on phones (the drawer theme control);
            // desktop keeps the original compact 26px size.
            className={`neu-segmented-item relative p-1.5 min-h-11 min-w-11 md:min-h-0 md:min-w-0 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isSelected ? 'is-active text-primary font-bold' : 'text-text-muted hover:text-text'
            }`}
          >
            {isSelected && (
              <m.div
                // Unique per instance: the header and the mobile drawer
                // each mount a full ThemeToggle, and a shared layoutId
                // would let the sliding pill teleport between them.
                layoutId={`${id}-pill-indicator`}
                transition={springs.smooth}
                style={{ borderRadius: 9999 }}
                // No shadow here: the button's .is-active rule already
                // raises the pill (shadow-neu-sm on this div doubled it).
                className="absolute inset-0 bg-surface rounded-full"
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
