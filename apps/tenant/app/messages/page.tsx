'use client';

import { Bell, Search, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { PropertySwitchBar } from '@/components/tenant/property-switch-bar';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { messageDetail, ROUTES } from '@/constants/routes';
import type { MessageCategory } from '@/lib/types';
import { cn, formatRelative } from '@/lib/utils';

type InboxFilter = 'all' | 'unread';
type InboxTopic = 'Maintenance' | 'Inspection' | 'Leasing' | 'General';

const TOPICS: InboxTopic[] = ['Maintenance', 'Inspection', 'Leasing', 'General'];

function inboxTopic(category: MessageCategory | undefined): InboxTopic {
  if (category === 'maintenance') return 'Maintenance';
  if (category === 'inspection') return 'Inspection';
  if (category === 'leasing') return 'Leasing';
  return 'General';
}

export default function MessagesPage() {
  const { messages, loading, lease, notifications } = useTenantData();
  const [topicFilter, setTopicFilter] = useState<InboxFilter>('all');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<InboxTopic[] | null>(null);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const unreadNotices = notifications.some((item) => !item.read);
  const present = TOPICS.filter((topic) => messages.some((message) => inboxTopic(message.category) === topic));
  const chosen = (picked ?? present).filter((topic) => present.includes(topic));

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return messages.filter((message) => {
      if (!chosen.includes(inboxTopic(message.category))) return false;
      if (topicFilter === 'unread' && message.unread <= 0) return false;
      if (!needle) return true;
      return `${message.subject} ${message.lastMessage}`.toLowerCase().includes(needle);
    });
  }, [messages, query, chosen, topicFilter]);

  return (
    <TenantShell>
      <div className="mb-2 flex items-center gap-2">
        <h1 className="min-w-0 flex-1 text-[27px] leading-tight font-bold text-[#073F5D]">Inbox</h1>
        <Link href={ROUTES.NOTIFICATIONS} aria-label="Notifications" className="relative flex size-10 items-center justify-center rounded-[14px] border border-[#deebe7] bg-white text-[#073F5D]">
          <Bell className="size-6 text-[#073F5D]" />
          {unreadNotices ? <span className="absolute top-1.5 right-1.5 size-[7px] rounded-full bg-[#00ad81] ring-2 ring-white" /> : null}
        </Link>
      </div>
      {lease ? <PropertySwitchBar /> : <p className="text-muted-foreground mb-2 text-sm">No property linked</p>}
      <label className="my-2.5 flex items-center gap-2.5 rounded-[14px] border border-[#deebe6] bg-white px-3 text-[#56766f]">
        <Search className="size-4 shrink-0" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search conversations"
          className="h-11 w-full bg-transparent text-sm text-[#073F5D] outline-none"
        />
      </label>
      <div className="mt-3 mb-2 flex items-center justify-between px-0.5">
        <h2 className="text-[15px] font-bold text-[#073F5D]">Conversations</h2>
        <Link href={ROUTES.MESSAGES_NEW} className="text-[13px] font-semibold text-[#00785c]">
          New
        </Link>
      </div>
      <div className="mb-2 grid grid-cols-[repeat(2,minmax(0,1fr))_38px] items-center gap-[5px]">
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
              'h-[38px] rounded-full border text-xs font-semibold',
              topicFilter === filter.value
                ? 'border-[#007b60] bg-[#007b60] text-white'
                : 'border-[#dceae4] bg-white text-[#526d70]',
            )}
          >
            {filter.label}
          </button>
        ))}
        <button type="button" aria-label="Filter by topic" onClick={() => setTopicsOpen((open) => !open)} className="flex h-[38px] items-center justify-center rounded-full border border-[#dceae4] bg-white text-[#073F5D]">
          <SlidersHorizontal className="size-4" />
        </button>
      </div>
      {topicsOpen ? (
        <div className="mb-2 overflow-hidden rounded-2xl border border-[#dfebe7] bg-white">
          {present.map((item) => {
            const on = chosen.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setPicked((current) => {
                    const base = current ?? present;
                    return base.includes(item) ? base.filter((topic) => topic !== item) : [...base, item];
                  });
                }}
                className="block w-full border-t border-[#e6eeeb] px-4 py-3 text-left text-sm first:border-t-0"
              >
                {on ? '☑ ' : '☐ '}
                {item}
              </button>
            );
          })}
          {present.length === 0 ? <p className="text-muted-foreground px-4 py-3 text-sm">No categories on this tenancy.</p> : null}
        </div>
      ) : null}
      {loading ? (
        <p className="text-muted-foreground py-6 text-center text-sm">Loading your tenancy…</p>
      ) : filtered.length === 0 ? (
        <p className="text-muted-foreground py-6 text-center text-sm">
          {chosen.length === 0 ? 'Choose a category in the filter.' : topicFilter === 'unread' ? 'No unread conversations.' : 'No conversations here.'}
        </p>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((message) => {
            const topic = inboxTopic(message.category);
            return (
              <Link key={message.id} href={messageDetail(message.id)} className="block rounded-[22px] border border-[#dfebe7] bg-white p-4">
                <span className="flex items-start justify-between gap-3">
                  <span className="line-clamp-2 text-[15px] leading-5 font-bold text-[#073F5D]">{message.subject}</span>
                  <span className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-xs text-[#597570]">{formatRelative(message.lastAt)}</span>
                    {message.unread > 0 ? <span className="size-[7px] rounded-full bg-[#00ad81]" /> : null}
                  </span>
                </span>
                <span className="mt-1 line-clamp-2 block text-xs leading-[18px] text-[#607673]">{message.lastMessage}</span>
                <span className="mt-2 inline-flex h-[22px] items-center rounded-full bg-[#eef1ef] px-2 text-[10px] font-bold text-[#75847a]">{topic}</span>
              </Link>
            );
          })}
        </div>
      )}
    </TenantShell>
  );
}
