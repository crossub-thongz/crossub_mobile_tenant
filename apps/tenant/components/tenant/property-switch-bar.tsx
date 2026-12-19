'use client';

import { Home } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { useTenantData } from '@/components/providers/tenant-data-provider';
import { SwitchArrows } from '@/components/tenant/switch-arrows';
import { ROUTES } from '@/constants/routes';
import { addressLines } from '@/lib/address-lines';
import { isCurrentTenancy } from '@/lib/tenant-selection';

function joinPlace(address: string, place: string): string {
  const left = address.trim();
  const right = place.trim();
  if (!left) return right;
  if (!right || left.toLowerCase().includes(right.toLowerCase())) return left;
  return `${left}, ${right}`;
}

export function PropertySwitchBar({
  locked = false,
  street,
  locality,
  variant = 'card',
}: {
  locked?: boolean;
  street?: string;
  locality?: string;
  variant?: 'card' | 'line';
}) {
  const { tenancies, lease, selectTenancy } = useTenantData();
  const [open, setOpen] = useState(false);
  const current = tenancies.filter((item) => isCurrentTenancy(item.status));
  const shown = current.find((item) => item.id === lease?.id) ?? current[0] ?? null;
  const lines = street ? { street, locality: locality ?? '' } : shown ? addressLines(shown.propertyAddress, shown.propertySuburb) : null;

  useEffect(() => {
    if (locked || street || !shown || lease?.id === shown.id) return;
    selectTenancy(shown.id);
  }, [locked, street, shown, lease?.id, selectTenancy]);

  const fullLine = street ? joinPlace(street, locality ?? '') : shown ? joinPlace(shown.propertyAddress ?? '', shown.propertySuburb ?? '') : '';
  const sheet = open ? (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#092f4166]" onClick={() => setOpen(false)}>
      <div
        role="dialog"
        aria-label="Switch property"
        className="max-h-[88dvh] w-full max-w-lg overflow-auto rounded-t-3xl bg-[#f4fbf8] px-4 pt-3 pb-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#d6e3df]" />
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-xl font-bold">Switch property</h2>
          <button type="button" aria-label="Close" className="text-2xl leading-none" onClick={() => setOpen(false)}>
            ×
          </button>
        </div>
        <p className="mt-3.5 mb-1.5 text-[13px] font-bold text-[#61817c]">Tenant · {current.length}</p>
        <div>
          {current.map((item) => {
            const row = addressLines(item.propertyAddress, item.propertySuburb);
            const selected = item.id === shown?.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setOpen(false);
                  if (item.id !== shown?.id) selectTenancy(item.id);
                }}
                className={`mb-0.5 flex w-full items-center gap-3 rounded-[14px] border px-2.5 py-3 text-left ${selected ? 'border-[#91d8bf] bg-[#edf9f4] text-[#066f56]' : 'border-transparent'}`}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#edf7f3] text-[#116750]">
                  <Home className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{row.street}</span>
                  {row.locality ? <span className="text-muted-foreground block text-xs">{row.locality}</span> : null}
                </span>
                {selected ? <span aria-hidden>✓</span> : null}
              </button>
            );
          })}
        </div>
        <Link href={ROUTES.PROPERTY} className="mt-3 block text-center text-sm font-bold text-[#08795e]" onClick={() => setOpen(false)}>
          View all properties
        </Link>
        <Link
          href={`${ROUTES.MESSAGES_NEW}?subject=${encodeURIComponent('Property access')}`}
          className="mt-2 block text-center text-sm font-bold text-[#08795e]"
          onClick={() => setOpen(false)}
        >
          Can&apos;t find your property?
        </Link>
      </div>
    </div>
  ) : null;

  if (variant === 'line') {
    if (!fullLine) return null;
    const canSwitch = !locked && current.length > 1;
    const row = (
      <>
        <Home className="mt-0.5 size-[17px] shrink-0 text-[#158866]" strokeWidth={1.8} />
        <span className="min-w-0 flex-1 text-[13px] leading-snug">{fullLine}</span>
        {canSwitch ? <SwitchArrows className="mt-0.5 size-5 shrink-0 text-[#008566]" /> : null}
      </>
    );
    if (!canSwitch) return <div className="my-1 flex items-start gap-[7px] text-left">{row}</div>;
    return (
      <>
        <button type="button" onClick={() => setOpen(true)} aria-label={`Switch property, ${fullLine}`} className="my-1 flex w-full items-start gap-[7px] text-left">
          {row}
        </button>
        {sheet}
      </>
    );
  }

  if (!lines?.street) return null;

  const body = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#edf7f3] text-[#116750]">
        <Home className="size-[18px]" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold leading-snug break-words text-[#073f5d]">{lines.street}</span>
        {lines.locality ? <span className="block text-xs leading-snug break-words text-[#627774]">{lines.locality}</span> : null}
      </span>
      <span className="shrink-0 rounded-full bg-[#dcf5ec] px-2 py-1 text-[11px] font-semibold text-[#09654f]">Tenant</span>
      <SwitchArrows className="size-5 shrink-0 text-[#008566]" />
    </>
  );
  const className = 'flex w-full items-center gap-[11px] rounded-2xl border border-[#d6eae3] bg-white px-3 py-[11px] text-left';

  return (
    <>
      {locked ? (
        <div className={className}>{body}</div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Switch property, Tenant, ${lines.street}${lines.locality ? `, ${lines.locality}` : ''}`}
          className={className}
        >
          {body}
        </button>
      )}
      {sheet}
    </>
  );
}
