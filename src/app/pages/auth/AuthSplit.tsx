import { ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Activity, FileText, Monitor, BarChart3, Info, Lock, ChevronUp, Check, TrendingUp, Eye, EyeOff } from 'lucide-react';

/**
 * Split auth layout ported from the Django templates (accounts/login.html, signup.html):
 * a feature carousel on the left (hidden on phones) and the form panel on the right.
 */

type Slide = {
  icon: typeof Activity;
  title: string;
  text: string;
  card: { val: string; lbl: string; badge?: string; valColor?: string; pos: string; delay: string };
  bars?: boolean;
  pills?: string[];
};

const slides: Slide[] = [
  {
    icon: Activity,
    title: 'Track Every Rupee',
    text: 'Monitor income, expenses, savings, and budgets from one intelligent dashboard.',
    bars: true,
    card: { val: '₹1,25,000', lbl: 'Monthly Savings', badge: '+18% vs last month', pos: 'top-[12%] right-[8%]', delay: '0s' },
  },
  {
    icon: FileText,
    title: 'Smart Expense Tracking',
    text: 'Record daily expenses and organize them into categories instantly.',
    card: { val: '356', lbl: 'Transactions Logged', pos: 'bottom-[15%] left-[6%]', delay: '0.5s' },
  },
  {
    icon: Monitor,
    title: 'Budget Like a Pro',
    text: 'Create monthly budgets and stay informed before overspending.',
    card: { val: '78%', lbl: 'Budget Remaining', valColor: '#22C55E', pos: 'top-[20%] right-[6%]', delay: '1s' },
  },
  {
    icon: BarChart3,
    title: 'Powerful Reports',
    text: 'Understand spending patterns through advanced financial analytics.',
    card: { val: '📊', lbl: 'Monthly Report Generated', pos: 'bottom-[12%] right-[8%]', delay: '1.5s' },
  },
  {
    icon: Info,
    title: 'AI Financial Insights',
    text: 'Receive intelligent recommendations based on your spending habits.',
    card: { val: '3', lbl: 'New Recommendations', pos: 'top-[15%] left-[6%]', delay: '2s' },
  },
  {
    icon: Lock,
    title: 'Bank-Level Security',
    text: 'Protect your financial information with encrypted cloud storage and secure backups.',
    pills: ['256-bit Encryption', 'Secure Backups', 'SOC 2 Compliant'],
    card: { val: '🔐', lbl: '256-bit Encryption Enabled', pos: 'bottom-[18%] right-[10%]', delay: '2.5s' },
  },
];

const barHeights = ['60%', '85%', '45%', '92%', '70%', '55%', '78%'];

function SlidePanel() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setCurrent((c) => (c + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <div
      className="hidden md:block relative overflow-hidden md:basis-[40%] lg:basis-[55%] shrink-0 bg-[linear-gradient(135deg,#f8fafc_0%,#f1f5f9_50%,#f8fafc_100%)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex w-full h-full transition-transform duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ transform: `translateX(-${current * 100}%)` }}>
        {slides.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.title} className="relative shrink-0 basis-full h-full flex flex-col items-center justify-center p-10 lg:p-[60px]" aria-hidden={i !== current}>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_40%,rgba(147,51,234,0.04)_0%,transparent_60%),radial-gradient(ellipse_at_70%_60%,rgba(147,51,234,0.02)_0%,transparent_50%)]" />
              <div className="relative z-[1] text-center max-w-[520px]">
                <div className="w-[72px] h-[72px] rounded-[20px] mx-auto mb-7 flex items-center justify-center bg-gradient-to-br from-[rgba(147,51,234,0.08)] to-[rgba(147,51,234,0.02)] border border-[rgba(147,51,234,0.12)] shadow-[0_8px_24px_rgba(147,51,234,0.06)]">
                  <Icon className="w-8 h-8 text-[#9333ea]" strokeWidth={1.8} />
                </div>
                <h2 className="text-[1.6rem] lg:text-[2rem] font-bold text-[#0f172a] mb-3 tracking-[-0.01em]">{s.title}</h2>
                <p className="text-[1.05rem] text-[#64748b] leading-relaxed max-w-[400px] mx-auto">{s.text}</p>
              </div>

              {s.bars && (
                <div className="relative z-[1] mt-9 w-full max-w-[440px] h-[180px]">
                  <div className="flex items-end justify-center gap-2 h-[140px]">
                    {barHeights.map((h, j) => (
                      <div key={j} className="w-7 rounded-t-md opacity-50 bg-gradient-to-t from-[#9333ea] to-[#5ee4e4]" style={{ height: h }} />
                    ))}
                  </div>
                </div>
              )}

              {s.pills && (
                <div className="relative z-[1] flex gap-4 flex-wrap justify-center mt-7">
                  {s.pills.map((p) => (
                    <div key={p} className="px-[18px] py-2 rounded-full border border-[#e2e8f0] bg-white text-[#64748b] text-[0.85rem] font-medium flex items-center gap-1.5 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
                      <Check className="w-3.5 h-3.5 text-[#22C55E]" strokeWidth={2.5} /> {p}
                    </div>
                  ))}
                </div>
              )}

              <div
                className={`hidden lg:block absolute z-[2] px-[22px] py-4 rounded-2xl bg-white/90 backdrop-blur-xl border border-[rgba(226,232,240,0.8)] shadow-[0_8px_32px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.02)] text-left animate-[authFloat_4s_ease-in-out_infinite] ${s.card.pos}`}
                style={{ animationDelay: s.card.delay }}
              >
                <div className="text-[1.6rem] font-bold leading-tight" style={{ color: s.card.valColor ?? '#0f172a' }}>
                  {s.card.val}
                </div>
                <div className="text-[0.8rem] text-[#64748b] mt-0.5">{s.card.lbl}</div>
                {s.card.badge && (
                  <div className="inline-flex items-center gap-[3px] text-[0.78rem] text-[#22C55E] font-semibold mt-1">
                    <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.5} /> {s.card.badge}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="absolute bottom-[30px] left-1/2 -translate-x-1/2 flex gap-2.5 z-[5]">
        {slides.map((s, i) => (
          <button
            key={s.title}
            onClick={() => setCurrent(i)}
            aria-label={`Show slide ${i + 1}: ${s.title}`}
            className={`h-2 rounded-full transition-all duration-300 ${i === current ? 'w-7 bg-[#9333ea]' : 'w-2 bg-[#cbd5e1] hover:bg-[#94a3b8]'}`}
          />
        ))}
      </div>
    </div>
  );
}

export function AuthSplit({ title, subtitle, children, wide = false }: { title: string; subtitle: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-screen md:h-screen bg-[#f0f4f8] md:flex md:items-center md:justify-center text-[#1e293b]">
      <style>{`@keyframes authFloat { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-8px) } }
@keyframes authFadeIn { from { opacity: 0; transform: scale(0.98) } to { opacity: 1; transform: scale(1) } }
@keyframes authSlideUp { from { opacity: 0; transform: translateY(16px) } to { opacity: 1; transform: translateY(0) } }`}</style>
      <div className="flex flex-col md:flex-row w-full min-h-screen md:min-h-0 md:w-[90vw] md:h-[90vh] md:rounded-[32px] overflow-hidden bg-white md:shadow-[0_4px_40px_rgba(0,0,0,0.04),0_20px_60px_rgba(0,0,0,0.03)] animate-[authFadeIn_0.5s_ease]">
        <SlidePanel />

        <div className="relative flex-1 flex md:items-center justify-center bg-white overflow-y-auto px-4 sm:px-5 py-7 md:p-10 md:before:content-[''] md:before:absolute md:before:inset-y-0 md:before:left-0 md:before:w-px md:before:bg-[linear-gradient(to_bottom,transparent,#e2e8f0,transparent)]">
          <div className={`w-full ${wide ? 'max-w-[520px]' : 'max-w-[420px]'} mt-6 md:mt-0 animate-[authSlideUp_0.5s_ease]`}>
            <div className="text-right mb-1">
              <Link to="/welcome" className="text-[#9333ea] text-[0.82rem] font-medium hover:opacity-70">
                ← Back to home
              </Link>
            </div>
            <div className="flex items-center gap-3 mb-6 md:mb-9">
              <div className="w-[52px] h-[52px] rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                <TrendingUp className="w-7 h-7 text-white" />
              </div>
              <div className="text-[1.2rem] font-bold text-[#0f172a]">
                Money <span className="text-[#9333ea]">Logger</span>
              </div>
            </div>
            <div className="mb-7 md:mb-8">
              <h1 className="text-[1.4rem] md:text-[1.75rem] font-bold text-[#0f172a] mb-1.5 tracking-[-0.01em]">{title}</h1>
              <p className="text-[#64748b] text-[0.95rem]">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Template styles for inputs/labels/buttons. */
export const authLabel = 'block text-[0.82rem] font-semibold text-[#64748b] mb-[7px] tracking-[0.01em]';
export const authInput =
  'w-full px-4 py-3.5 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl text-base sm:text-[0.95rem] text-[#1e293b] placeholder:text-[#94a3b8] outline-none transition-all focus:border-[#9333ea] focus:shadow-[0_0_0_3px_rgba(147,51,234,0.08)] focus:bg-white';
export const authButton =
  'w-full min-h-[52px] py-4 rounded-xl text-base font-semibold text-white bg-gradient-to-br from-[#9333ea] to-[#a855f7] transition-all hover:-translate-y-px hover:shadow-[0_8px_24px_rgba(147,51,234,0.2)] active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0 disabled:shadow-none';
export const authLink = 'text-[#9333ea] font-semibold hover:opacity-70 transition-opacity';

/** Password input with the template's show/hide eye toggle. */
export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className={`${authInput} pr-11`} />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 flex text-[#94a3b8] hover:text-[#9333ea] transition-colors"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
      </button>
    </div>
  );
}

export function AuthDivider({ label = 'OR CONTINUE WITH' }: { label?: string }) {
  return (
    <div className="flex items-center gap-4 my-6 text-[#94a3b8] text-[0.8rem]">
      <div className="h-px flex-1 bg-[#e2e8f0]" />
      {label}
      <div className="h-px flex-1 bg-[#e2e8f0]" />
    </div>
  );
}
