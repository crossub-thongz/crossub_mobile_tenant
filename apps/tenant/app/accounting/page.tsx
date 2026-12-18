'use client';

import { Bell } from 'lucide-react';
import Link from 'next/link';

import { ArrearsBanner } from '@/components/tenant/arrears-banner';
import { NonTrustPayments } from '@/components/tenant/non-trust-payments';
import { PropertySwitchBar } from '@/components/tenant/property-switch-bar';
import { TrustPayments } from '@/components/tenant/trust-payments';
import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES } from '@/constants/routes';

export default function AccountingPage() {
  const { paymentsMode, loading, refresh, notifications } = useTenantData();

  return (
    <TenantShell>
      <div className="space-y-3">
        {loading || paymentsMode !== 'unknown' ? null : (
          <>
            <div className="flex items-center gap-2">
              <h1 className="min-w-0 flex-1 text-[27px] font-bold tracking-tight text-[#073F5D]">Payments</h1>
              <Link href={ROUTES.NOTIFICATIONS} aria-label="Notifications" className="relative flex size-10 shrink-0 items-center justify-center rounded-[14px] border border-[#deebe7] bg-white text-[#073F5D]">
                <Bell className="size-5" />
                {notifications.some((item) => !item.read) ? <span className="absolute top-1.5 right-1.5 size-[7px] rounded-full bg-[#00ad81] ring-2 ring-white" /> : null}
              </Link>
            </div>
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
