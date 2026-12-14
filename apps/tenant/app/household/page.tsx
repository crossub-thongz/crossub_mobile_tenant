'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { fetchHousehold, type LiveHouseholdMember } from '@/lib/tenant-live';

const HOUSEHOLD_ROLE: Record<string, string> = {
  PRIMARY_TENANT: 'Primary tenant',
  CO_TENANT: 'Co-tenant',
  OCCUPANT: 'Occupant',
  GUARANTOR: 'Guarantor',
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function HouseholdPage() {
  const [members, setMembers] = useState<LiveHouseholdMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchHousehold()
      .then((rows) => {
        if (!cancelled) setMembers(rows);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load household members');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const count = members?.length ?? 0;

  return (
    <TenantShell title="Household members" backHref={ROUTES.PROFILE}>
      <div className="space-y-3">
        {error ? <p className="text-destructive text-sm">{error}</p> : null}
        {!members && !error ? <p className="text-muted-foreground text-sm">Loading household members…</p> : null}
        {members && count === 0 ? (
          <p className="rounded-2xl bg-secondary px-3 py-2 text-sm">No household members are recorded on this tenancy.</p>
        ) : null}
        {count > 0 ? (
          <p className="text-muted-foreground text-[11px] font-bold tracking-wide">
            {count} {count === 1 ? 'Member' : 'Members'}
          </p>
        ) : null}
        {members?.map((member) => {
          const name = member.name || 'Name not recorded';
          return (
            <section key={member.id} className="flex items-center gap-3 rounded-[18px] bg-card p-4">
              <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-xs font-bold text-primary">
                {initials(name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">
                  {name}
                  {member.isSelf ? ' (you)' : ''}
                </span>
                <span className="text-muted-foreground block text-xs">
                  {member.role === 'PRIMARY_TENANT' ? 'Tenant · Primary contact' : HOUSEHOLD_ROLE[member.role] || member.role}
                </span>
              </span>
            </section>
          );
        })}
        <p className="text-muted-foreground text-center text-sm">Need to add or remove a housemate?</p>
        <Button asChild variant="outline" className="w-full">
          <Link href={`${ROUTES.MESSAGES_NEW}?subject=${encodeURIComponent('Household update')}`}>
            Request a household update
          </Link>
        </Button>
      </div>
    </TenantShell>
  );
}
