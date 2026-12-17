'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useLayoutEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { useAuth } from '@/components/providers/auth-provider';
import { PASSWORD_MAX } from '@/constants/auth';
import { ROUTES } from '@/constants/routes';
import { ApiError, api } from '@/lib/api';
import type { AuthUser } from '@/lib/auth-types';
import { clearForeignPortalSession, isTenantPortalUser } from '@/lib/tenant-auth';
import { tenantPostAuthPath } from '@/lib/tenant-post-auth';

/**
 * ⚠️ `password` deliberately carries NO `.min(PASSWORD_MIN)`. Signing in VERIFIES a password;
 * it does not SET one. The length policy belongs on the screens that set a password, and the
 * setup/reset page on crossub_web still enforces it. A minimum here cannot admit an account
 * the API would reject; it can only lock out an account whose password predates the policy,
 * and it does so in the BROWSER, so the request never reaches the API and nothing is logged
 * server-side.
 *
 * `LoginDto` dropped this same rule on 10 Aug 2026 after it locked out 23 of the 43 migrated
 * agent logins, and `login-dto-validation.spec.ts` pins it there. The agent app's copy was
 * fixed with it; this one was missed, and it fails in a nastier way than a 401 — the form
 * greys out with "Min 10 characters" under a password that is perfectly correct, which reads
 * as "my password is wrong" rather than "this app will not let me try".
 *
 * `.max(PASSWORD_MAX)` stays: it bounds what is handed to Argon2 and is a cost guard, not a
 * policy statement. Do not "restore" the minimum here for symmetry with the setter forms.
 */
const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password').max(PASSWORD_MAX),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { refresh, status, user } = useAuth();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const wrongPortal = searchParams.get('wrongPortal') === '1';

  useLayoutEffect(() => {
    if (status !== 'authed' || !user) return;
    window.location.replace(tenantPostAuthPath(user));
  }, [status, user]);

  useLayoutEffect(() => {
    if (!wrongPortal) return;
    toast.error(
      'This portal is for tenants only. Staff accounts should use the CROSSUB admin portal.',
    );
  }, [wrongPortal]);

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onLogin = async (values: LoginValues) => {
    try {
      const result = await api.post<{ user: AuthUser }>('/auth/login', values);
      if (!isTenantPortalUser(result.user)) {
        await clearForeignPortalSession();
        toast.error(
          'This portal is for tenants only. Use the CROSSUB admin portal for staff accounts.',
        );
        return;
      }
      await refresh();
      const me = await api.get<{ user: AuthUser }>('/auth/me');
      window.location.assign(tenantPostAuthPath(me.user));
      return;
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          loginForm.setError('password', {
            message:
              'That email and password did not match. If you have not set a password yet, use Forgot password to get a new invitation link.',
          });
          return;
        }
        toast.error(`Sign in failed (${err.status}). Is crossub_web API running?`);
        return;
      }
      toast.error('Unable to sign in. Check your connection and try again.');
    }
  };

  const isSubmitting = loginForm.formState.isSubmitting;

  return (
    <div className="flex min-h-dvh flex-col bg-background px-6 py-8 text-foreground">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-2">
        <Image src="/crossub-mark.png" alt="" width={128} height={128} priority className="mb-2 size-32 rounded-[32px]" />
        <h1 className="text-center text-[28px] font-extrabold tracking-tight">Your rental home, made simple.</h1>
        <p className="text-muted-foreground mb-2 text-center text-[13px] leading-5">
          Sign in with the account from your tenancy invitation.
        </p>
        <form onSubmit={loginForm.handleSubmit(onLogin)} className="flex w-full flex-col gap-2.5 rounded-3xl bg-card p-4">
          <input
            id="email"
            type="email"
            placeholder="Email address"
            autoComplete="email"
            className="h-12 w-full rounded-2xl border border-border bg-white px-3 text-sm outline-none focus:border-primary"
            {...loginForm.register('email')}
          />
          {loginForm.formState.errors.email ? (
            <p className="text-destructive text-[13px]">{loginForm.formState.errors.email.message}</p>
          ) : null}
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              autoComplete="current-password"
              className="h-12 w-full rounded-2xl border border-border bg-white px-3 pr-12 text-sm outline-none focus:border-primary"
              {...loginForm.register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="text-muted-foreground absolute top-0 right-1 flex h-12 w-10 items-center justify-center"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          </div>
          {loginForm.formState.errors.password ? (
            <p className="text-destructive text-[13px]">{loginForm.formState.errors.password.message}</p>
          ) : null}
          <Link href={ROUTES.FORGOT_PASSWORD} className="self-end text-[13px] font-bold text-primary">
            Forgot Password?
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-12 items-center justify-center rounded-3xl bg-primary text-base font-bold text-white disabled:opacity-70"
          >
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : 'Sign in →'}
          </button>
        </form>
        <div className="mt-4 flex flex-col items-center gap-2">
          <p className="text-muted-foreground text-[13px]">Existing Tenant?</p>
          <Link href={ROUTES.PROPERTIES} className="font-bold text-primary">
            Browse listings
          </Link>
          <Link href="/invite" className="font-bold text-primary">
            I have an invitation
          </Link>
        </div>
      </div>
      <div className="flex justify-center gap-5 pb-2">
        <a href="https://www.crossub.com/AU/privacy" className="text-muted-foreground text-xs">
          Privacy policy
        </a>
        <a href="https://www.crossub.com/AU/terms" className="text-muted-foreground text-xs">
          Terms of use
        </a>
      </div>
    </div>
  );
}
