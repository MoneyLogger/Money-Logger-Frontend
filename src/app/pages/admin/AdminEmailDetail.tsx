import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { ArrowLeft, Loader2, Play, RotateCcw, Users, CheckCircle2, AlertTriangle, Clock, MinusCircle, Copy, Search } from 'lucide-react';
import { api, errorMessage, EmailCampaignDetail, EmailDeliveryStatus } from '../../lib/api';
import { AdminCard } from '../../components/admin/AdminUI';
import { campaignState, KindBadge } from './AdminEmails';

const STATUS: Record<EmailDeliveryStatus, { label: string; icon: typeof Clock; cls: string }> = {
  sent: { label: 'Sent', icon: CheckCircle2, cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  failed: { label: 'Failed', icon: AlertTriangle, cls: 'text-red-700 bg-red-50 border-red-200' },
  pending: { label: 'Waiting', icon: Clock, cls: 'text-amber-800 bg-amber-50 border-amber-200' },
  skipped: { label: 'Unsubscribed', icon: MinusCircle, cls: 'text-gray-600 bg-gray-50 border-gray-200' },
};

type Tab = 'all' | EmailDeliveryStatus;

export function AdminEmailDetail() {
  const { id } = useParams();
  const emailId = Number(id);
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<EmailCampaignDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState('');
  const stop = useRef(false);

  const load = useCallback(async () => {
    try {
      setData(await api.getAdminEmail(emailId));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [emailId]);

  /** Ask the server to send the next few emails until none are left. */
  const running = useRef(false);
  const run = useCallback(async () => {
    if (stop.current || running.current) return;
    running.current = true;
    setSending(true);
    try {
      for (;;) {
        if (stop.current) break;
        const summary = await api.sendAdminEmailBatch(emailId);
        await load();
        if (summary.done) {
          if (!stop.current) {
            if (summary.failed) toast.error(`${summary.sent} sent, ${summary.failed} failed. You can retry the failed ones.`);
            else toast.success(`All ${summary.sent} emails sent.`);
          }
          break;
        }
      }
    } catch (err) {
      toast.error(`Sending paused: ${errorMessage(err)}`);
      await load();
    } finally {
      running.current = false;
      setSending(false);
    }
  }, [emailId, load]);

  useEffect(() => {
    stop.current = false;
    load().then(() => {
      if (params.get('send') === '1') {
        setParams({}, { replace: true });
        run();
      }
    });
    return () => {
      // Leaving the page pauses sending; it can be resumed later.
      stop.current = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailId]);

  const retry = async () => {
    setRetrying(true);
    try {
      await api.retryAdminEmail(emailId);
      await load();
      run();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRetrying(false);
    }
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.deliveries ?? [])
      .filter((d) => tab === 'all' || d.status === tab)
      .filter((d) => !q || d.email.toLowerCase().includes(q) || (d.username ?? '').toLowerCase().includes(q));
  }, [data, tab, query]);

  if (error && !data) {
    return (
      <div>
        <Link to="/admin/emails" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-3">
          <ArrowLeft className="w-4 h-4" /> Emails
        </Link>
        <AdminCard className="p-6 text-sm text-red-600">{error}</AdminCard>
      </div>
    );
  }
  if (!data) {
    return (
      <AdminCard className="py-16 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
      </AdminCard>
    );
  }

  const deliverable = data.total - data.skipped;
  const progress = deliverable ? Math.round(((data.sent + data.failed) / deliverable) * 100) : 100;
  const st = campaignState(data);
  const StIcon = sending ? Loader2 : st.icon;
  const counts: Record<Tab, number> = { all: data.total, sent: data.sent, failed: data.failed, pending: data.pending, skipped: data.skipped };

  return (
    <div>
      <Link to="/admin/emails" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-3">
        <ArrowLeft className="w-4 h-4" /> Emails
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 break-words">{data.subject}</h2>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-xs sm:text-sm text-gray-500">
            <KindBadge kind={data.kind} />
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> {data.audience_label}
            </span>
            <span>·</span>
            <span>{format(new Date(data.created_at), 'd MMM yyyy, h:mm a')}</span>
            {data.created_by && <span>· by {data.created_by}</span>}
          </div>
        </div>
        <div className="flex gap-2">
          {!data.done && !sending && (
            <button
              onClick={() => {
                stop.current = false;
                run();
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-sm"
            >
              <Play className="w-4 h-4" /> {data.sent || data.failed ? 'Continue sending' : 'Start sending'}
            </button>
          )}
          {data.done && data.failed > 0 && (
            <button
              onClick={retry}
              disabled={retrying || sending}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white border border-gray-200 text-sm font-semibold text-gray-700 hover:border-purple-300 hover:text-purple-700 disabled:opacity-50"
            >
              {retrying ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />} Retry {data.failed} failed
            </button>
          )}
        </div>
      </div>

      {/* Progress */}
      <AdminCard className="p-4 sm:p-5 mb-4">
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${sending ? 'bg-blue-50 text-blue-700 border-blue-200' : st.cls}`}>
            <StIcon className={`w-3.5 h-3.5 ${sending ? 'animate-spin' : ''}`} /> {sending ? 'Sending…' : st.label}
          </span>
          <span className="text-sm font-semibold text-gray-900 tabular-nums">
            {data.sent + data.failed} / {deliverable}
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden flex">
          <div className="h-full bg-gradient-to-r from-blue-500 to-purple-600 transition-all" style={{ width: `${deliverable ? (data.sent / deliverable) * 100 : 0}%` }} />
          <div className="h-full bg-red-400 transition-all" style={{ width: `${deliverable ? (data.failed / deliverable) * 100 : 0}%` }} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
          {(['sent', 'failed', 'pending', 'skipped'] as EmailDeliveryStatus[]).map((s) => {
            const S = STATUS[s];
            const Icon = S.icon;
            return (
              <div key={s} className="rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2">
                <p className="text-[11px] text-gray-500 flex items-center gap-1">
                  <Icon className="w-3 h-3" /> {S.label}
                </p>
                <p className="text-lg font-bold text-gray-900 tabular-nums">{counts[s]}</p>
              </div>
            );
          })}
        </div>
        {sending && <p className="text-xs text-gray-500 mt-3">Keep this page open while emails send ({progress}%). If you leave, sending pauses and you can continue later.</p>}
      </AdminCard>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-4 items-start">
        {/* Recipients */}
        <AdminCard className="overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-4 pt-4 pb-3">
            <div className="flex gap-1 p-1 rounded-xl bg-gray-100/80 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(['all', 'sent', 'failed', 'pending', 'skipped'] as Tab[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`shrink-0 px-2.5 h-7 rounded-lg text-xs font-medium ${tab === t ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}
                >
                  {t === 'all' ? 'All' : STATUS[t].label} <span className="text-gray-400">{counts[t]}</span>
                </button>
              ))}
            </div>
            <div className="relative sm:ml-auto sm:w-56">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search recipients"
                className="w-full h-8 pl-8 pr-2 rounded-lg border border-gray-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-300"
              />
            </div>
          </div>
          <div className="divide-y divide-gray-100 max-h-[520px] overflow-y-auto border-t border-gray-100">
            {rows.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-gray-500">No recipients here.</p>
            ) : (
              rows.map((d) => {
                const S = STATUS[d.status];
                const Icon = S.icon;
                return (
                  <div key={d.id} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate">{d.username ?? 'Deleted account'}</p>
                      <p className="text-xs text-gray-500 truncate">{d.email}</p>
                      {d.status === 'failed' && d.error && <p className="text-[11px] text-red-600 mt-0.5 break-words">{d.error}</p>}
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${S.cls}`}>
                        <Icon className="w-3 h-3" /> {S.label}
                      </span>
                      {d.sent_at && <p className="text-[11px] text-gray-400 mt-0.5">{format(new Date(d.sent_at), 'd MMM, h:mm a')}</p>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </AdminCard>

        {/* Message */}
        <AdminCard className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="text-sm font-semibold text-gray-900">Message</p>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(data.body).then(() => toast.success('Message copied'));
              }}
              className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-purple-700"
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
          </div>
          <pre className="whitespace-pre-wrap break-words font-sans text-sm text-gray-700 leading-relaxed bg-gray-50/70 rounded-xl border border-gray-100 p-3 max-h-[440px] overflow-y-auto">
            {data.body}
          </pre>
          {data.button_text && data.button_url && (
            <p className="text-xs text-gray-500 mt-2 break-all">
              Button: <span className="font-semibold text-gray-700">{data.button_text}</span> → {data.button_url}
            </p>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
