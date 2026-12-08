import React from 'react';
import { m } from 'motion/react';
import { springs } from '../../motion/tokens.js';

/**
 * Editorial-brutalist Tabs: a flat segmented bar (1px rule, surface-2
 * fill); the selected tab is a SOLID ACCENT slab that slides between
 * options (layoutId) with dark ink text. No underline, no pill, no
 * soft shadow.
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
      className={`inline-flex items-center gap-1 rounded-sm border border-line bg-surface-2 p-1 overflow-x-auto no-scrollbar max-w-full ${className}`}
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
              relative flex items-center gap-2 shrink-0 rounded-sm px-3 py-1.5 min-h-11 sm:min-h-[36px] text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tab.className || ''}
              ${isActive ? 'text-accent-ink' : 'text-muted hover:text-text'}
            `}
          >
            {isActive && (
              <m.div
                layoutId={layoutId}
                transition={springs.smooth}
                className="absolute inset-0 rounded-sm bg-accent"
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
                  <Icon className={`w-4 h-4 ${isActive ? 'text-accent-ink' : 'text-muted'}`} />
                </m.div>
              )}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`
                    px-1.5 py-0.5 rounded-sm text-[10px] font-mono font-bold leading-none transition-colors
                    ${
                      isActive
                        ? 'bg-accent-ink text-accent'
                        : 'bg-surface shadow-none text-muted'
                    }
                  `}
                >
                  {tab.count}
                </span>
              )}
              {tab.badgeAlert && (
                <span className="w-2 h-2 rounded-sm bg-warning animate-pulse" />
              )}
            </span>
          </m.button>
        );
      })}
    </div>
  );
}
