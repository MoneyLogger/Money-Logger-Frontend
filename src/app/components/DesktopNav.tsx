import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { MoreHorizontal } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';

export interface NavItem {
  path: string;
  label: string;
  icon: typeof MoreHorizontal;
}

const GAP = 4; // px between tabs (gap-1)
const MORE_WIDTH = 44; // px reserved for the "more" button

/**
 * Tablet/desktop navigation that shows as many tabs (icon + label) as fit in the
 * available width and moves the rest into a "more" (⋯) dropdown, like mobile.
 */
export function DesktopNav({ items, isActive }: { items: NavItem[]; isActive: (path: string) => boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(items.length);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const measure = measureRef.current;
    if (!box || !measure) return;

    const calc = () => {
      const available = box.clientWidth;
      const widths = Array.from(measure.children).map((c) => (c as HTMLElement).offsetWidth);
      const total = widths.reduce((s, w, i) => s + w + (i ? GAP : 0), 0);
      if (total <= available) return setVisible(widths.length);
      let used = 0;
      let count = 0;
      for (let i = 0; i < widths.length; i++) {
        const next = used + (i ? GAP : 0) + widths[i];
        if (next + GAP + MORE_WIDTH > available) break;
        used = next;
        count++;
      }
      setVisible(count);
    };

    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(box);
    return () => ro.disconnect();
  }, [items.length]);

  const shown = items.slice(0, visible);
  const hidden = items.slice(visible);
  const hiddenActive = hidden.some((i) => isActive(i.path));

  const tabClass = (active: boolean) =>
    `relative flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
      active ? 'text-blue-700' : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
    }`;

  return (
    <div ref={boxRef} className="relative flex-1 min-w-0 flex items-center justify-center overflow-hidden py-1">
      {/* Invisible copy used only to measure each tab's natural width */}
      <div ref={measureRef} aria-hidden className="absolute left-0 top-0 flex gap-1 invisible pointer-events-none">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <span key={item.path} className={tabClass(false)}>
              <Icon className="w-4 h-4" />
              {item.label}
            </span>
          );
        })}
      </div>

      <nav className="flex items-center gap-1 min-w-0" aria-label="Main">
        {shown.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link key={item.path} to={item.path} data-tour={`nav-${item.path}`} className={tabClass(active)} aria-current={active ? 'page' : undefined}>
              {active && (
                <motion.span
                  layoutId="activeNav"
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-100 to-purple-100 -z-10"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <Icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}

        {hidden.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={`w-10 h-9 shrink-0 flex items-center justify-center rounded-xl transition-colors ${
                  hiddenActive ? 'bg-gradient-to-r from-blue-100 to-purple-100 text-blue-700' : 'text-gray-600 hover:bg-white/60 hover:text-gray-900'
                }`}
                data-tour="nav-more"
                aria-label="More pages"
                title="More"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-white">
              {hidden.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <DropdownMenuItem key={item.path} asChild>
                    <Link to={item.path} className={`flex items-center gap-2 ${active ? 'text-blue-700 font-semibold' : ''}`}>
                      <Icon className="w-4 h-4" /> {item.label}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </nav>
    </div>
  );
}
