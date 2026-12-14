'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { messageDetail, ROUTES } from '@/constants/routes';
import { MESSAGE_CATEGORY_TAG, threadCategory } from '@/lib/message-categories';
import { cn, formatRelative } from '@/lib/utils';

type InboxFilter = 'all' | 'unread';

export default function MessagesPage() {
  const { messages, loading } = useTenantData();
  const [topicFilter, setTopicFilter] = useState<InboxFilter>('all');

  const filtered = useMemo(() => {
    if (topicFilter === 'unread') return messages.filter((m) => m.unread > 0);
    return messages;
  }, [messages, topicFilter]);

  return (
    <TenantShell>
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Inbox</h1>
        <Link href={ROUTES.MESSAGES_NEW} className="text-sm font-bold text-primary">
          New
        </Link>
      </div>
      <p className="mb-2 text-lg font-bold">Conversations</p>
      <div className="mb-3 flex flex-wrap gap-2">
        {(
          [
            { value: 'all' as const, label: 'All' },
            { value: 'unread' as const, label: 'Unread' },
          ]
        ).map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setTopicFilter(filter.value)}
            className={cn(
              'rounded-full border px-3 py-2 text-xs font-semibold',
              topicFilter === filter.value
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-card text-[#78857b]',
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {loading ? (
          <p className="text-muted-foreground text-xs">Loading your tenancy…</p>
        ) : filtered.length === 0 ? (
          <p className="text-muted-foreground text-xs">
            {topicFilter === 'unread' ? 'No unread conversations.' : 'No conversations here.'}
          </p>
        ) : (
          filtered.map((m) => {
            const cat = threadCategory(m);
            return (
              <Link key={m.id} href={messageDetail(m.id)} className="block rounded-[18px] bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[15px] font-bold">{m.subject}</p>
                  <span className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-muted-foreground text-xs">{formatRelative(m.lastAt)}</span>
                    {m.unread > 0 ? <span className="bg-destructive size-2 rounded-full" /> : null}
                  </span>
                </div>
                <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">{m.lastMessage}</p>
                <span className="mt-2 inline-block rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-primary">
                  {MESSAGE_CATEGORY_TAG[cat]}
                </span>
              </Link>
            );
          })
        )}
      </div>
    </TenantShell>
  );
}
