import { Link } from 'react-router';
import { format } from 'date-fns';
import { Mail, Plus, RefreshCw, Users, Megaphone, ShieldAlert, ChevronRight, Loader2, AlertTriangle, CheckCircle2, PauseCircle } from 'lucide-react';
import { useState } from 'react';
import { api, EmailCampaign } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { AdminCard, PageIntro } from '../../components/admin/AdminUI';

export function campaignState(c: EmailCampaign) {
  if (c.done) {
    return c.failed
      ? { label: `${c.failed} failed`, icon: AlertTriangle, cls: 'bg-red-50 text-red-700 border-red-200' }
      : { label: 'Sent', icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  return c.sent || c.failed
    ? { label: `Paused · ${c.pending} left`, icon: PauseCircle, cls: 'bg-amber-50 text-amber-800 border-amber-200' }
    : { label: 'Not sent yet', icon: PauseCircle, cls: 'bg-amber-50 text-amber-800 border-amber-200' };
}

export function KindBadge({ kind }: { kind: EmailCampaign['kind'] }) {
  return kind === 'notice' ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
      <ShieldAlert className="w-3 h-3" /> Account notice
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
      <Megaphone className="w-3 h-3" /> Announcement
    </span>
  );
}

export function AdminEmails() {
  const [version, setVersion] = useState(0);
  const { data, error, loading } = useApi(() => api.getAdminEmails(), [version]);
  const rows = data?.results ?? [];

  return (
    <div>
      <PageIntro title="Emails" subtitle="Send announcements and account notices to your users.">
        <button
          onClick={() => setVersion((v) => v + 1)}
          className="inline-flex items-center gap-2 h-9 px-3 rounded-xl text-sm font-medium bg-white border border-gray-200 text-gray-700 hover:border-purple-300 hover:text-purple-700"
          aria-label="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
        <Link
          to="/admin/emails/new"
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-sm hover:shadow"
        >
          <Plus className="w-4 h-4" /> <span className="hidden sm:inline">New email</span>
          <span className="sm:hidden">New</span>
        </Link>
      </PageIntro>

      {error && <AdminCard className="p-4 text-sm text-red-600 mb-4">{error}</AdminCard>}

      {loading && !data ? (
        <AdminCard className="py-16 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
        </AdminCard>
      ) : rows.length === 0 ? (
        <AdminCard className="py-14 px-6 flex flex-col items-center text-center">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-50 to-purple-50 text-purple-600 mb-3">
            <Mail className="w-7 h-7" />
          </div>
          <p className="font-semibold text-gray-900">No emails sent yet</p>
          <p className="text-sm text-gray-500 mt-1 max-w-sm">
            Tell your users about a new feature, invite inactive users back, or warn everyone about maintenance.
          </p>
          <Link
            to="/admin/emails/new"
            className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Write your first email
          </Link>
        </AdminCard>
      ) : (
        <AdminCard className="divide-y divide-gray-100 overflow-hidden">
          {rows.map((c) => {
            const st = campaignState(c);
            const Icon = st.icon;
            return (
              <Link key={c.id} to={`/admin/emails/${c.id}`} className="flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 hover:bg-purple-50/40 transition-colors">
                <div className="hidden sm:flex w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-blue-50 to-purple-50 text-purple-600 items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-gray-900 truncate">{c.subject}</p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-xs text-gray-500">
                    <KindBadge kind={c.kind} />
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {c.audience_label}
                    </span>
                    <span>·</span>
                    <span>{format(new Date(c.created_at), 'd MMM yyyy, h:mm a')}</span>
                    {c.created_by && <span className="hidden md:inline">· by {c.created_by}</span>}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${st.cls}`}>
                    <Icon className="w-3 h-3" /> {st.label}
                  </span>
                  <p className="text-xs text-gray-500 mt-1 tabular-nums">
                    {c.sent}/{c.total - c.skipped} delivered
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
              </Link>
            );
          })}
        </AdminCard>
      )}
    </div>
  );
}
