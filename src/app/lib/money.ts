// Exact rupee formatting and arithmetic.
//
// Amounts are stored to the paisa (2 decimals). Never round them to whole rupees:
// ₹1,234.50 must show as ₹1,234.50, not ₹1,235. Maths is done in integer paise
// so 0.1 + 0.2 is exactly 0.30 and never 0.30000000000000004.

type Amount = number | string | null | undefined;

/** Amount → integer paise (exact for any value with up to 2 decimals). */
export function toPaise(value: Amount): number {
  const n = typeof value === 'string' ? Number(value.trim() || 0) : Number(value ?? 0);
  if (!Number.isFinite(n)) return 0;
  // Math.round here only removes binary floating-point noise (12.34 * 100 = 1233.9999…).
  return Math.round(n * 100);
}

export const fromPaise = (paise: number) => paise / 100;

/** Exact sum of amounts. */
export const addMoney = (...values: Amount[]) => fromPaise(values.reduce<number>((s, v) => s + toPaise(v), 0));

/** Exact a - b. */
export const subMoney = (a: Amount, b: Amount) => fromPaise(toPaise(a) - toPaise(b));

const whole = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
const paise = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * "₹1,23,456.78" — exact to the paisa. Whole amounts drop the ".00"
 * (₹500), anything with paise keeps both digits (₹500.50).
 */
export function formatINR(value: Amount, opts: { sign?: boolean; abs?: boolean } = {}): string {
  const p = toPaise(value);
  const neg = p < 0 && !opts.abs;
  const a = Math.abs(p);
  const body = a % 100 === 0 ? whole.format(a / 100) : paise.format(a / 100);
  const prefix = neg ? '-' : opts.sign && p > 0 ? '+' : '';
  return `${prefix}₹${body}`;
}

/** Number only, no ₹ ("1,234.50"), same exactness rules. */
export function formatAmount(value: Amount): string {
  return formatINR(value, { abs: true }).slice(1);
}

/** Validates a typed amount: positive, at most 2 decimals. Returns the canonical string or null. */
export function parseAmountInput(raw: string): string | null {
  const t = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(t) && !/^\d*\.\d{1,2}$/.test(t)) return null;
  const p = toPaise(t);
  if (p <= 0) return null;
  return (p / 100).toFixed(2);
}
