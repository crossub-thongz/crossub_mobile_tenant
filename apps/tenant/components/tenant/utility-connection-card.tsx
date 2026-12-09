'use client';

import { Zap } from 'lucide-react';
import { useEffect, useState } from 'react';

import { requestUtilityConnection } from '@/lib/crossub-api/tenant-leasing-client';

const STORAGE_KEY = 'crossub-utility-connection';

export function UtilityConnectionCard() {
  const [choice, setChoice] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setChoice(window.localStorage.getItem(STORAGE_KEY));
    setReady(true);
  }, []);

  if (!ready || choice === 'own') return null;

  async function connect() {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      const body = await requestUtilityConnection();
      const next = body.submittedAt ? `sent:${body.submittedAt}` : 'sent';
      window.localStorage.setItem(STORAGE_KEY, next);
      setChoice(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'SuperMover could not take this request. Try again shortly.');
    } finally {
      setPending(false);
    }
  }

  function arrangeOwn() {
    window.localStorage.setItem(STORAGE_KEY, 'own');
    setChoice('own');
  }

  const sent = choice?.startsWith('sent');

  return (
    <section className="mb-4">
      <p className="text-muted-foreground mb-2 text-sm">Optional services</p>
      <div className="rounded-xl border bg-card p-4">
        <div className="flex gap-3">
          <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-full">
            <Zap className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">Connect your utilities</p>
            <p className="text-muted-foreground mt-1 text-sm">
              Get help arranging electricity, gas and internet for your new home.
            </p>
            <p className="text-muted-foreground mt-1 text-xs">Powered by SuperMover · Optional</p>
          </div>
        </div>
        {sent ? (
          <p className="mt-4 text-sm">SuperMover has your request.</p>
        ) : (
          <div className="mt-4">
            <button
              type="button"
              disabled={pending}
              onClick={() => void connect()}
              className="h-12 w-full rounded-full bg-neutral-950 text-sm font-medium text-white disabled:opacity-70"
            >
              {pending ? 'Sending…' : 'Get connected'}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={arrangeOwn}
              className="mt-3 w-full text-center text-sm"
            >
              I&apos;ll arrange my own utilities
            </button>
            {error ? <p className="text-destructive mt-2 text-sm">{error}</p> : null}
          </div>
        )}
      </div>
    </section>
  );
}
