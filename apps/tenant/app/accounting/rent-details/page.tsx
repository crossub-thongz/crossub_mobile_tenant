'use client';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES } from '@/constants/routes';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function RentDetailsPage() {
  const { lease, arrears, vacatingCase, loading } = useTenantData();
  const paidUp = !arrears || arrears.stage === 'resolved' || arrears.outstandingAmount <= 0;
  const bond = vacatingCase?.repairQuoteSettlementSummary?.bondHeld;
  const cycle = lease?.paymentCycle
    ? lease.paymentCycle[0].toUpperCase() + lease.paymentCycle.slice(1)
    : '—';

  if (loading) {
    return (
      <TenantShell title="Tenancy rent" backHref={ROUTES.ACCOUNTING}>
        <p className="text-muted-foreground text-sm">Loading your tenancy…</p>
      </TenantShell>
    );
  }

  return (
    <TenantShell title="Tenancy rent" backHref={ROUTES.ACCOUNTING}>
      <div className="space-y-3">
        <p className={paidUp ? 'text-sm font-bold text-primary' : 'text-sm font-bold text-[#c47b12]'}>
          {paidUp ? 'Paid up' : 'Amount due'}
        </p>
        {lease ? <p className="text-muted-foreground text-sm">{lease.propertyAddress}</p> : null}
        <section className="rounded-[18px] bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-muted-foreground text-xs">Contractual Rent</p>
            {paidUp ? <p className="text-xs font-bold text-primary">Paid up</p> : null}
          </div>
          <p className="mt-1 text-[28px] font-bold">
            {formatCurrency(lease?.rentWeekly ?? 0)}
            <span className="text-base font-semibold"> /{lease?.paymentCycle === 'weekly' || !lease?.paymentCycle ? 'week' : lease.paymentCycle}</span>
          </p>
          <Fact label="Rent paid to" value={lease?.rentPaidTo ? formatDate(lease.rentPaidTo) : '—'} />
          <Fact label="Payment cycle" value={cycle} />
          <Fact label="Bond held" value={bond != null && bond > 0 ? formatCurrency(bond) : '—'} />
        </section>
      </div>
    </TenantShell>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border py-3">
      <p className="text-sm font-semibold">{label}</p>
      <p className="text-sm">{value}</p>
    </div>
  );
}
