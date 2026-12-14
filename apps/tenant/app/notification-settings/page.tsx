'use client';

import { useEffect, useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { ROUTES } from '@/constants/routes';
import {
  loadNoticePrefs,
  NOTICE_ROWS,
  saveNoticePref,
  type NoticeTypeId,
} from '@/lib/notice-preferences';

export default function NotificationSettingsPage() {
  const [prefs, setPrefs] = useState<Record<NoticeTypeId, boolean> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setPrefs(loadNoticePrefs());
  }, []);

  function toggle(id: NoticeTypeId, next: boolean) {
    setError(null);
    try {
      setPrefs(saveNoticePref(id, next));
      setSaved(true);
    } catch {
      setError('Could not save that choice on this browser');
    }
  }

  return (
    <TenantShell title="Notifications preferences" backHref={ROUTES.PROFILE}>
      <div className="space-y-3">
        <p className="text-muted-foreground text-sm">Choose how you receive routine tenancy updates.</p>
        {error ? <p className="text-destructive text-sm">{error}</p> : null}
        {saved ? <p className="text-primary text-sm">Saved on this browser</p> : null}
        <p className="text-muted-foreground text-[11px] font-bold tracking-wide">Activity alerts</p>
        <section className="overflow-hidden rounded-[18px] bg-card">
          {NOTICE_ROWS.map((row) => (
            <label key={row.id} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{row.title}</span>
                <span className="text-muted-foreground block text-xs">{row.hint}</span>
              </span>
              <input
                type="checkbox"
                className="accent-primary size-5"
                checked={prefs?.[row.id] !== false}
                onChange={(event) => toggle(row.id, event.target.checked)}
              />
            </label>
          ))}
        </section>
      </div>
    </TenantShell>
  );
}
