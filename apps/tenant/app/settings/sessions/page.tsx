'use client';

import { useEffect, useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { fetchSessions, revokeSession, type LiveSession } from '@/lib/tenant-live';
import { formatDateTime } from '@/lib/utils';

function sessionLabel(userAgent: string | null): string {
  let raw = userAgent || '';
  try {
    raw = decodeURIComponent(raw);
  } catch {
    // Keep the original text when it is not encoded.
  }
  if (/ipad/i.test(raw)) return 'iPad';
  if (/iphone|cfnetwork|darwin/i.test(raw)) return 'iPhone';
  if (/android/i.test(raw)) return 'Android';
  return raw.replace(/\s+/g, ' ').trim() || 'Sign-in';
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<LiveSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchSessions()
      .then((rows) => {
        if (!cancelled) setSessions(rows);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load sign-ins');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <TenantShell title="Signed-in devices" backHref={ROUTES.SETTINGS}>
      <div className="space-y-3">
        {error ? <p className="text-destructive text-sm">{error}</p> : null}
        {!sessions && !error ? <p className="text-muted-foreground text-sm">Loading sign-ins…</p> : null}
        {sessions && sessions.length === 0 ? (
          <p className="rounded-2xl bg-secondary px-3 py-2 text-sm">No live sign-ins are recorded.</p>
        ) : null}
        {sessions?.map((session) => (
          <section key={session.id} className="space-y-2 rounded-[18px] bg-card p-4">
            <p className="text-sm font-semibold">{sessionLabel(session.userAgent)}</p>
            <p className="text-muted-foreground text-xs">{formatDateTime(session.createdAt)}</p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setError(null);
                void revokeSession(session.id)
                  .then(() => setSessions((current) => current?.filter((item) => item.id !== session.id) ?? []))
                  .catch((err) => setError(err instanceof Error ? err.message : 'Could not revoke that sign-in'));
              }}
            >
              Revoke this sign-in
            </Button>
          </section>
        ))}
      </div>
    </TenantShell>
  );
}
