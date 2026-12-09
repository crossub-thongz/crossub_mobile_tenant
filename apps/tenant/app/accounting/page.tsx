'use client';

import { useState } from 'react';

import { AccountingHistorySection } from '@/components/tenant/accounting-history-section';
import { ArrearsBanner } from '@/components/tenant/arrears-banner';
import { PayRentCard } from '@/components/tenant/pay-rent-card';
import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { cn, formatDate } from '@/lib/utils';

type AccountingTab = 'overview' | 'history';

export default function AccountingPage() {
  const [tab, setTab] = useState<AccountingTab>('overview');
  const {
    rentReceipts,
    lease,
    paymentProofs,
    finalStatement,
    storedDocuments,
  } = useTenantData();

  return (
    <TenantShell>
      <h1 className="mb-4 text-2xl font-bold">Payments</h1>
      <div className="space-y-6">
        <div className="bg-muted/40 grid grid-cols-2 gap-1 rounded-xl p-1">
          {(
            [
              { id: 'overview' as const, label: 'Overview' },
              { id: 'history' as const, label: 'History' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                tab === item.id
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'overview' ? (
          <>
            <ArrearsBanner />
            {lease?.rentPaidTo ? (
              <section className="rounded-[18px] bg-card p-4">
                <p className="text-muted-foreground text-xs">Rent paid to</p>
                <p className="text-base font-bold">{formatDate(lease.rentPaidTo)}</p>
              </section>
            ) : null}
            <PayRentCard />
          </>
        ) : (
          <AccountingHistorySection
            rentReceipts={rentReceipts}
            paymentProofs={paymentProofs}
            finalStatement={finalStatement}
            storedDocuments={storedDocuments}
          />
        )}
      </div>
    </TenantShell>
  );
}
