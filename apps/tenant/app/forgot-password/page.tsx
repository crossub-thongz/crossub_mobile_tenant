'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { ROUTES } from '@/constants/routes';

export default function ForgotPasswordPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace(`${ROUTES.LOGIN}?reset=1`);
  }, [router]);
  return null;
}
