import { ReactNode } from 'react';

export function AdminCard({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-2xl bg-white/90 backdrop-blur-sm border border-gray-200/70 shadow-sm ${className}`}>{children}</div>
  );
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 px-4 sm:px-6 pt-4 sm:pt-5">
      <div className="min-w-0">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        {subtitle && <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageIntro({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return (
    <div className="flex items-start sm:items-end justify-between gap-3 mb-5 sm:mb-6">
      <div className="min-w-0">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">{title}</h2>
        <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
      </div>
      {children && <div className="flex items-center gap-2 shrink-0">{children}</div>}
    </div>
  );
}

/** Financial health labels, matching the backend admin API (dashboard rule). */
export const healthStyles = {
  healthy: { label: 'Healthy', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500', color: '#10b981' },
  caution: { label: 'Caution', chip: 'bg-amber-50 text-amber-700 border-amber-200', bar: 'bg-amber-500', color: '#f59e0b' },
  at_risk: { label: 'At risk', chip: 'bg-red-50 text-red-700 border-red-200', bar: 'bg-red-500', color: '#ef4444' },
  none: { label: 'No data', chip: 'bg-gray-50 text-gray-500 border-gray-200', bar: 'bg-gray-300', color: '#cbd5e1' },
} as const;

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

const avatarGradients = [
  'from-blue-500 to-purple-600',
  'from-emerald-500 to-teal-600',
  'from-pink-500 to-rose-600',
  'from-amber-500 to-orange-600',
  'from-violet-500 to-indigo-600',
  'from-cyan-500 to-blue-600',
];

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const g = avatarGradients[name.length % avatarGradients.length];
  const s = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';
  return (
    <div className={`${s} shrink-0 rounded-full bg-gradient-to-br ${g} text-white font-semibold flex items-center justify-center`}>
      {initials(name)}
    </div>
  );
}
