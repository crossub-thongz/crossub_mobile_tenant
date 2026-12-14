'use client';

import Link from 'next/link';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { belongsToLease } from '@/lib/tenant-selection';
import { formatDate } from '@/lib/utils';

const TYPE_LABEL = {
  ingoing: 'Ingoing inspection',
  outgoing: 'Outgoing inspection',
  routine: 'Routine inspection',
  open: 'Open inspection',
} as const;

export default function InspectionsPage() {
  const { inspections, lease, loading } = useTenantData();
  const visible = inspections.filter((item) => belongsToLease(item, lease));

  return (
    <TenantShell title="Inspections">
      {loading ? (
        <p className="text-muted-foreground text-sm">Loading your tenancy…</p>
      ) : visible.length === 0 ? (
        <p className="text-muted-foreground text-sm">No inspection is on this tenancy yet.</p>
      ) : (
        <section className="overflow-hidden rounded-[18px] bg-card">
          {visible.map((item) => (
            <Link key={item.id} href={item.href} className="block border-b border-border px-4 py-3 last:border-b-0">
              <p className="text-sm font-bold">{TYPE_LABEL[item.type]}</p>
              <p className="text-muted-foreground text-xs">
                {[item.propertyAddress, item.scheduledAt ? formatDate(item.scheduledAt) : item.status].filter(Boolean).join(' · ')}
              </p>
            </Link>
          ))}
        </section>
      )}
    </TenantShell>
  );
}
