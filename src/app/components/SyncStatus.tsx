import { useEffect, useRef, useState } from 'react';
import { CloudOff, CloudUpload, AlertTriangle, RefreshCw, Trash2, Loader2, CheckCircle2, StickyNote, PiggyBank, ArrowRightLeft, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { describeEntry, discardEntry, flushOutbox, retryAll, retryEntry, useOnline, useOutbox, OutboxEntry } from '../lib/outbox';
import { formatINR } from '../lib/money';

const toneStyle = {
  income: { icon: ArrowUpCircle, cls: 'bg-green-100 text-green-600', amount: 'text-green-600', sign: '+' },
  expense: { icon: ArrowDownCircle, cls: 'bg-red-100 text-red-600', amount: 'text-red-600', sign: '-' },
  switch: { icon: ArrowRightLeft, cls: 'bg-blue-100 text-blue-600', amount: 'text-blue-600', sign: '' },
  saving: { icon: PiggyBank, cls: 'bg-purple-100 text-purple-600', amount: 'text-purple-600', sign: '' },
  note: { icon: StickyNote, cls: 'bg-amber-100 text-amber-600', amount: '', sign: '' },
};

/**
 * Header badge: offline / waiting to sync / failed entries, with a panel to
 * retry or discard them. Hidden when everything is synced and online.
 */
export function SyncStatus() {
  const online = useOnline();
  const { entries, syncing, unreachable } = useOutbox();
  const [open, setOpen] = useState(false);
  const [justSynced, setJustSynced] = useState(false);
  const prevCount = useRef(entries.length);

  const failed = entries.filter((e) => e.status === 'failed');
  const waiting = entries.length - failed.length;

  // Tell the user when the connection changes.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      if (!online) toast.info("You're offline. New entries are saved on this device and sync automatically.", { id: 'net' });
      return;
    }
    if (online) toast.success('Back online', { id: 'net', duration: 2500 });
    else toast.info("You're offline. New entries are saved on this device and sync automatically.", { id: 'net' });
  }, [online]);

  // Brief "All synced" confirmation after the queue empties.
  useEffect(() => {
    if (prevCount.current > 0 && entries.length === 0) {
      setJustSynced(true);
      const t = setTimeout(() => setJustSynced(false), 3000);
      prevCount.current = 0;
      return () => clearTimeout(t);
    }
    prevCount.current = entries.length;
  }, [entries.length]);

  if (online && entries.length === 0) {
    if (!justSynced) return null;
    return (
      <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5" /> All synced
      </span>
    );
  }

  const state = failed.length
    ? { label: `${failed.length} failed`, icon: AlertTriangle, cls: 'bg-red-50 text-red-700 border-red-200' }
    : !online || unreachable
      ? { label: waiting ? `Offline · ${waiting}` : 'Offline', icon: CloudOff, cls: 'bg-amber-50 text-amber-800 border-amber-200' }
      : { label: `Syncing ${waiting}`, icon: syncing ? Loader2 : CloudUpload, cls: 'bg-blue-50 text-blue-700 border-blue-200' };
  const Icon = state.icon;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 ${state.cls}`}
          aria-label="Sync status"
        >
          <Icon className={`w-3.5 h-3.5 ${Icon === Loader2 ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">{state.label}</span>
          {entries.length > 0 && <span className="sm:hidden">{failed.length || waiting}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" collisionPadding={12} className="w-[min(22rem,calc(100vw-1.5rem))] p-0 overflow-hidden rounded-2xl">
        <div className="px-4 py-3 border-b bg-gray-50/80">
          <p className="font-semibold text-sm text-gray-900">
            {!online ? "You're offline" : unreachable ? "Can't reach the server" : syncing ? 'Syncing…' : 'Waiting to sync'}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            {entries.length === 0
              ? 'New entries you add are saved on this device and sent automatically.'
              : 'Saved on this device. They are sent automatically, oldest first, as soon as the connection works.'}
          </p>
        </div>

        {entries.length > 0 && (
          <ul className="max-h-72 overflow-y-auto divide-y">
            {entries.map((e) => (
              <EntryRow key={e.id} entry={e} />
            ))}
          </ul>
        )}

        {entries.length > 0 && (
          <div className="flex items-center justify-end gap-2 px-4 py-2.5 border-t bg-white">
            {failed.length > 0 && (
              <button type="button" onClick={retryAll} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-700 hover:bg-red-50">
                Retry failed
              </button>
            )}
            <button
              type="button"
              onClick={() => void flushOutbox()}
              disabled={syncing || !online}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} /> Sync now
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function EntryRow({ entry }: { entry: OutboxEntry }) {
  const d = describeEntry(entry);
  const tone = toneStyle[d.tone];
  const ToneIcon = tone.icon;
  const [confirm, setConfirm] = useState(false);

  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-3">
        <span className={`p-1.5 rounded-lg shrink-0 ${tone.cls}`}>
          <ToneIcon className="w-4 h-4" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium text-gray-900 truncate">{d.title}</p>
            {d.amount != null && (
              <span className={`text-sm font-bold whitespace-nowrap ${tone.amount}`}>
                {tone.sign}
                {formatINR(d.amount)}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 truncate">{d.detail}</p>
          {entry.status === 'failed' ? (
            <p className="mt-1 text-xs text-red-600">{entry.error}</p>
          ) : (
            <p className="mt-1 text-[11px] text-gray-400">{entry.status === 'syncing' ? 'Sending…' : 'Waiting to sync'}</p>
          )}
          <div className="mt-1.5 flex items-center gap-1">
            {entry.status === 'failed' && (
              <button type="button" onClick={() => retryEntry(entry.id)} className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-blue-700 hover:bg-blue-50">
                <RefreshCw className="w-3 h-3" /> Retry
              </button>
            )}
            {entry.status !== 'syncing' &&
              (confirm ? (
                <>
                  <span className="text-[11px] text-gray-500 mr-1">Discard this entry?</span>
                  <button type="button" onClick={() => discardEntry(entry.id)} className="px-2 py-1 rounded-md text-[11px] font-semibold text-white bg-red-600">
                    Discard
                  </button>
                  <button type="button" onClick={() => setConfirm(false)} className="px-2 py-1 rounded-md text-[11px] font-semibold text-gray-600 hover:bg-gray-100">
                    Keep
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setConfirm(true)} className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-gray-500 hover:bg-gray-100 hover:text-red-600">
                  <Trash2 className="w-3 h-3" /> Discard
                </button>
              ))}
          </div>
        </div>
      </div>
    </li>
  );
}
