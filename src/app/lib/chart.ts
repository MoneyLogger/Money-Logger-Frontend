
import { formatINR } from './money';
// Shared Recharts styling so every chart in the app looks the same on phone, tablet and desktop.

/** ₹45k, ₹1.2L, ₹3.4Cr — short labels for chart axes. */
export function compactINR(value: number): string {
  const v = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (v >= 1e7) return `${sign}₹${+(v / 1e7).toFixed(1)}Cr`;
  if (v >= 1e5) return `${sign}₹${+(v / 1e5).toFixed(1)}L`;
  if (v >= 1e3) return `${sign}₹${+(v / 1e3).toFixed(1)}k`;
  return `${sign}₹${v}`;
}

export const inr = (value: number) => formatINR(value);

export const chartMargin = { top: 8, right: 8, left: 0, bottom: 0 };

export const gridProps = { strokeDasharray: '4 4', stroke: '#e5e7eb', vertical: false } as const;

export const xAxisProps = {
  stroke: '#9ca3af',
  tick: { fontSize: 11, fill: '#6b7280' },
  tickLine: false,
  axisLine: { stroke: '#e5e7eb' },
  minTickGap: 12,
  tickMargin: 8,
} as const;

export const yAxisProps = {
  stroke: '#9ca3af',
  tick: { fontSize: 11, fill: '#6b7280' },
  tickLine: false,
  axisLine: false,
  width: 52,
  tickFormatter: compactINR,
} as const;

export const tooltipProps = {
  contentStyle: {
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    boxShadow: '0 8px 20px rgba(0, 0, 0, 0.08)',
    fontSize: 12,
    padding: '8px 12px',
  },
  labelStyle: { fontWeight: 600, color: '#111827', marginBottom: 4 },
  cursor: { fill: 'rgba(147, 51, 234, 0.06)' },
  formatter: (value: number) => inr(value),
} as const;

export const legendProps = {
  iconType: 'circle' as const,
  iconSize: 8,
  wrapperStyle: { fontSize: 12, paddingTop: 8 },
};
