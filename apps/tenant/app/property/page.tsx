'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { addressLines } from '@/lib/address-lines';
import { isCurrentTenancy } from '@/lib/tenant-selection';
import { formatCurrency } from '@/lib/utils';

export default function PropertyPage() {
  const router = useRouter();
  const { tenancies, lease, selectTenancy, loading } = useTenantData();
  const active = tenancies.filter((item) => isCurrentTenancy(item.status));
  const previous = tenancies.filter((item) => !isCurrentTenancy(item.status));
  const showing = active.find((item) => item.id === lease?.id)?.id;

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
        {active.length > 0 ? <p className="text-muted-foreground text-[11px] font-bold tracking-wide">Current properties</p> : null}
        {active.map((item) => (
          <PropertyCard key={item.id} item={item} selected={showing === item.id} onPress={() => choose(item.id)} />
        ))}
        {previous.length > 0 ? (
          <details className="rounded-[18px] bg-card px-4">
            <summary className="cursor-pointer py-4 text-sm font-semibold">Previous properties ({previous.length})</summary>
            <div className="space-y-3 pb-4">
              {previous.map((item) => (
                <PropertyCard key={item.id} item={item} previous href={`/property/history/${item.id}`} />
              ))}
            </div>
          </details>
        ) : null}
        {active.length === 0 && tenancies.length > 0 ? (
          <p className="rounded-2xl bg-secondary px-3 py-2 text-sm">No current tenancy is on this account. Previous tenancies are read only.</p>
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
  href,
}: {
  item: { id: string; propertyAddress?: string | null; propertySuburb?: string | null; weeklyRent?: number | null; status: string };
  selected?: boolean;
  previous?: boolean;
  onPress?: () => void;
  href?: string;
}) {
  const lines = addressLines(item.propertyAddress, item.propertySuburb);
  const body = (
    <>
      <p className="text-sm font-bold">{lines.street}</p>
      {lines.locality ? <p className="text-muted-foreground mt-1 text-xs">{lines.locality}</p> : null}
      <p className="text-muted-foreground mt-1 text-xs">
        {previous ? 'Ended' : selected ? 'Selected' : 'Current'}
        {!previous && item.weeklyRent ? ` · ${formatCurrency(item.weeklyRent)} / week` : ''}
      </p>
    </>
  );
  const className = `block w-full rounded-[18px] bg-card p-4 text-left ${selected ? 'ring-2 ring-primary' : ''}`;
  if (href) {
    return (
      <Link href={href} className={className}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onPress} className={className}>
      {body}
    </button>
  );
}
