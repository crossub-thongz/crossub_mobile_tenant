'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { resolvePropertyAddress } from '@/lib/format-address';
import { isCurrentTenancy } from '@/lib/tenant-selection';
import { formatCurrency } from '@/lib/utils';

export default function PropertyPage() {
  const router = useRouter();
  const { tenancies, lease, selectTenancy, loading } = useTenantData();
  const active = tenancies.filter((item) => isCurrentTenancy(item.status));
  const previous = tenancies.filter((item) => !isCurrentTenancy(item.status));
  const showing = lease?.id ?? tenancies[0]?.id;

  function choose(id: string) {
    selectTenancy(id);
    router.push(ROUTES.DASHBOARD);
  }

  return (
    <TenantShell title="My properties" backHref={ROUTES.PROFILE}>
      <div className="space-y-3">
        {loading ? <p className="text-muted-foreground text-sm">Loading your properties…</p> : null}
        {tenancies.length === 0 && !loading ? (
          <p className="rounded-2xl bg-secondary px-3 py-2 text-sm">No properties are on this account.</p>
        ) : null}
        {active.length > 0 ? <p className="text-muted-foreground text-[11px] font-bold tracking-wide">Current</p> : null}
        {active.map((item) => (
          <PropertyCard key={item.id} item={item} selected={showing === item.id} onPress={() => choose(item.id)} />
        ))}
        {previous.length > 0 ? <p className="text-muted-foreground text-[11px] font-bold tracking-wide">Previous</p> : null}
        {previous.map((item) => (
          <PropertyCard key={item.id} item={item} selected={showing === item.id} previous onPress={() => choose(item.id)} />
        ))}
        {active.length === 0 && tenancies.length > 0 ? (
          <p className="rounded-2xl bg-secondary px-3 py-2 text-sm">This tenancy has ended.</p>
        ) : null}
        <p className="text-muted-foreground text-center text-sm">Missing a tenancy?</p>
        <Button asChild variant="outline" className="w-full">
          <Link href={`${ROUTES.MESSAGES_NEW}?subject=${encodeURIComponent('Missing a tenancy')}`}>
            Contact property manager
          </Link>
        </Button>
      </div>
    </TenantShell>
  );
}

function PropertyCard({
  item,
  selected,
  previous,
  onPress,
}: {
  item: { id: string; propertyAddress?: string | null; propertySuburb?: string | null; weeklyRent?: number | null; status: string };
  selected: boolean;
  previous?: boolean;
  onPress: () => void;
}) {
  const address =
    resolvePropertyAddress(item.propertyAddress ?? null, { suburb: item.propertySuburb ?? null }) || 'Your property';
  return (
    <button
      type="button"
      onClick={onPress}
      className={`w-full rounded-[18px] bg-card p-4 text-left ${selected ? 'ring-2 ring-primary' : ''}`}
    >
      <p className="text-sm font-bold">{address}</p>
      <p className="text-muted-foreground mt-1 text-xs">
        {previous ? 'Previous' : 'Current'}
        {item.weeklyRent ? ` · ${formatCurrency(item.weeklyRent)} / week` : ''}
      </p>
    </button>
  );
}
