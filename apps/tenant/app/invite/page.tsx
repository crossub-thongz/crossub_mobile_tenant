import Link from 'next/link';

import { ROUTES } from '@/constants/routes';

export default function InvitePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 bg-white px-7 py-10 text-[#263b48]">
      <h1 className="text-[26px] font-bold">I have an invitation</h1>
      <p className="text-[14px] leading-5 text-[#687983]">Open your tenancy invitation link to activate your account.</p>
      <p className="text-[14px] leading-5 text-[#687983]">
        If the invitation has expired or no longer works, ask your property manager to send a new one.
      </p>
      <Link href={ROUTES.LOGIN} className="font-bold text-[#00795e]">
        Back to sign in
      </Link>
    </main>
  );
}
