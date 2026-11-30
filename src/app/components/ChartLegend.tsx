import { useState } from 'react';

export interface LegendItem {
  key: string;
  label: string;
  color: string;
  /** Optional figure shown after the label (e.g. a total). */
  value?: string;
  /** Items without data are not shown at all. Defaults to true. */
  hasData?: boolean;
}

/** Tracks which chart series the user has hidden by clicking the legend. */
export function useHiddenSeries() {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const toggle = (key: string, visibleKeys: string[]) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      // Keep at least one series visible so the chart never goes blank.
      else if (visibleKeys.filter((k) => !next.has(k)).length > 1) next.add(key);
      return next;
    });
  return { hidden, toggle, isHidden: (key: string) => hidden.has(key) };
}

/** Clickable legend: each item shows or hides its series. Only series with data are listed. */
export function ChartLegend({
  items,
  hidden,
  onToggle,
  className = '',
}: {
  items: LegendItem[];
  hidden: Set<string>;
  onToggle: (key: string, visibleKeys: string[]) => void;
  className?: string;
}) {
  const shown = items.filter((i) => i.hasData !== false);
  if (shown.length === 0) return null;
  const keys = shown.map((i) => i.key);
  const single = shown.length === 1;

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {shown.map((i) => {
        const off = hidden.has(i.key);
        return (
          <button
            key={i.key}
            type="button"
            onClick={() => onToggle(i.key, keys)}
            disabled={single}
            aria-pressed={!off}
            title={single ? i.label : off ? `Show ${i.label}` : `Hide ${i.label}`}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium transition-colors disabled:cursor-default ${
              off ? 'text-gray-400 hover:bg-gray-100' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 transition-colors"
              style={off ? { background: 'transparent', boxShadow: `inset 0 0 0 1.5px ${i.color}` } : { background: i.color }}
            />
            <span className={off ? 'line-through' : ''}>{i.label}</span>
            {i.value && <span className={off ? 'text-gray-300' : 'text-gray-500'}>{i.value}</span>}
          </button>
        );
      })}
    </div>
  );
}
