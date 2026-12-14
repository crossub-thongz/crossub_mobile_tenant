'use client';

import Link from 'next/link';

import { ArrearsBanner } from '@/components/tenant/arrears-banner';
import { PayRentCard } from '@/components/tenant/pay-rent-card';
import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES } from '@/constants/routes';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function AccountingPage() {
  const { lease, ledger, showsLedger, loading } = useTenantData();
  const lines = ledger.filter((item) => !lease?.propertyId || !item.propertyId || item.propertyId === lease.propertyId);

  return (
    <TenantShell>
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Payments</h1>
        {loading ? <p className="text-muted-foreground text-sm">Loading your tenancy…</p> : null}
        <ArrearsBanner />
        {loading ? null : <PayRentCard>
          {showsLedger ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <section className="rounded-[18px] bg-card p-3">
                  <p className="text-muted-foreground text-xs">Rent paid to</p>
                  <p className="text-sm font-bold">{lease?.rentPaidTo ? formatDate(lease.rentPaidTo) : '—'}</p>
                </section>
                <section className="rounded-[18px] bg-card p-3">
                  <p className="text-muted-foreground text-xs">Ledger lines</p>
                  <p className="text-sm font-bold">{lines.length}</p>
                </section>
              </div>
              <section className="mt-3 overflow-hidden rounded-[18px] bg-card">
                <Row href="/accounting/ledger" title="Rent ledger" />
                <Row href="/accounting/receipts" title="Rent receipts" />
                <Row href="/accounting/invoices" title="Tenant invoices" />
                <Row href={ROUTES.STATEMENT} title="Final statement" />
              </section>
            </>
          ) : (
            <section className="overflow-hidden rounded-[18px] bg-card">
              <Row
                href="/accounting/rent-details"
                title="Tenancy rent details"
                subtitle={lease ? `${formatCurrency(lease.rentWeekly)} per week` : undefined}
              />
              <Row href="/accounting/invoices" title="Published invoices" />
            </section>
          )}
        </PayRentCard>}
      </div>
    </TenantShell>
  );
}

function Row({ href, title, subtitle }: { href: string; title: string; subtitle?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        {subtitle ? <span className="text-muted-foreground block text-xs">{subtitle}</span> : null}
      </span>
      <span className="text-muted-foreground">›</span>
    </Link>
  );
}
