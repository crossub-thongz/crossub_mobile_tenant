'use client';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES } from '@/constants/routes';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function ReceiptsPage() {
  const { lease, ledger, showsLedger, loading } = useTenantData();
  if (loading) {
    return (
      <TenantShell title="Rent receipts" backHref={ROUTES.ACCOUNTING}>
        <p className="text-muted-foreground text-sm">Loading your tenancy…</p>
      </TenantShell>
    );
  }
  if (!showsLedger) {
    return (
      <TenantShell title="Rent receipts" backHref={ROUTES.ACCOUNTING}>
        <p className="rounded-2xl bg-secondary px-3 py-2 text-sm">No receipts on this account.</p>
      </TenantShell>
    );
  }

  const receipts = ledger.filter(
    (item) =>
      item.type === 'RENT' &&
      (!lease?.propertyId || !item.propertyId || item.propertyId === lease.propertyId),
  );

  return (
    <TenantShell title="Rent receipts" backHref={ROUTES.ACCOUNTING}>
      <div className="space-y-3">
        {lease ? <p className="text-muted-foreground text-sm">{lease.propertyAddress}</p> : null}
        {receipts.length === 0 ? (
          <p className="rounded-2xl bg-secondary px-3 py-2 text-sm">No rent lines are on this tenancy yet.</p>
        ) : null}
        {receipts.map((item) => (
          <section key={item.id} className="flex items-start justify-between gap-3 rounded-[18px] bg-card p-4">
            <div>
              <p className="text-sm font-semibold">{item.description || 'Rent'}</p>
              <p className="text-muted-foreground text-xs">{item.occurredAt ? formatDate(item.occurredAt) : 'Undated'} · Rent</p>
            </div>
            <p className="text-sm font-semibold">{item.amount == null ? '—' : formatCurrency(item.amount)}</p>
          </section>
        ))}
      </div>
    </TenantShell>
  );
}
