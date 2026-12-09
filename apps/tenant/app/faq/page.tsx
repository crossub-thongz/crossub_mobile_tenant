'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { PageTitle, Panel, SliceIcon } from '@/components/tenant/slice';
import { TENANT_FAQ_SECTIONS } from '@/constants/tenant-faq';
import { ROUTES } from '@/constants/routes';

export default function FaqPage() {
  const [open, setOpen] = useState<string | null>(TENANT_FAQ_SECTIONS[0]?.items[0]?.question ?? null);

  return (
    <TenantShell backHref={ROUTES.HELP}>
      <div className="space-y-3">
        <PageTitle title="FAQ" subtitle="Answers about sign-in, your lease, repairs, and moving in." />
        {TENANT_FAQ_SECTIONS.map((section) => (
          <Panel key={section.id}>
            <div className="flex items-center gap-2.5">
              <SliceIcon name={section.icon} size={28} />
              <h2 className="text-base font-bold text-[#17324a]">{section.title}</h2>
            </div>
            {section.items.map((item) => {
              const expanded = open === item.question;
              return (
                <button
                  key={item.question}
                  type="button"
                  onClick={() => setOpen(expanded ? null : item.question)}
                  className="w-full border-t border-[#e6eeea] py-2.5 text-left"
                >
                  <span className="flex items-center gap-2">
                    <span className="flex-1 text-[15px] font-bold text-[#17324a]">{item.question}</span>
                    {expanded ? <ChevronUp className="size-[18px] text-[#8aa097]" /> : <ChevronDown className="size-[18px] text-[#8aa097]" />}
                  </span>
                  {expanded ? <span className="mt-1.5 block text-sm leading-5 text-[#607068]">{item.answer}</span> : null}
                </button>
              );
            })}
          </Panel>
        ))}
        <Link href={ROUTES.TUTORIAL} className="flex items-center gap-3 rounded-[22px] bg-card px-3.5 py-3.5">
          <SliceIcon name="openTutorial" size={28} />
          <span className="flex-1 text-base font-bold text-[#064063]">Open the app tutorial</span>
          <span className="text-[#c5d0ca]" aria-hidden>
            ›
          </span>
        </Link>
        <Link href={ROUTES.MESSAGES_NEW} className="flex items-center gap-3 rounded-[22px] bg-card px-3.5 py-3.5">
          <SliceIcon name="send" size={28} />
          <span className="flex-1 text-base font-bold text-[#064063]">Send a message</span>
          <span className="text-[#c5d0ca]" aria-hidden>
            ›
          </span>
        </Link>
      </div>
    </TenantShell>
  );
}
