'use client';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function LedgerPage() {
  const { lease, ledger, showsLedger, arrears, loading } = useTenantData();
  if (loading) {
    return (
      <TenantShell title="Rent ledger" backHref={ROUTES.ACCOUNTING}>
        <p className="text-muted-foreground text-sm">Loading your tenancy…</p>
      </TenantShell>
    );
  }
  if (!showsLedger) {
    return (
      <TenantShell title="Rent ledger" backHref={ROUTES.ACCOUNTING}>
        <p className="rounded-2xl bg-secondary px-3 py-2 text-sm">No ledger on this account.</p>
      </TenantShell>
    );
  }

  const rows = ledger.filter((item) => !lease?.propertyId || !item.propertyId || item.propertyId === lease.propertyId);
  const paidUp = !arrears || arrears.stage === 'resolved' || arrears.outstandingAmount <= 0;

  function download() {
    const lines = [
      'Rent ledger',
      lease?.propertyAddress ?? '',
      `Rent paid to ${lease?.rentPaidTo ? formatDate(lease.rentPaidTo) : '—'}`,
      `Weekly rent ${formatCurrency(lease?.rentWeekly ?? 0)}`,
      ...rows.map((item) => {
        const when = item.occurredAt ? formatDate(item.occurredAt) : 'Undated';
        const amount = item.amount == null ? '—' : formatCurrency(item.amount);
        return `${when}  ${amount}  ${item.description || item.type}`;
      }),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rent-ledger.txt';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <TenantShell title="Rent ledger" backHref={ROUTES.ACCOUNTING}>
      <div className="space-y-3">
        <p className={paidUp ? 'text-sm font-bold text-primary' : 'text-sm font-bold text-[#c47b12]'}>
          {paidUp ? 'Paid up' : 'Amount due'}
        </p>
        {lease ? <p className="text-muted-foreground text-sm">{lease.propertyAddress}</p> : null}
        <div className="grid grid-cols-2 gap-2">
          <section className="rounded-[18px] bg-card p-3">
            <p className="text-muted-foreground text-xs">Rent paid to</p>
            <p className="text-sm font-bold">{lease?.rentPaidTo ? formatDate(lease.rentPaidTo) : '—'}</p>
          </section>
          <section className="rounded-[18px] bg-card p-3">
            <p className="text-muted-foreground text-xs">Weekly rent</p>
            <p className="text-sm font-bold">{formatCurrency(lease?.rentWeekly ?? 0)}</p>
          </section>
        </div>
        <section className="rounded-[18px] bg-card p-4">
          {rows.length === 0 ? (
            <div>
              <p className="text-sm font-bold">No payment history yet</p>
              <p className="text-muted-foreground mt-1 text-xs">Your rent receipts and transaction logs will appear here once recorded.</p>
            </div>
          ) : null}
          {rows.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-3 border-b border-border py-3 last:border-b-0">
              <div>
                <p className="text-sm font-semibold">{item.occurredAt ? formatDate(item.occurredAt) : 'Undated'}</p>
                <p className="text-muted-foreground text-xs">{item.description || item.type}</p>
              </div>
              <p className="text-sm font-semibold">{item.amount == null ? '—' : formatCurrency(item.amount)}</p>
            </div>
          ))}
        </section>
        <Button variant="outline" className="w-full" disabled={rows.length === 0} onClick={download}>
          Download
        </Button>
        {rows.length === 0 ? <p className="text-muted-foreground text-center text-xs">Available after your first payment</p> : null}
      </div>
    </TenantShell>
  );
}
