'use client';

import { Bell, Building2, ChevronDown, ChevronUp, Copy, FileText, History } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { useTenantData } from '@/components/providers/tenant-data-provider';
import { PageBackButton } from '@/components/layout/tenant-shell';
import { PropertySwitchBar } from '@/components/tenant/property-switch-bar';
import { ROUTES } from '@/constants/routes';
import { createTenantMessageThread, uploadMaintenancePhotoFile } from '@/lib/crossub-api/tenant-account-client';
import { amountFromWeeklyRent, paymentCycleTitle, resolveLeaseRentCycle, trustRentSchedule } from '@/lib/rent-calculations';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

type Page = 'home' | 'proof' | 'history' | 'detail';

type ProofRecord = {
  id: string;
  kind: string;
  amount: string;
  day: string;
  method: string;
  reference: string;
  notes: string;
  fileName: string;
  submittedAt: string;
};

function aud(amount: number): string {
  return `$${amount.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function todayLabel(): string {
  return formatDate(new Date());
}

function amountError(value: string): string | null {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) return 'Enter an amount greater than zero, with at most two decimal places.';
  return Number(value) > 0 ? null : 'Enter an amount greater than zero, with at most two decimal places.';
}

function dateError(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return 'Enter the payment date as DD/MM/YYYY.';
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return 'Enter a real payment date.';
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (date.getTime() > today.getTime()) return 'Payment date cannot be in the future.';
  return null;
}

export function TrustPayments() {
  const { lease, ledgerConnected, refresh, notifications } = useTenantData();
  const [page, setPage] = useState<Page>('home');
  const [bankOpen, setBankOpen] = useState(true);
  const [breakdown, setBreakdown] = useState(false);
  const [records, setRecords] = useState<ProofRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [kind, setKind] = useState('Rent');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(todayLabel);
  const [method, setMethod] = useState('Bank transfer');
  const [proofReference, setProofReference] = useState(lease?.paymentReference ?? '');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | null>(null);

  const propertyId = lease?.propertyId ?? lease?.id ?? '';
  useEffect(() => {
    setRecords([]);
    setSelectedId(null);
    setPage('home');
    setProofReference(lease?.paymentReference ?? '');
  }, [propertyId, lease?.paymentReference]);

  const cycle = resolveLeaseRentCycle(lease ?? null);
  const frequency = paymentCycleTitle(cycle);
  const weekly = lease && lease.rentWeekly > 0 ? lease.rentWeekly : null;
  const schedule = ledgerConnected && lease?.rentPaidTo && weekly ? trustRentSchedule({ weekly, cycle, paidTo: lease.rentPaidTo }) : null;
  const cycleStated = Boolean(lease?.paymentCycle);
  const accountName = lease?.rentAccountName?.trim() || '';
  const bsb = lease?.rentAccountBsb?.trim() || '';
  const accountNumber = lease?.rentAccountNumber?.trim() || '';
  const reference = lease?.paymentReference?.trim() || '';
  const bankRows =
    accountName && bsb && accountNumber
      ? [
          { label: 'Account name', value: accountName },
          { label: 'BSB', value: bsb },
          { label: 'Account number', value: accountNumber },
          ...(reference ? [{ label: 'Reference', value: reference }] : []),
        ]
      : [];
  const selected = records.find((item) => item.id === selectedId) ?? null;
  const title = page === 'proof' ? 'Submit payment proof' : page === 'history' || page === 'detail' ? (page === 'detail' ? 'Submission details' : 'Payment submissions') : 'Payments';

  function showNotice(message: string) {
    setNotice(message);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2600);
  }

  async function copyValue(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      showNotice('Copied');
    } catch {
      window.prompt('Copy this value', value);
    }
  }

  const submit = async () => {
    if (busy) return;
    const paidError = amountError(amount);
    if (paidError) {
      setError(paidError);
      return;
    }
    const whenError = dateError(day);
    if (whenError) {
      setError(whenError);
      return;
    }
    if (!file || !/\.(png|jpe?g|pdf)$/i.test(file.name)) {
      setError('Choose a JPG, PNG or PDF.');
      return;
    }
    const paid = Number(amount);
    setBusy(true);
    setError(null);
    try {
      const url = await uploadMaintenancePhotoFile(file);
      const noteLine = notes.trim() ? `Notes: ${notes.trim()}.` : '';
      const referenceLine = proofReference.trim() ? `Reference: ${proofReference.trim()}.` : '';
      await createTenantMessageThread({
        subject: 'Payment proof',
        department: 'ACCOUNTING',
        propertyId: lease?.propertyId,
        body: [`Payment for ${kind}.`, `Amount paid: ${formatCurrency(paid)}.`, `Date: ${day.trim()}.`, `Method: ${method}.`, referenceLine, noteLine, `Proof: ${url}`]
          .filter(Boolean)
          .join(' '),
      });
      setRecords((current) => [
        {
          id: `${Date.now()}`,
          kind,
          amount: paid.toFixed(2),
          day: day.trim(),
          method,
          reference: proofReference.trim(),
          notes: notes.trim(),
          fileName: file.name,
          submittedAt: formatDateTime(new Date()),
        },
        ...current,
      ]);
      setFile(null);
      setAmount('');
      setNotes('');
      setPage('history');
      showNotice('Proof submitted');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the payment proof');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {page !== 'home' ? (
        <div className="flex items-center">
          <PageBackButton onClick={() => setPage(page === 'detail' ? 'history' : 'home')} />
          <Link href={ROUTES.NOTIFICATIONS} aria-label="Notifications" className="relative ml-auto flex size-10 shrink-0 items-center justify-center rounded-[14px] border border-[#deebe7] bg-white text-[#073F5D]">
            <Bell className="size-5" />
            {notifications.some((item) => !item.read) ? <span className="absolute top-1.5 right-1.5 size-[7px] rounded-full bg-[#00ad81] ring-2 ring-white" /> : null}
          </Link>
        </div>
      ) : null}
      <div className="flex items-center gap-2">
        <h1 className="min-w-0 flex-1 text-[27px] font-bold tracking-tight text-[#073F5D]">{title}</h1>
        {page === 'home' ? (
          <Link href={ROUTES.NOTIFICATIONS} aria-label="Notifications" className="relative flex size-10 shrink-0 items-center justify-center rounded-[14px] border border-[#deebe7] bg-white text-[#073F5D]">
            <Bell className="size-5" />
            {notifications.some((item) => !item.read) ? <span className="absolute top-1.5 right-1.5 size-[7px] rounded-full bg-[#00ad81] ring-2 ring-white" /> : null}
          </Link>
        ) : null}
      </div>
      <PropertySwitchBar />

      {page === 'detail' && selected ? (
        <section className="rounded-[18px] bg-card p-4">
          <p className="text-muted-foreground text-xs">Submitted</p>
          <p className="text-[32px] font-bold">{aud(Number(selected.amount))}</p>
          <Row label="Payment for" value={selected.kind} />
          <Row label="Payment date" value={selected.day} />
          <Row label="Method" value={selected.method} />
          <Row label="Submitted" value={selected.submittedAt} />
          <p className="text-muted-foreground mt-3 text-sm">
            Reference: {selected.reference || '—'} · Notes: {selected.notes || '—'}
          </p>
          <p className="mt-2 text-sm">{selected.fileName}</p>
        </section>
      ) : null}

      {page === 'history' ? (
        <section className="space-y-3 rounded-[18px] bg-card p-4">
          {records.length === 0 ? <p className="text-sm">No submissions yet</p> : null}
          {records.map((record) => (
            <button key={record.id} type="button" className="block w-full border-b border-border py-3 text-left last:border-b-0" onClick={() => { setSelectedId(record.id); setPage('detail'); }}>
              <span className="block text-sm font-semibold">
                {record.kind} · {aud(Number(record.amount))}
              </span>
              <span className="text-muted-foreground block text-xs">{record.day} · Submitted</span>
            </button>
          ))}
          <p className="text-muted-foreground text-xs">Submitted proofs do not confirm receipt of funds.</p>
          <button type="button" className="bg-primary w-full rounded-full py-3 text-sm font-semibold text-white" onClick={() => setPage('proof')}>
            Submit payment proof
          </button>
        </section>
      ) : null}

      {page === 'proof' ? (
        <form
          className="space-y-3 rounded-[18px] bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label className="block text-sm font-semibold">
            Payment for
            <select className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 font-normal" value={kind} onChange={(event) => setKind(event.target.value)}>
              <option>Rent</option>
              <option disabled>Invoice</option>
              <option>Other</option>
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Amount paid (AUD)
            <input className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 font-normal" inputMode="decimal" placeholder="0.00" value={amount} onChange={(event) => setAmount(event.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            Payment date
            <input className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 font-normal" placeholder="DD/MM/YYYY" value={day} onChange={(event) => setDay(event.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            Payment method
            <select className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 font-normal" value={method} onChange={(event) => setMethod(event.target.value)}>
              <option>Bank transfer</option>
              <option>BPAY</option>
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Payment reference
            <input className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 font-normal" value={proofReference} onChange={(event) => setProofReference(event.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            Proof of payment
            <input className="mt-1 w-full font-normal" type="file" accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </label>
          <label className="block text-sm font-semibold">
            Notes (optional)
            <textarea className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 font-normal" rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </label>
          <p className="text-muted-foreground text-xs">Submission does not confirm receipt of funds. The ledger changes only when the payment is recorded.</p>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <button type="submit" className="bg-primary w-full rounded-full py-3 text-sm font-semibold text-white disabled:opacity-60" disabled={busy}>
            {busy ? 'Sending proof' : 'Submit'}
          </button>
        </form>
      ) : null}

      {page === 'home' ? (
        <>
          <section className="rounded-[20px] bg-[linear-gradient(112deg,#fff_48%,#e0f7ee)] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-[#607673]">Current rent</p>
              {schedule?.badge ? (
                <span className={schedule.tone === 'late' ? 'rounded-full bg-[#ffe5e1] px-2.5 py-1 text-xs font-semibold text-[#ae352b]' : 'rounded-full bg-[#d6f5e7] px-2.5 py-1 text-xs font-semibold text-[#087351]'}>
                  {schedule.badge}
                </span>
              ) : null}
            </div>
            {weekly != null ? (
              <p className="mt-1 border-b border-[#dcebe6] pb-2.5 text-[34px] font-bold tracking-tight">
                {aud(weekly)} <span className="text-[17px] font-normal text-[#607673]">/ week</span>
              </p>
            ) : (
              <p className="mt-1 text-sm text-[#607673]">Rent is unavailable.</p>
            )}
            {schedule ? (
              <>
                <Row label="Rent paid to" value={formatDate(schedule.paidTo)} />
                <Row label={schedule.headline} value={aud(schedule.amount)} />
                <Row label={schedule.dueLabel} value={formatDate(schedule.due)} />
                <button type="button" className="mt-1 flex min-h-10 w-full items-center justify-between text-sm font-semibold text-[#077758]" onClick={() => setBreakdown((open) => !open)}>
                  Rent breakdown
                  {breakdown ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                </button>
                {breakdown ? (
                  <div className="pb-2">
                    {cycleStated ? <Row label="Payment frequency" value={frequency} /> : null}
                    <Row label="Rent period" value={`${formatDate(schedule.period.start)} – ${formatDate(schedule.period.end)}`} />
                    <Row label="Period rent" value={aud(schedule.period.amount)} />
                    <Row label="Remaining" value={aud(schedule.amount)} />
                    {schedule.extra.map((period) => (
                      <Row key={period.end.toISOString()} label={`Also due ${formatDate(period.end)}`} value={aud(period.amount)} />
                    ))}
                    <p className="text-xs text-[#607673]">Rent only. Invoices are listed separately.</p>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="mt-3 space-y-2">
                {cycleStated ? <Row label="Payment frequency" value={frequency} /> : null}
                {weekly != null && cycle !== 'weekly' ? <Row label={cycle === 'fortnightly' ? 'Rent per fortnight' : 'Rent per month'} value={aud(amountFromWeeklyRent(weekly, cycle))} /> : null}
                {ledgerConnected ? null : <p className="text-sm text-[#607673]">The ledger is unavailable. The rent above is the contract amount.</p>}
                {ledgerConnected ? null : (
                  <button type="button" className="text-sm font-semibold text-[#077758]" onClick={() => void refresh()}>
                    Retry
                  </button>
                )}
              </div>
            )}
          </section>

          <h2 className="px-1 text-[17px] font-semibold">Payment methods</h2>
          {bankRows.length === 0 ? (
            <p className="px-1 text-sm text-[#607673]">
              No payment method is on file for this tenancy.{' '}
              <Link href={`${ROUTES.MESSAGES_NEW}?subject=${encodeURIComponent('Rent payment')}`} className="font-semibold text-[#08795e]">
                Contact property manager
              </Link>
            </p>
          ) : (
            <section className="overflow-hidden rounded-[20px] border border-[#dfebe7] bg-white">
              <button type="button" className="flex min-h-[60px] w-full items-center gap-3 px-4 text-left font-semibold" onClick={() => setBankOpen((open) => !open)}>
                <Building2 className="size-5 text-[#116750]" />
                <span className="flex-1">Bank transfer</span>
                {bankOpen ? <ChevronUp className="size-4 text-[#77918b]" /> : <ChevronDown className="size-4 text-[#77918b]" />}
              </button>
              {bankOpen
                ? bankRows.map((row) => (
                    <button key={row.label} type="button" aria-label={`Copy ${row.label}`} className="flex min-h-11 w-full items-center justify-between gap-3 border-t border-[#e5efeb] px-4 py-3 text-left" onClick={() => void copyValue(row.value)}>
                      <span className="text-sm text-[#607673]">{row.label}</span>
                      <span className="text-sm font-semibold">
                        {row.value} <Copy className="ml-1 inline size-4 text-[#148965]" />
                      </span>
                    </button>
                  ))
                : null}
            </section>
          )}

          <button type="button" className="w-full rounded-full bg-[#159b76] py-3.5 text-sm font-semibold text-white" onClick={() => setPage('proof')}>
            Submit payment proof
          </button>
          <section className="overflow-hidden rounded-[20px] border border-[#dfebe7] bg-white">
            {ledgerConnected ? (
              <Link href="/accounting/ledger" className="flex min-h-[60px] items-center gap-3 px-4 text-sm font-semibold">
                <History className="size-5" /> Rent history & receipts
              </Link>
            ) : null}
            <Link href="/accounting/invoices" className={`flex min-h-[60px] items-center gap-3 px-4 text-sm font-semibold ${ledgerConnected ? 'border-t border-[#e5efeb]' : ''}`}>
              <FileText className="size-5" /> Invoices <span className="ml-auto text-[#77918b]">›</span>
            </Link>
            <button type="button" className="flex min-h-[60px] w-full items-center gap-3 border-t border-[#e5efeb] px-4 text-left text-sm font-semibold" onClick={() => setPage('history')}>
              <History className="size-5" /> Payment submissions <span className="ml-auto text-[#77918b]">›</span>
            </button>
          </section>
          <Link href={`${ROUTES.MESSAGES_NEW}?subject=${encodeURIComponent('Rent payment')}`} className="block py-2 text-center text-sm font-semibold text-[#08795e]">
            Contact property manager
          </Link>
        </>
      ) : null}
      {notice ? <p className="fixed bottom-24 left-1/2 z-[90] -translate-x-1/2 rounded-full bg-[#083e51] px-4 py-2 text-sm text-white">{notice}</p> : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3 text-sm">
      <span className="text-[#607673]">{label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}
