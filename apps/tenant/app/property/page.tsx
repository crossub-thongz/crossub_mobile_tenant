'use client';

import Link from 'next/link';
import { Building2 } from 'lucide-react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { OnboardingPendingAlert } from '@/components/tenant/onboarding-pending-alert';
import { EmptyState } from '@/components/tenant/empty-state';
import { Button } from '@/components/ui/button';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES } from '@/constants/routes';
import { findActiveNewLeasingCase } from '@/lib/new-leasing';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function PropertyPage() {
  const {
    lease,
    leasingOnboarding,
    newLeasingCases,
    vacatingCase,
    loading,
    apiConnected,
    profileUnlinked,
    sessionExpired,
  } = useTenantData();

  const activeNewLeasing =
    findActiveNewLeasingCase(newLeasingCases) ?? newLeasingCases[0];

  const hasPropertyContext = Boolean(lease || leasingOnboarding || activeNewLeasing);

  if (!hasPropertyContext) {
    if (loading) {
      return (
        <TenantShell title="Property">
          <p className="text-muted-foreground text-sm">Loading your property…</p>
        </TenantShell>
      );
    }

    // Four distinct states, and they used to collapse into three — a 401 fell through to the
    // network message, so an expired session told the tenant to check their connection.
    const description = apiConnected
      ? 'Your login is active, but no approved application or onboarding case was found for this account. Ask your agent (or admin) to send tenant login credentials again from the approved application — that links your account to the property.'
      : profileUnlinked
        ? 'You are signed in, but this login is not linked to your rental application yet. Use the exact email from your approval credentials email, or ask admin to resend tenant login from the approved application.'
        : sessionExpired
          ? 'Your session has expired. Sign out and sign in again to reload your property — your details are still here.'
          : 'We could not load your property just now. Check your internet connection and pull down to refresh; if it keeps happening, sign out and sign in again.';

    return (
      <TenantShell title="Property">
        <EmptyState
          icon={Building2}
          title="No property linked"
          description={description}
          action={
            <Button asChild>
              <Link href={ROUTES.PROPERTIES}>Browse new leasing properties</Link>
            </Button>
          }
        />
      </TenantShell>
    );
  }

  const address =
    lease?.propertyAddress ??
    leasingOnboarding?.propertyAddress ??
    activeNewLeasing!.propertyAddress;
  const inOnboarding = Boolean(leasingOnboarding || activeNewLeasing?.onboardingActive);

  return (
    <TenantShell title="Tenancy details">
      <div className="space-y-4">
        <OnboardingPendingAlert />
        <p className="text-muted-foreground text-sm">{address}</p>
        {!lease && inOnboarding ? (
          <p className="text-muted-foreground text-sm">Approved for {address}.</p>
        ) : null}

        {lease ? (
          <>
            <section className="rounded-[18px] bg-card px-4">
              {(
                [
                  ['Start', lease.leaseStart ? formatDate(lease.leaseStart) : ''],
                  ['End', lease.leaseEnd ? formatDate(lease.leaseEnd) : ''],
                  ['Vacate', vacatingCase?.vacatingDate ? formatDate(vacatingCase.vacatingDate) : ''],
                  ['Rent', lease.rentWeekly > 0 ? `${formatCurrency(lease.rentWeekly)} / week` : ''],
                ] as const
              )
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-3 border-b border-border py-3 last:border-b-0">
                    <span className="text-muted-foreground text-xs">{label}</span>
                    <span className="text-right text-sm font-semibold">{value}</span>
                  </div>
                ))}
            </section>
            <Button asChild variant="outline" className="w-full">
              <Link href={ROUTES.MESSAGES_NEW}>Request a correction</Link>
            </Button>
          </>
        ) : inOnboarding ? (
          <Button asChild className="w-full">
            <Link href={ROUTES.ONBOARDING}>Complete move-in checklist</Link>
          </Button>
        ) : null}
      </div>
    </TenantShell>
  );
}
