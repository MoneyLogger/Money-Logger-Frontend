import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  TrendingUp,
  ArrowRight,
  Bell,
  DollarSign,
  Wallet,
  Activity,
  BarChart2,
  PiggyBank,
  Brain,
  Check,
  Home,
  LayoutGrid,
  LogIn,
  UserPlus,
  LayoutDashboard,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/* ─────────────────────────────────────────────────────────────────────────
   Scoped styles (ported from the Django templates/landing.html).
   Everything is prefixed with .ml-landing so nothing leaks into the app.
   ───────────────────────────────────────────────────────────────────────── */
const CSS = `
.ml-landing {
  --primary: #2563eb;
  --primary-dark: #1d4ed8;
  --secondary: #9333ea;
  --brand: linear-gradient(to right, var(--primary), var(--secondary));
  --success: #16a34a;
  --danger: #dc2626;
  --text: #374151;
  --text-muted: #6b7280;
  --text-light: #9ca3af;
  --border: #e5e7eb;
  --glass-bg: rgba(255, 255, 255, 0.8);
  --glass-border: rgba(229, 231, 235, 0.5);
  --radius-md: 0.75rem;
  --radius-lg: 1rem;
  --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.05);
  --shadow-lg: 0 10px 25px rgba(0, 0, 0, 0.1);
  --blur: blur(10px);
  --transition: all 0.2s;

  position: relative;
  min-height: 100vh;
  overflow-x: hidden;
  background: linear-gradient(to bottom right, #eff6ff, #faf5ff, #fce7f3);
  color: var(--text);
  font-family: 'Inter', sans-serif;
}
.ml-landing *, .ml-landing *::before, .ml-landing *::after { box-sizing: border-box; }
.ml-landing a { text-decoration: none; color: inherit; }
.ml-landing h1, .ml-landing h2, .ml-landing h3, .ml-landing p, .ml-landing ul { margin: 0; padding: 0; }

.ml-landing .container { max-width: 1280px; margin: 0 auto; padding: 0 1.5rem; width: 100%; }
.ml-landing .glass {
  background: var(--glass-bg);
  backdrop-filter: var(--blur);
  -webkit-backdrop-filter: var(--blur);
  border: 1px solid var(--glass-border);
}
.ml-landing .text-gradient {
  background: var(--brand);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

/* Header / Nav */
.ml-landing .header {
  position: sticky; top: 0; z-index: 100;
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: var(--blur);
  -webkit-backdrop-filter: var(--blur);
  border-bottom: 1px solid var(--glass-border);
}
.ml-landing .nav { display: flex; align-items: center; justify-content: space-between; height: 70px; }
.ml-landing .logo { display: flex; align-items: center; gap: 0.7rem; }
.ml-landing .logo-text { font-size: 1.15rem; font-weight: 800; color: #1f2937; line-height: 1.1; }
.ml-landing .logo-subtitle { font-size: 0.7rem; color: var(--text-muted); font-weight: 500; }
.ml-landing .nav-actions { display: flex; align-items: center; gap: 0.75rem; }
.ml-landing .menu-btn {
  display: none; width: 42px; height: 42px; border-radius: var(--radius-md);
  border: 1px solid var(--border); background: rgba(255,255,255,0.8); color: #374151;
  align-items: center; justify-content: center; cursor: pointer;
}
.ml-landing .mobile-menu {
  display: none; flex-direction: column; gap: 0.5rem;
  padding: 0.75rem 1.5rem 1.25rem; border-top: 1px solid var(--glass-border);
}
.ml-landing .mobile-menu .btn { width: 100%; }

.ml-landing .btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
  padding: 0.65rem 1.4rem; border-radius: var(--radius-md);
  font-size: 0.95rem; font-weight: 600; cursor: pointer; border: none;
  transition: var(--transition); white-space: nowrap;
}
.ml-landing .btn-ghost { background: transparent; color: var(--text); border: 1px solid var(--border); }
.ml-landing .btn-ghost:hover { border-color: var(--primary); color: var(--primary); }
.ml-landing .btn-ghost.no-border { border-color: transparent; }
.ml-landing .btn-primary { background: var(--brand); color: #fff; box-shadow: var(--shadow-md); }
.ml-landing .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 10px 25px rgba(37, 99, 235, 0.3); }
.ml-landing .btn-lg { padding: 0.9rem 2rem; font-size: 1.05rem; }
.ml-landing .btn-white { background: #fff; color: var(--primary-dark); }
.ml-landing .btn-white:hover { transform: translateY(-2px); box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2); }
.ml-landing .btn-outline-white { background: transparent; color: #fff; border: 1px solid rgba(255, 255, 255, 0.6); }
.ml-landing .btn-outline-white:hover { background: rgba(255, 255, 255, 0.12); }

/* Hero */
.ml-landing .hero { position: relative; padding: 5rem 0 4rem; text-align: center; isolation: isolate; }
.ml-landing .blob {
  position: absolute; border-radius: 50%; filter: blur(70px); opacity: 0.5; z-index: -1;
  animation: mlFloat 9s ease-in-out infinite; pointer-events: none;
}
.ml-landing .blob-1 { width: 320px; height: 320px; background: #bfdbfe; top: -60px; left: -40px; }
.ml-landing .blob-2 { width: 280px; height: 280px; background: #e9d5ff; top: 40px; right: -30px; animation-delay: -3s; }
.ml-landing .blob-3 { width: 240px; height: 240px; background: #fbcfe8; bottom: -80px; left: 40%; animation-delay: -6s; }
@keyframes mlFloat {
  0%, 100% { transform: translateY(0) translateX(0); }
  50% { transform: translateY(-30px) translateX(20px); }
}

.ml-landing .badge {
  display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.4rem 1rem; border-radius: 999px;
  background: rgba(37, 99, 235, 0.08); color: var(--primary-dark);
  font-size: 0.8rem; font-weight: 600; margin-bottom: 1.5rem;
}
.ml-landing .badge .dot {
  width: 7px; height: 7px; border-radius: 50%; background: var(--success);
  box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.5); animation: mlPulse 2s infinite;
}
@keyframes mlPulse {
  0% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.5); }
  70% { box-shadow: 0 0 0 8px rgba(22, 163, 74, 0); }
  100% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0); }
}
.ml-landing .hero h1 {
  font-size: clamp(1.85rem, 7vw, 4rem); font-weight: 800; line-height: 1.12;
  letter-spacing: -0.02em; color: #111827; margin-bottom: 1.25rem; overflow-wrap: break-word;
}
.ml-landing .hero p.sub {
  font-size: clamp(1rem, 2.5vw, 1.25rem); color: var(--text-muted);
  max-width: 620px; margin: 0 auto 2rem; line-height: 1.6;
}
.ml-landing .hero-cta { display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap; }
.ml-landing .hero-note { margin-top: 1rem; font-size: 0.85rem; color: var(--text-light); }

.ml-landing .hero-logo {
  width: 120px; height: 120px; margin: 0 auto 1.25rem; border-radius: 28px;
  background: var(--brand); color: #fff; display: flex; align-items: center; justify-content: center;
  filter: drop-shadow(0 12px 22px rgba(37, 99, 235, 0.28));
  animation: mlFloatLogo 4.5s ease-in-out infinite;
}
@keyframes mlFloatLogo { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }

/* Phone mockup */
.ml-landing .phone-wrap { position: relative; width: 300px; max-width: 100%; margin: 3.5rem auto 0; text-align: left; }
.ml-landing .phone {
  position: relative; background: #0f172a; border-radius: 44px; padding: 12px;
  box-shadow: 0 45px 80px -25px rgba(15, 23, 42, 0.55), inset 0 0 0 2px rgba(255, 255, 255, 0.06);
  animation: mlFloatPhone 6s ease-in-out infinite;
}
.ml-landing .phone-notch {
  position: absolute; top: 12px; left: 50%; transform: translateX(-50%);
  width: 120px; height: 22px; background: #0f172a; border-radius: 0 0 16px 16px; z-index: 3;
}
.ml-landing .phone-screen {
  position: relative; background: linear-gradient(to bottom, #eff6ff, #faf5ff 60%, #fce7f3);
  border-radius: 33px; overflow: hidden; padding: 28px 15px 18px;
}
.ml-landing .app-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 13px; }
.ml-landing .app-brand { display: flex; align-items: center; gap: 7px; font-weight: 800; font-size: 0.85rem; color: #1f2937; }
.ml-landing .app-brand .ic {
  width: 26px; height: 26px; border-radius: 8px; background: var(--brand);
  display: flex; align-items: center; justify-content: center; color: #fff;
}
.ml-landing .app-bell {
  width: 30px; height: 30px; border-radius: 9px; background: rgba(255,255,255,0.7);
  border: 1px solid var(--glass-border); display: flex; align-items: center; justify-content: center; color: #6b7280;
}
.ml-landing .app-balance {
  background: var(--brand); color: #fff; border-radius: 18px; padding: 15px;
  box-shadow: 0 14px 26px -12px rgba(37, 99, 235, 0.65);
}
.ml-landing .app-balance .lbl { font-size: 0.68rem; opacity: 0.85; font-weight: 500; }
.ml-landing .app-balance .amt { font-size: 1.7rem; font-weight: 800; margin-top: 2px; line-height: 1; }
.ml-landing .app-wallets { display: flex; gap: 8px; margin-top: 12px; }
.ml-landing .app-wallets span {
  flex: 1; background: rgba(255, 255, 255, 0.18); border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 10px; padding: 7px 9px; font-size: 0.64rem; font-weight: 600;
}
.ml-landing .app-mini-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 13px; }
.ml-landing .app-mini { background: #fff; border: 1px solid #eef0f4; border-radius: 14px; padding: 11px; }
.ml-landing .app-mini .l { font-size: 0.6rem; color: #6b7280; font-weight: 600; }
.ml-landing .app-mini .v { font-size: 1.05rem; font-weight: 800; margin-top: 3px; line-height: 1; }
.ml-landing .app-mini .v.green { color: var(--success); }
.ml-landing .app-mini .v.red { color: var(--danger); }
.ml-landing .app-mini.ring-card { display: flex; align-items: center; gap: 10px; }
.ml-landing .app-ring { position: relative; width: 42px; height: 42px; flex-shrink: 0; }
.ml-landing .app-ring svg { transform: rotate(-90deg); }
.ml-landing .app-ring .num {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  font-size: 0.8rem; font-weight: 800; color: var(--success);
}
.ml-landing .app-chart { margin-top: 13px; background: #fff; border: 1px solid #eef0f4; border-radius: 14px; padding: 12px; }
.ml-landing .app-chart .ttl { font-size: 0.6rem; color: #6b7280; font-weight: 600; margin-bottom: 9px; }
.ml-landing .app-bars { display: flex; align-items: flex-end; gap: 6px; height: 54px; }
.ml-landing .app-bars .bar {
  flex: 1; border-radius: 5px 5px 0 0; background: var(--brand); opacity: 0.85;
  transform-origin: bottom; transform: scaleY(0);
  animation: mlBarGrow 1s cubic-bezier(0.16,1,0.3,1) forwards;
}
.ml-landing .coin {
  position: absolute; border-radius: 50%; background: linear-gradient(135deg, #fde047, #f59e0b);
  color: #92400e; font-weight: 800; display: flex; align-items: center; justify-content: center;
  box-shadow: 0 12px 22px -6px rgba(245, 158, 11, 0.65); z-index: 4;
}
.ml-landing .coin-1 { top: 36px; left: -16px; width: 44px; height: 44px; font-size: 1.2rem; animation: mlFloatCoin 4s ease-in-out infinite; }
.ml-landing .coin-2 { bottom: 80px; right: -14px; width: 34px; height: 34px; font-size: 0.95rem; animation: mlFloatCoin 4s ease-in-out infinite 1.4s; }
@keyframes mlFloatPhone { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-14px) rotate(-0.6deg); } }
@keyframes mlFloatCoin { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }
@keyframes mlBarGrow { to { transform: scaleY(1); } }
@media (max-width: 360px) { .ml-landing .phone-wrap { width: 272px; } }

/* Sections */
.ml-landing section.block { padding: 4.5rem 0; scroll-margin-top: 70px; }
.ml-landing .section-head { text-align: center; max-width: 640px; margin: 0 auto 3rem; }
.ml-landing .section-head h2 {
  font-size: clamp(1.7rem, 4vw, 2.5rem); font-weight: 800; color: #111827;
  margin-bottom: 0.85rem; letter-spacing: -0.01em;
}
.ml-landing .section-head p { color: var(--text-muted); font-size: 1.05rem; line-height: 1.6; }

.ml-landing .features { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; }
.ml-landing .feature { padding: 1.75rem; border-radius: var(--radius-lg); transition: var(--transition); }
.ml-landing .feature:hover { transform: translateY(-6px); box-shadow: var(--shadow-lg); }
.ml-landing .feature-icon {
  width: 48px; height: 48px; border-radius: var(--radius-md); display: flex;
  align-items: center; justify-content: center; margin-bottom: 1.1rem; color: #fff;
}
.ml-landing .ic-blue { background: linear-gradient(135deg, #3b82f6, #2563eb); }
.ml-landing .ic-purple { background: linear-gradient(135deg, #a855f7, #7c3aed); }
.ml-landing .ic-green { background: linear-gradient(135deg, #22c55e, #16a34a); }
.ml-landing .ic-amber { background: linear-gradient(135deg, #fbbf24, #f59e0b); }
.ml-landing .ic-pink { background: linear-gradient(135deg, #f472b6, #db2777); }
.ml-landing .ic-teal { background: linear-gradient(135deg, #2dd4bf, #0d9488); }
.ml-landing .feature h3 { font-size: 1.15rem; font-weight: 700; color: #1f2937; margin-bottom: 0.5rem; }
.ml-landing .feature p { color: var(--text-muted); font-size: 0.95rem; line-height: 1.6; }

.ml-landing .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; }
.ml-landing .step { text-align: center; padding: 1.75rem; border-radius: var(--radius-lg); position: relative; }
.ml-landing .step-num {
  width: 44px; height: 44px; margin: 0 auto 1rem; border-radius: 50%; background: var(--brand);
  color: #fff; font-weight: 800; font-size: 1.1rem; display: flex; align-items: center; justify-content: center;
}
.ml-landing .step h3 { font-size: 1.1rem; font-weight: 700; color: #1f2937; margin-bottom: 0.5rem; }
.ml-landing .step p { color: var(--text-muted); font-size: 0.95rem; line-height: 1.6; }

/* Survival highlight */
.ml-landing .survival {
  display: grid; grid-template-columns: 1fr 1fr; gap: 2.5rem; align-items: center;
  padding: 2.5rem; border-radius: var(--radius-lg); box-shadow: var(--shadow-lg);
}
.ml-landing .survival h2 {
  font-size: clamp(1.6rem, 4vw, 2.3rem); font-weight: 800; color: #111827;
  margin-bottom: 1rem; letter-spacing: -0.01em;
}
.ml-landing .survival ul { list-style: none; margin-top: 1.25rem; }
.ml-landing .survival li {
  display: flex; align-items: flex-start; gap: 0.65rem; margin-bottom: 0.9rem;
  color: var(--text); font-size: 0.98rem;
}
.ml-landing .survival li svg { flex-shrink: 0; color: var(--success); margin-top: 2px; }
.ml-landing .gauge { position: relative; width: 220px; height: 220px; margin: 0 auto; }
.ml-landing .gauge svg { transform: rotate(-90deg); }
.ml-landing .gauge .track { fill: none; stroke: #e5e7eb; stroke-width: 16; }
.ml-landing .gauge .progress {
  fill: none; stroke: url(#mlGaugeGrad); stroke-width: 16; stroke-linecap: round;
  stroke-dasharray: 565; transition: stroke-dashoffset 1.6s ease;
}
.ml-landing .gauge .center {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
}
.ml-landing .gauge .center .num { font-size: 3rem; font-weight: 800; color: var(--success); line-height: 1; }
.ml-landing .gauge .center .cap { font-size: 0.8rem; color: var(--text-muted); font-weight: 600; margin-top: 0.3rem; }

/* CTA */
.ml-landing .cta {
  text-align: center; padding: 3.5rem 2rem; border-radius: var(--radius-lg);
  background: var(--brand); color: #fff; box-shadow: 0 20px 40px rgba(37, 99, 235, 0.25);
}
.ml-landing .cta h2 { font-size: clamp(1.7rem, 4vw, 2.4rem); font-weight: 800; margin-bottom: 0.85rem; }
.ml-landing .cta p { opacity: 0.92; font-size: 1.05rem; margin: 0 auto 2rem; max-width: 520px; }

/* Footer */
.ml-landing footer { padding: 2.5rem 0 7rem; text-align: center; color: var(--text-muted); font-size: 0.9rem; }
.ml-landing footer .logo { justify-content: center; margin-bottom: 1rem; }
.ml-landing footer .link { color: var(--primary); font-weight: 600; }

/* Reveal (pure CSS, can never get stuck hidden) */
@keyframes mlRevealIn { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
.ml-landing .reveal { animation: mlRevealIn 0.7s ease both; }
.ml-landing .reveal:nth-child(2) { animation-delay: 0.08s; }
.ml-landing .reveal:nth-child(3) { animation-delay: 0.16s; }
.ml-landing .reveal:nth-child(4) { animation-delay: 0.24s; }
.ml-landing .reveal:nth-child(5) { animation-delay: 0.32s; }
@media (prefers-reduced-motion: reduce) {
  .ml-landing .reveal, .ml-landing .blob, .ml-landing .phone, .ml-landing .coin, .ml-landing .hero-logo { animation: none; }
}

/* Mobile toast bottom navbar */
.ml-landing .toast-nav { display: none; }
@keyframes mlToastUp { from { transform: translate(-50%, 120%); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }

@media (max-width: 768px) {
  .ml-landing .nav-actions { display: none; }
  .ml-landing .menu-btn { display: inline-flex; }
  .ml-landing .mobile-menu.open { display: flex; }
  .ml-landing .features, .ml-landing .steps { grid-template-columns: 1fr; }
  .ml-landing .survival { grid-template-columns: 1fr; padding: 1.75rem; }
  .ml-landing .hero { padding: 3rem 0 2.5rem; }
  .ml-landing .blob { opacity: 0.3; filter: blur(55px); }
  .ml-landing .blob-1, .ml-landing .blob-2, .ml-landing .blob-3 { width: 190px; height: 190px; }
  .ml-landing .hero h1 { font-size: clamp(1.5rem, 6vw, 2.4rem); line-height: 1.25; }
  .ml-landing .hero p.sub { font-size: 0.98rem; }
  .ml-landing .hero-cta { flex-direction: column; }
  .ml-landing .hero-cta .btn { width: 100%; }
  .ml-landing .cta { padding: 2.5rem 1.25rem; }
  .ml-landing .cta .btn { white-space: normal; }

  .ml-landing .toast-nav {
    display: flex; position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%);
    z-index: 200; width: calc(100% - 28px); max-width: 460px;
    background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
    border: 1px solid var(--glass-border); border-radius: 999px; padding: 0.5rem;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.15); align-items: center; justify-content: space-around;
    animation: mlToastUp 0.5s ease;
  }
  .ml-landing .toast-item {
    display: flex; flex-direction: column; align-items: center; gap: 2px; flex: 1;
    padding: 0.35rem 0; color: var(--text-muted); font-size: 0.68rem; font-weight: 600;
    border-radius: 999px; transition: var(--transition); background: none; border: none; cursor: pointer;
  }
  .ml-landing .toast-item.active { color: var(--primary); }
  .ml-landing .toast-item.cta-pill {
    flex: 0 0 auto; flex-direction: row; gap: 0.4rem; background: var(--brand); color: #fff;
    padding: 0.6rem 1.1rem; font-size: 0.8rem; box-shadow: var(--shadow-md);
  }
}
`;

/* ── Helpers ─────────────────────────────────────────────────────────────── */

/** Fires once when the element scrolls (at least `threshold`) into view. */
function useInView<T extends Element>(threshold = 0.5) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold, inView]);
  return [ref, inView] as const;
}

/** Animated count-up (ease-out cubic, 1.4s) that starts when scrolled into view. */
function CountUp({ to, prefix = '', className, style }: { to: number; prefix?: string; className?: string; style?: CSSProperties }) {
  const [ref, inView] = useInView<HTMLSpanElement>(0.5);
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const duration = 1400;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(to * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);
  return (
    <span ref={ref} className={className} style={style}>
      {prefix}
      {val.toLocaleString('en-IN')}
    </span>
  );
}

function LogoMark({ size = 42 }: { size?: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-md shrink-0"
      style={{ width: size, height: size }}
    >
      <TrendingUp className="w-5 h-5 text-white" />
    </div>
  );
}

function Logo() {
  return (
    <>
      <LogoMark />
      <div style={{ textAlign: 'left' }}>
        <div className="logo-text">Money Logger</div>
        <div className="logo-subtitle">Financial Survival Tracker</div>
      </div>
    </>
  );
}

function scrollToId(id: string) {
  if (id === 'top') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ── Content ─────────────────────────────────────────────────────────────── */

const FEATURES: { icon: ReactNode; color: string; title: string; text: string }[] = [
  {
    icon: <DollarSign size={24} />,
    color: 'ic-blue',
    title: 'Income & Expense Tracking',
    text: 'Log every transaction in seconds — categorize, pin, edit or trash. Soft-delete keeps your data safe, nothing is ever lost by accident.',
  },
  {
    icon: <Wallet size={24} />,
    color: 'ic-purple',
    title: 'UPI & Hand Cash Wallets',
    text: 'Two separate wallets that mirror real life. Switch money between them instantly, with live balance checks that stop you from overspending.',
  },
  {
    icon: <Activity size={24} />,
    color: 'ic-green',
    title: 'Survival Score & Forecast',
    text: 'A 0–100 health score, daily burn rate and "days until broke" projection so you always know whether you\'ll make it to month-end.',
  },
  {
    icon: <BarChart2 size={24} />,
    color: 'ic-amber',
    title: 'Visual Analytics',
    text: 'Daily trends, monthly bars and category breakdowns. Tap any category to drill in, navigate month-by-month, and spot leaks at a glance.',
  },
  {
    icon: <PiggyBank size={24} />,
    color: 'ic-pink',
    title: 'Budgets & Savings Goals',
    text: 'Set per-category budgets and savings targets. Watch your goals fill up, add or withdraw any time, and stay accountable to future-you.',
  },
  {
    icon: <Brain size={24} />,
    color: 'ic-teal',
    title: 'What-If Mode & Export',
    text: 'Test hypothetical spends without touching your real data, then export everything to Excel whenever you need a full report.',
  },
];

const STEPS = [
  { title: 'Create your free account', text: 'Sign up with email or Google in seconds. Your data is private, encrypted and yours alone.' },
  { title: 'Log income & expenses', text: 'Add transactions across UPI and Hand Cash. Money Logger keeps both balances perfectly in sync.' },
  { title: 'Watch your survival score', text: 'Get instant warnings, forecasts and analytics so you always know where you stand.' },
];

const SURVIVAL_POINTS = [
  'Real-time health score from 0 to 100',
  '"Days until broke" & projected month-end balance',
  "Smart alerts when today's spend beats your average",
  'Weekly & daily burn-rate tracking',
];

const BARS = [45, 70, 38, 88, 55, 30, 62];
const SCORE = 82;

/* ── Sub-sections ────────────────────────────────────────────────────────── */

function PhoneMockup() {
  const ringC = 107; // 2πr, r=17
  const [ringFilled, setRingFilled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setRingFilled(true), 400);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="phone-wrap reveal">
      <span className="coin coin-1">₹</span>
      <span className="coin coin-2">₹</span>
      <div className="phone">
        <div className="phone-notch" />
        <div className="phone-screen">
          <div className="app-top">
            <div className="app-brand">
              <span className="ic">
                <TrendingUp size={15} />
              </span>
              Money Logger
            </div>
            <div className="app-bell">
              <Bell size={15} />
            </div>
          </div>

          <div className="app-balance">
            <div className="lbl">Available Balance</div>
            <CountUp to={17300} prefix="₹" className="amt" style={{ display: 'block' }} />
            <div className="app-wallets">
              <span>UPI · ₹9,800</span>
              <span>Hand · ₹7,500</span>
            </div>
          </div>

          <div className="app-mini-grid">
            <div className="app-mini">
              <div className="l">Income</div>
              <CountUp to={48500} prefix="₹" className="v green" style={{ display: 'block' }} />
            </div>
            <div className="app-mini">
              <div className="l">Expense</div>
              <CountUp to={31200} prefix="₹" className="v red" style={{ display: 'block' }} />
            </div>
            <div className="app-mini ring-card">
              <div className="app-ring">
                <svg width="42" height="42" viewBox="0 0 42 42">
                  <circle cx="21" cy="21" r="17" fill="none" stroke="#e5e7eb" strokeWidth="5" />
                  <circle
                    cx="21"
                    cy="21"
                    r="17"
                    fill="none"
                    stroke="#16a34a"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringFilled ? ringC - (ringC * SCORE) / 100 : ringC}
                    style={{ transition: 'stroke-dashoffset 1.4s ease' }}
                  />
                </svg>
                <CountUp to={SCORE} className="num" />
              </div>
              <div>
                <div className="l">Survival</div>
                <div className="v" style={{ color: 'var(--success)', fontSize: '0.8rem' }}>
                  Healthy
                </div>
              </div>
            </div>
            <div className="app-mini">
              <div className="l">Days Left</div>
              <CountUp to={24} className="v" style={{ display: 'block', color: 'var(--primary)' }} />
            </div>
          </div>

          <div className="app-chart">
            <div className="ttl">This week's spending</div>
            <div className="app-bars">
              {BARS.map((h, i) => (
                <div key={i} className="bar" style={{ height: `${h}%`, animationDelay: `${0.1 + i * 0.08}s` }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SurvivalGauge() {
  const [ref, inView] = useInView<SVGCircleElement>(0.5);
  const circumference = 565; // 2πr, r=90
  return (
    <div className="gauge">
      <svg width="220" height="220" viewBox="0 0 200 200">
        <defs>
          <linearGradient id="mlGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset="100%" stopColor="#16a34a" />
          </linearGradient>
        </defs>
        <circle className="track" cx="100" cy="100" r="90" />
        <circle
          ref={ref}
          className="progress"
          cx="100"
          cy="100"
          r="90"
          style={{ strokeDashoffset: inView ? circumference - (circumference * SCORE) / 100 : circumference }}
        />
      </svg>
      <div className="center">
        <CountUp to={SCORE} className="num" />
        <div className="cap">Survival Score</div>
      </div>
    </div>
  );
}

/* ── Page ────────────────────────────────────────────────────────────────── */

export function Landing() {
  const { isAuthenticated } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<'top' | 'features'>('top');

  // Toast nav active state on scroll
  useEffect(() => {
    const onScroll = () => {
      const features = document.getElementById('features');
      const y = window.scrollY + 120;
      setActiveToast(features && y >= features.offsetTop ? 'features' : 'top');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu on Escape / when resizing up to desktop
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    const onResize = () => window.innerWidth > 768 && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  const go = (id: string) => {
    setMenuOpen(false);
    scrollToId(id);
  };

  const year = new Date().getFullYear();

  return (
    <div className="ml-landing">
      <style>{CSS}</style>

      {/* ── Header ─────────────────────────────────────────── */}
      <header className="header">
        <div className="container nav">
          <a
            href="#top"
            className="logo"
            onClick={(e) => {
              e.preventDefault();
              go('top');
            }}
          >
            <Logo />
          </a>
          <nav className="nav-actions">
            <button type="button" className="btn btn-ghost no-border" onClick={() => go('features')}>
              Features
            </button>
            <button type="button" className="btn btn-ghost no-border" onClick={() => go('how')}>
              How it works
            </button>
            {isAuthenticated ? (
              <Link to="/" className="btn btn-primary">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost">
                  Log In
                </Link>
                <Link to="/signup" className="btn btn-primary">
                  Sign Up Free
                </Link>
              </>
            )}
          </nav>
          <button
            type="button"
            className="menu-btn"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        <div className={`mobile-menu${menuOpen ? ' open' : ''}`}>
          <button type="button" className="btn btn-ghost no-border" onClick={() => go('features')}>
            Features
          </button>
          <button type="button" className="btn btn-ghost no-border" onClick={() => go('how')}>
            How it works
          </button>
          {isAuthenticated ? (
            <Link to="/" className="btn btn-primary" onClick={() => setMenuOpen(false)}>
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost" onClick={() => setMenuOpen(false)}>
                Log In
              </Link>
              <Link to="/signup" className="btn btn-primary" onClick={() => setMenuOpen(false)}>
                Sign Up Free
              </Link>
            </>
          )}
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="hero" id="top">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />
        <div className="container">
          <div className="hero-logo reveal" aria-label="Money Logger logo" role="img">
            <TrendingUp size={60} strokeWidth={2.2} />
          </div>
          <div className="reveal">
            <span className="badge">
              <span className="dot" /> Know exactly how long your money lasts
            </span>
          </div>
          <h1 className="reveal">
            Track every ₹upee.
            <br />
            <span className="text-gradient">Survive every month.</span>
          </h1>
          <p className="sub reveal">
            Money Logger tracks your income, expenses and cash across UPI &amp; Hand Cash, forecasts your survival
            score, and warns you <em>before</em> you run out — not after.
          </p>
          <div className="hero-cta reveal">
            {isAuthenticated ? (
              <Link to="/" className="btn btn-primary btn-lg">
                Go to Dashboard <ArrowRight size={18} strokeWidth={2.5} />
              </Link>
            ) : (
              <>
                <Link to="/signup" className="btn btn-primary btn-lg">
                  Start Free <ArrowRight size={18} strokeWidth={2.5} />
                </Link>
                <Link to="/login" className="btn btn-ghost btn-lg">
                  Log In
                </Link>
              </>
            )}
          </div>
          <p className="hero-note reveal">Free forever · No card required · Built for ₹ Indian wallets</p>

          <PhoneMockup />
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────── */}
      <section className="block" id="features">
        <div className="container">
          <div className="section-head reveal">
            <h2>Everything you need to stay in control</h2>
            <p>
              A complete personal-finance toolkit designed around how you actually spend — UPI, cash and everything
              in between.
            </p>
          </div>
          <div className="features">
            {FEATURES.map((f) => (
              <div key={f.title} className="feature glass reveal">
                <div className={`feature-icon ${f.color}`}>{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ───────────────────────────────────── */}
      <section className="block" id="how">
        <div className="container">
          <div className="section-head reveal">
            <h2>Up and running in three steps</h2>
            <p>No spreadsheets, no setup headaches. Just clarity about your money.</p>
          </div>
          <div className="steps">
            {STEPS.map((s, i) => (
              <div key={s.title} className="step glass reveal">
                <div className="step-num">{i + 1}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Survival highlight ─────────────────────────────── */}
      <section className="block">
        <div className="container">
          <div className="survival glass reveal">
            <div>
              <span className="badge">
                <span className="dot" /> The feature people stay for
              </span>
              <h2>Never get surprised by an empty wallet again</h2>
              <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Money Logger reads your spending pattern and tells you the truth — in plain language.
              </p>
              <ul>
                {SURVIVAL_POINTS.map((p) => (
                  <li key={p}>
                    <Check size={20} strokeWidth={2.5} />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <SurvivalGauge />
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────── */}
      <section className="block">
        <div className="container">
          <div className="cta reveal">
            <h2>Take control of your money today</h2>
            <p>Join Money Logger and finally know exactly where every rupee goes — and how long it lasts.</p>
            <div className="hero-cta">
              {isAuthenticated ? (
                <Link to="/" className="btn btn-white btn-lg">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/signup" className="btn btn-white btn-lg">
                    Create Free Account
                  </Link>
                  <Link to="/login" className="btn btn-outline-white btn-lg">
                    <svg width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                      <path
                        fill="#fff"
                        d="M12 11v3.6h5.1c-.2 1.3-1.6 3.9-5.1 3.9-3.1 0-5.6-2.5-5.6-5.6S8.9 7.3 12 7.3c1.8 0 2.9.8 3.6 1.4l2.5-2.4C16.5 4.8 14.5 4 12 4 6.9 4 2.8 8.1 2.8 13.2S6.9 22.4 12 22.4c5.3 0 8.8-3.7 8.8-9 0-.6-.1-1-.2-1.4H12Z"
                      />
                    </svg>
                    Continue with Google
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────── */}
      <footer>
        <div className="container">
          <div className="logo">
            <Logo />
          </div>
          <p>&copy; {year} Money Logger · Built for everyday wallets in ₹</p>
          <p style={{ marginTop: '0.5rem' }}>
            {isAuthenticated ? (
              <Link to="/" className="link">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="link">
                  Log In
                </Link>
                &nbsp;·&nbsp;
                <Link to="/signup" className="link">
                  Sign Up
                </Link>
              </>
            )}
          </p>
        </div>
      </footer>

      {/* ── Mobile toast bottom navbar ─────────────────────── */}
      <nav className="toast-nav" aria-label="Quick navigation">
        <button type="button" className={`toast-item${activeToast === 'top' ? ' active' : ''}`} onClick={() => go('top')}>
          <Home size={22} />
          Home
        </button>
        <button
          type="button"
          className={`toast-item${activeToast === 'features' ? ' active' : ''}`}
          onClick={() => go('features')}
        >
          <LayoutGrid size={22} />
          Features
        </button>
        {isAuthenticated ? (
          <Link to="/" className="toast-item cta-pill">
            <LayoutDashboard size={22} strokeWidth={2.2} />
            Dashboard
          </Link>
        ) : (
          <>
            <Link to="/login" className="toast-item">
              <LogIn size={22} />
              Log In
            </Link>
            <Link to="/signup" className="toast-item cta-pill">
              <UserPlus size={22} strokeWidth={2.2} />
              Sign Up
            </Link>
          </>
        )}
      </nav>
    </div>
  );
}
