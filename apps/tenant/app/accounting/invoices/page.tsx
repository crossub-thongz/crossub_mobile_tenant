'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { DocumentActions } from '@/components/tenant/document-actions';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { fetchTenantDocuments, type TenantDocument } from '@/lib/crossub-api/tenant-account-client';
import { formatDate } from '@/lib/utils';

export default function InvoicesPage() {
  const { lease, loading } = useTenantData();
  const [invoices, setInvoices] = useState<TenantDocument[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchTenantDocuments()
      .then((rows) => {
        if (!cancelled) {
          setInvoices(
            rows.filter((item) => {
              if (item.category !== 'maintenance_invoice') return false;
              if (!item.propertyAddress || !lease?.propertyAddress) return true;
              const left = item.propertyAddress.split(',')[0].trim().toLowerCase();
              const right = lease.propertyAddress.split(',')[0].trim().toLowerCase();
              return Boolean(left) && left === right;
            }),
          );
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setInvoices([]);
          setError(err instanceof Error ? err.message : 'Could not load invoices');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [lease?.propertyAddress]);

  const waiting = loading || invoices === null;

  return (
    <TenantShell title="Invoices" backHref={ROUTES.ACCOUNTING}>
      <div className="space-y-3">
        {waiting ? <p className="text-muted-foreground text-sm">Loading your tenancy…</p> : null}
        {lease ? <p className="text-muted-foreground text-sm">{lease.propertyAddress}</p> : null}
        {!waiting && invoices?.length === 0 ? (
          <section className="rounded-[18px] bg-card px-4 py-6 text-center">
            <h2 className="text-base font-bold">No invoices yet</h2>
            <p className="text-muted-foreground mt-1 text-sm">Invoices shared by your property manager will appear here.</p>
          </section>
        ) : null}
        {!waiting && invoices && invoices.length > 0 ? (
          <section className="rounded-[18px] bg-card p-4">
            <p className="text-muted-foreground text-[11px] font-bold tracking-wide">Invoice items ({invoices.length})</p>
            {invoices.map((doc) => (
              <div key={doc.id} className="border-b border-border py-3 last:border-b-0">
                <p className="text-sm font-semibold">{doc.name}</p>
                <p className="text-muted-foreground text-xs">{doc.uploadedAt ? formatDate(doc.uploadedAt) : 'Date not recorded'}</p>
                {doc.url ? (
                  <DocumentActions documentId={doc.id} fileName={doc.name} documentUrl={doc.url} className="mt-2" compact />
                ) : (
                  <button type="button" className="text-destructive mt-2 text-xs" onClick={() => setError('This document has no file.')}>
                    This document has no file.
                  </button>
                )}
              </div>
            ))}
          </section>
        ) : null}
        {error ? <p className="text-destructive text-sm">{error}</p> : null}
        <Button asChild className="w-full">
          <Link href={`${ROUTES.MESSAGES_NEW}?subject=${encodeURIComponent('Tenant invoice')}`}>Contact property manager</Link>
        </Button>
      </div>
    </TenantShell>
  );
}
