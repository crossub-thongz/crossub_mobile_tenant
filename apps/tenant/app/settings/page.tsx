'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useAuth } from '@/components/providers/auth-provider';
import { ROUTES } from '@/constants/routes';
import { fetchSessions } from '@/lib/tenant-live';

export default function SettingsPage() {
  const { user } = useAuth();
  const [activeCount, setActiveCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchSessions()
      .then((rows) => {
        if (!cancelled) setActiveCount(rows.length);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load sign-ins');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <TenantShell title="Privacy and security" backHref={ROUTES.PROFILE}>
      <div className="space-y-3">
        {user?.email ? (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <Lock className="size-4 text-primary" />
            {user.email}
          </p>
        ) : null}
        {error ? <p className="text-destructive text-sm">{error}</p> : null}
        <p className="text-muted-foreground text-[11px] font-bold tracking-wide">Sign-in and verification</p>
        <Link href="/settings/password" className="flex items-center gap-3 rounded-[18px] bg-card px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Password</span>
            <span className="text-muted-foreground block text-xs">Change it in the app</span>
          </span>
          <span className="text-muted-foreground">›</span>
        </Link>
        <p className="text-muted-foreground text-[11px] font-bold tracking-wide">Device and sessions</p>
        <section className="overflow-hidden rounded-[18px] bg-card">
          <div className="border-b border-border px-4 py-3">
            <p className="text-sm font-semibold">Face ID or fingerprint</p>
            <p className="text-muted-foreground text-xs">Quickly unlock on this device. Turn this on in the CROSSUB phone app.</p>
          </div>
          <Link href="/settings/sessions" className="flex items-center gap-3 px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Signed-in devices</span>
              <span className="text-muted-foreground block text-xs">Manage active sessions</span>
            </span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-primary">
              {activeCount == null ? 'Loading' : `${activeCount} Active`}
            </span>
            <span className="text-muted-foreground">›</span>
          </Link>
        </section>
      </div>
    </TenantShell>
  );
}
