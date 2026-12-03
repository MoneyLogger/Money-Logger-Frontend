import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';

/**
 * "Email updates" on/off switch for the profile menu, the mobile "More" sheet and
 * the Profile page. ON by default for every user; they can turn it off.
 */
export function EmailUpdatesToggle({ className = '' }: { className?: string }) {
  const { user, updateUser } = useAuth();
  // Default on: only an explicit `false` from the server means the user turned it off.
  const [on, setOn] = useState<boolean>(user?.email_updates !== false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .getEmailPreferences()
      .then((r) => !cancelled && setOn(r.email_updates))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = async () => {
    if (saving) return;
    const next = !on;
    setOn(next);
    setSaving(true);
    try {
      const res = await api.setEmailPreferences(next);
      updateUser({ email_updates: res.email_updates });
      toast.success(res.message);
    } catch (err) {
      setOn(!next);
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={(e) => {
        e.preventDefault();
        toggle();
      }}
      className={`w-full flex items-center gap-3 text-left ${className}`}
    >
      <Mail className="w-4 h-4 shrink-0" />
      <span className="flex-1 min-w-0">
        <span className="block">Email updates</span>
        <span className="block text-[11px] text-gray-400 font-normal">News and tips from Money Logger</span>
      </span>
      <span className={`relative w-9 h-5 shrink-0 rounded-full transition-colors ${on ? 'bg-purple-600' : 'bg-gray-300'} ${saving ? 'opacity-60' : ''}`}>
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}
