'use client';

import { useParams } from 'next/navigation';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES } from '@/constants/routes';
import { addressLines } from '@/lib/address-lines';
import { isCurrentTenancy } from '@/lib/tenant-selection';
import { formatDate } from '@/lib/utils';

export default function PreviousPropertyPage() {
  const params = useParams<{ id: string }>();
  const { tenancies, loading } = useTenantData();
  const item = tenancies.find((row) => row.id === params.id);
  const current = item ? isCurrentTenancy(item.status) : false;
  const lines = item ? addressLines(item.propertyAddress, item.propertySuburb) : null;
  const period = item
    ? [item.startDate ? formatDate(item.startDate) : '', item.endDate ? formatDate(item.endDate) : '']
        .filter(Boolean)
        .join(' – ')
    : '';

  return (
    <TenantShell title="Previous property" backHref={ROUTES.PROPERTY}>
      <div className="space-y-3">
        {loading ? <p className="text-muted-foreground text-sm">Loading your properties…</p> : null}
        {!loading && (!item || current || !lines) ? (
          <p className="rounded-2xl bg-secondary px-3 py-2 text-sm">This previous tenancy is not on the account.</p>
        ) : null}
        {item && !current && lines ? (
          <section className="space-y-2 rounded-[18px] bg-card p-4">
            <p className="w-fit rounded-full bg-[#dcf5ec] px-2 py-1 text-[11px] font-semibold text-[#09654f]">Tenant</p>
            <h2 className="text-lg font-bold">{lines.street}</h2>
            {lines.locality ? <p className="text-muted-foreground text-sm">{lines.locality}</p> : null}
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">Status</span>
              <span className="font-semibold">Ended</span>
            </div>
            {period ? (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Period</span>
                <span className="text-right font-semibold">{period}</span>
              </div>
            ) : null}
          </section>
        ) : null}
        <p className="text-muted-foreground text-sm">Read only. Opening this record does not change the tenancy in use.</p>
      </div>
    </TenantShell>
  );
}
