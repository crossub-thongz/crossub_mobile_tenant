'use client';

import { useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { createTenantMessageThread, uploadMaintenancePhotoFile } from '@/lib/crossub-api/tenant-account-client';
import { computeRentAmountDue } from '@/lib/rent-payment';
import { paymentCycleUnitLabel, resolveLeaseRentCycle } from '@/lib/rent-calculations';
import { formatCurrency } from '@/lib/utils';

const METHODS = [
  { id: 'bank_transfer', label: 'Bank transfer' },
  { id: 'bpay', label: 'BPAY' },
  { id: 'cheque', label: 'Cheque' },
  { id: 'cash', label: 'Cash' },
  { id: 'card', label: 'Card' },
] as const;

type MethodId = (typeof METHODS)[number]['id'];

const PROOF_MAX_BYTES = 4 * 1024 * 1024;

export function PayRentCard({ children }: { children?: ReactNode }) {
  const { lease, arrears, outstandingBalance, refresh, showsLedger } = useTenantData();
  const [method, setMethod] = useState<MethodId | null>(null);
  const [proof, setProof] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const amountDue = computeRentAmountDue(lease, arrears, outstandingBalance);
  const reference = lease?.paymentReference?.trim() || '';
  const cycle = lease ? resolveLeaseRentCycle(lease) : 'weekly';
  const cycleUnit = paymentCycleUnitLabel(cycle);
  const cycleTitle = cycle === 'monthly' ? 'Monthly' : cycle === 'fortnightly' ? 'Fortnightly' : 'Weekly';

  const sendProof = async () => {
    if (busy) return;
    if (!method) {
      setError('Choose the type of payment.');
      return;
    }
    if (!proof) {
      setError('Upload a photo of the payment.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const url = await uploadMaintenancePhotoFile(proof);
      const label = METHODS.find((item) => item.id === method)?.label ?? method;
      const amountLine = amountDue != null ? `Amount shown: ${formatCurrency(amountDue)}.` : '';
      const referenceLine = reference ? `Reference: ${reference}.` : '';
      await createTenantMessageThread({
        subject: "I've paid",
        department: 'ACCOUNTING',
        propertyId: lease?.propertyId,
        body: [`Paid by ${label}.`, referenceLine, amountLine, `Proof: ${url}`].filter(Boolean).join(' '),
      });
      setSent(`Proof of the ${label.toLowerCase()} payment was sent.`);
      setProof(null);
      setMethod(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the payment proof');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {amountDue != null && lease ? (
        <section className="rounded-[18px] bg-card p-4">
          <p className="text-muted-foreground text-[11px] font-bold tracking-wide">{showsLedger ? 'PAY RENT' : 'RENT'}</p>
          <p className="mt-1 text-[28px] font-bold">{formatCurrency(amountDue)}</p>
          {showsLedger ? (
            <>
              <p className="text-muted-foreground mt-1 text-xs">
                {arrears && arrears.stage !== 'resolved'
                  ? 'Counted from the paid-to date and the rent on the lease. The ledger does not post this figure.'
                  : `Suggested payment — one ${cycleUnit} at the current rent`}
              </p>
              {reference ? <p className="text-muted-foreground mt-1 text-xs">Reference: {reference}</p> : null}
            </>
          ) : (
            <p className="text-muted-foreground mt-1 text-xs">{cycleTitle}</p>
          )}
        </section>
      ) : (
        <section className="rounded-[18px] bg-card p-4">
          <p className="font-bold">{showsLedger ? 'Pay rent' : 'Rent'}</p>
          <p className="text-muted-foreground mt-1 text-xs">No active lease.</p>
        </section>
      )}

      {children}

      {showsLedger && lease ? (
        <section className="space-y-3 rounded-[18px] bg-card p-4">
          <p className="text-muted-foreground text-[11px] font-bold tracking-wide">I&apos;VE PAID</p>
          <p className="font-bold">Tell accounting which payment you made</p>
          <p className="text-muted-foreground text-xs">Choose the type, then a photo of the receipt or transfer.</p>
          <div className="flex flex-wrap gap-2">
            {METHODS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMethod(item.id)}
                className={
                  method === item.id
                    ? 'rounded-full border border-primary bg-primary px-3 py-2 text-xs font-semibold text-white'
                    : 'rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold text-[#78857b]'
                }
              >
                {item.label}
              </button>
            ))}
          </div>
          <label className="flex h-11 cursor-pointer items-center justify-center rounded-3xl border border-primary text-sm font-bold text-primary">
            {proof ? proof.name : 'Upload proof of payment'}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                setError(null);
                if (!file) return;
                if (!file.type.startsWith('image/')) {
                  setError('Choose a photo of the payment. Video is not a receipt.');
                  return;
                }
                if (file.size > PROOF_MAX_BYTES) {
                  setError('That photo is over 4 MB. Choose a smaller one.');
                  return;
                }
                setProof(file);
              }}
            />
          </label>
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          {sent ? <p className="rounded-2xl bg-secondary px-3 py-2 text-sm text-primary">{sent}</p> : null}
          <Button className="w-full" disabled={busy} onClick={() => void sendProof()}>
            {busy ? 'Sending proof' : "I've paid"}
          </Button>
        </section>
      ) : null}

      {showsLedger ? (
        <>
          <h2 className="pt-1 text-lg font-bold">Payment instructions</h2>
          <section className="rounded-[18px] bg-card p-4">
            <p className="font-bold">Bank transfer</p>
            <p className="text-muted-foreground mt-1 text-xs">Use the account on your rent invoice. Quote this reference on the transfer.</p>
            <p className="text-muted-foreground mt-3 text-xs">Reference</p>
            <p className="font-bold">{reference}</p>
          </section>
        </>
      ) : null}
    </div>
  );
}
