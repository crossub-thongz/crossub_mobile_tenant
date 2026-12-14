'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Lock, Mail, Phone } from 'lucide-react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useAuth } from '@/components/providers/auth-provider';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { fetchLiveProfile } from '@/lib/tenant-live';
import { tenancyAccounting } from '@/lib/tenant-selection';

export default function PersonalPage() {
  const { user, status } = useAuth();
  const { lease, tenancies, loading } = useTenantData();
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof fetchLiveProfile>> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchLiveProfile()
      .then((next) => {
        if (!cancelled) setProfile(next);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load this profile');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selected = tenancies.find((item) => item.id === lease?.id);
  const selfManage = tenancyAccounting(selected ?? {}) === 'self_managed';
  const contact = selfManage ? 'your agent' : 'your account manager';
  const name = [profile?.firstName ?? user?.firstName, profile?.lastName ?? user?.lastName]
    .filter(Boolean)
    .join(' ');
  const email = profile?.email || user?.email || '';
  const phone = profile?.phone?.trim() || user?.phone?.trim() || '';
  const waiting = status === 'loading' || loading || (!profile && !error);

  return (
    <TenantShell title="Personal information" backHref={ROUTES.PROFILE}>
      <div className="space-y-3">
        {waiting ? <p className="text-muted-foreground text-sm">Loading your details…</p> : null}
        {!waiting ? (
          <p className="text-muted-foreground text-sm">
            These details come from the tenancy. To correct them, send a request to {contact}.
          </p>
        ) : null}
        {error ? <p className="text-destructive text-sm">{error}</p> : null}
        {!waiting ? (
          <section className="space-y-3 rounded-[18px] bg-card p-4">
            <div className="flex items-center justify-between">
              <p className="text-muted-foreground text-[11px] font-bold tracking-wide">Name</p>
              <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                <Lock className="size-3.5" />
                Read only
              </span>
            </div>
            <p className="text-lg font-bold">{name || 'Not on this account'}</p>
            <p className="text-muted-foreground text-xs">A correction is a request to {contact}.</p>
            <div className="flex items-start gap-3 border-t border-border pt-3">
              <Mail className="mt-0.5 size-5 text-primary" />
              <div>
                <p className="text-muted-foreground text-xs">Email</p>
                <p className="text-sm font-semibold">{email || 'Not on this account'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 size-5 text-primary" />
              <div>
                <p className="text-muted-foreground text-xs">Phone</p>
                <p className="text-sm font-semibold">{phone || 'Not on this account'}</p>
              </div>
            </div>
          </section>
        ) : null}
        {!waiting ? (
          <Button asChild variant="outline" className="w-full">
            <Link href={`${ROUTES.MESSAGES_NEW}?subject=${encodeURIComponent('Personal information correction')}`}>
              {selfManage ? 'Request a correction from your agent' : 'Request a correction from your account manager'}
            </Link>
          </Button>
        ) : null}
      </div>
    </TenantShell>
  );
}
