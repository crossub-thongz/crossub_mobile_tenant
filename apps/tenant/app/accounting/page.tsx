'use client';

import { ArrearsBanner } from '@/components/tenant/arrears-banner';
import { NonTrustPayments } from '@/components/tenant/non-trust-payments';
import { PropertySwitchBar } from '@/components/tenant/property-switch-bar';
import { TrustPayments } from '@/components/tenant/trust-payments';
import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';

export default function AccountingPage() {
  const { paymentsMode, loading, refresh } = useTenantData();

  return (
    <TenantShell>
      <div className="space-y-3">
        {loading || paymentsMode !== 'unknown' ? null : (
          <>
            <h1 className="text-[28px] font-bold tracking-tight text-[#073f5d]">Payments</h1>
            <PropertySwitchBar />
          </>
        )}
        {loading ? <p className="text-muted-foreground text-sm">Loading your tenancy…</p> : null}
        {!loading && paymentsMode === 'unknown' ? (
          <section className="space-y-3 rounded-[18px] bg-card p-4">
            <p className="text-sm">Payment details stay hidden until this tenancy&apos;s accounting is confirmed.</p>
            <button type="button" className="text-sm font-semibold text-emerald-700" onClick={() => void refresh()}>
              Retry
            </button>
          </section>
        ) : null}
        {paymentsMode === 'trust' ? <ArrearsBanner /> : null}
        {loading || paymentsMode !== 'contract' ? null : <NonTrustPayments />}
        {loading || paymentsMode !== 'trust' ? null : <TrustPayments />}
      </div>
    </TenantShell>
  );
}
