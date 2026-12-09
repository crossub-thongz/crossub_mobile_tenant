import Link from 'next/link';

import { ROUTES } from '@/constants/routes';

export default function InvitePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 bg-background px-6 py-10 text-foreground">
      <h1 className="text-2xl font-bold">Invitation</h1>
      <Link href={ROUTES.LOGIN} className="font-bold text-primary">
        Back to sign in
      </Link>
    </main>
  );
}
