import React from 'react';
import { m } from 'motion/react';
import { springs } from '../../motion/tokens.js';

/**
 * Neumorphic Tabs: an INSET segmented bar; the selected tab is a
 * RAISED pill that slides between options (layoutId). Tapping a tab
 * sinks it briefly (:active -> inset). No underline, no border.
 */
export default function Tabs({
  tabs = [], // [{ id, label, icon, count, badgeAlert }]
  activeTab,
  onChange,
  className = '',
  layoutId = 'active-tab-indicator',
}) {
  return (
    <div
      role="tablist"
      aria-label="Content sections"
      className={`neu-segmented overflow-x-auto no-scrollbar max-w-full ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;

        return (
          <m.button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            aria-controls={`panel-${tab.id}`}
            id={`tab-${tab.id}`}
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={springs.snappy}
            onClick={() => onChange(tab.id)}
            className={`
              neu-segmented-item relative px-3 py-1.5 min-h-11 sm:min-h-[36px] text-xs sm:text-sm flex items-center gap-2 shrink-0 focus-visible:ring-2 focus-visible:ring-ring ${tab.className || ''}
              ${isActive ? 'is-active' : ''}
            `}
          >
            {isActive && (
              <m.div
                layoutId={layoutId}
                transition={springs.smooth}
                // No shadow here: the button's .is-active rule already
                // raises the pill (shadow-neu-sm on this div doubled it).
                className="absolute inset-0 rounded-full bg-surface"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              {Icon && (
                <m.div
                  animate={{ scale: isActive ? 1.1 : 1 }}
                  transition={springs.snappy}
                  className="flex items-center"
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-text-muted'}`} />
                </m.div>
              )}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`
                    px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold leading-none transition-colors
                    ${
                      isActive
                        ? 'bg-[var(--primary-neu-bg)] text-[var(--primary-neu-text)]'
                        : 'bg-surface shadow-neu-inset-sm text-text-muted'
                    }
                  `}
                >
                  {tab.count}
                </span>
              )}
              {tab.badgeAlert && (
                <span className="w-2 h-2 rounded-full bg-warning animate-pulse" />
              )}
            </span>
          </m.button>
        );
      })}
    </div>
  );
}
