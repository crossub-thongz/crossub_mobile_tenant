'use client';

import { Loader2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { useAuth } from '@/components/providers/auth-provider';
import { PASSWORD_MAX } from '@/constants/auth';
import { ROUTES } from '@/constants/routes';
import { ApiError, api } from '@/lib/api';
import type { AuthUser } from '@/lib/auth-types';
import { clearForeignPortalSession, isTenantPortalUser } from '@/lib/tenant-auth';
import { tenantPostAuthPath } from '@/lib/tenant-post-auth';

import './login.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AUTH_FAILED = 'That email and password did not match. Try again.';
const NETWORK_FAILED = 'Unable to sign in. Check your connection and try again.';

export default function LoginPage() {
  const { refresh, status, user } = useAuth();
  const searchParams = useSearchParams();
  const wrongPortal = searchParams.get('wrongPortal') === '1';
  const sessionExpired = searchParams.get('session') === 'expired';
  const openResetOnLoad = searchParams.get('reset') === '1';

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const resetRef = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const submitLock = useRef(false);
  const resetLock = useRef(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(sessionExpired ? 'Your session ended. Sign in again.' : null);
  const [submitting, setSubmitting] = useState(false);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetSent, setSheetSent] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSending, setResetSending] = useState(false);

  useLayoutEffect(() => {
    if (status !== 'authed' || !user) return;
    window.location.replace(tenantPostAuthPath(user));
  }, [status, user]);

  useLayoutEffect(() => {
    if (!wrongPortal) return;
    toast.error('This portal is for tenants only. Staff accounts should use the CROSSUB admin portal.');
  }, [wrongPortal]);

  const openReset = () => {
    lastFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setResetEmail(email);
    setResetError(null);
    setSheetSent(false);
    setSheetOpen(true);
  };

  const closeSheet = () => {
    setSheetOpen(false);
    setSheetSent(false);
    setResetError(null);
    lastFocus.current?.focus();
  };

  useEffect(() => {
    if (openResetOnLoad) openReset();
    // Open the sheet once when Forgot password lands here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openResetOnLoad]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeSheet();
    };
    window.addEventListener('keydown', onKey);
    const focusTimer = window.setTimeout(() => {
      if (sheetSent) return;
      resetRef.current?.focus();
    }, 0);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(focusTimer);
    };
  }, [sheetOpen, sheetSent]);

  const togglePassword = () => {
    const input = passwordRef.current;
    const start = input?.selectionStart ?? password.length;
    const end = input?.selectionEnd ?? password.length;
    setShowPassword((current) => !current);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start, end);
    });
  };

  const validateLogin = () => {
    const nextEmail = email.trim();
    let first: 'email' | 'password' | null = null;
    if (!nextEmail) {
      setEmailError('Enter your email address.');
      first = 'email';
    } else if (!EMAIL_PATTERN.test(nextEmail)) {
      setEmailError('Enter a valid email address.');
      first = 'email';
    } else {
      setEmailError(null);
    }
    if (!password) {
      setPasswordError('Enter your password.');
      if (!first) first = 'password';
    } else if (password.length > PASSWORD_MAX) {
      setPasswordError('Enter your password.');
      if (!first) first = 'password';
    } else {
      setPasswordError(null);
    }
    if (first === 'email') emailRef.current?.focus();
    if (first === 'password') passwordRef.current?.focus();
    return !first;
  };

  const onLogin = async (event: FormEvent) => {
    event.preventDefault();
    if (submitLock.current) return;
    setFormError(null);
    if (!validateLogin()) return;
    submitLock.current = true;
    setSubmitting(true);
    try {
      const result = await api.post<{ user: AuthUser }>('/auth/login', {
        email: email.trim(),
        password,
      });
      if (!isTenantPortalUser(result.user)) {
        await clearForeignPortalSession();
        toast.error('This portal is for tenants only. Use the CROSSUB admin portal for staff accounts.');
        return;
      }
      await refresh();
      const me = await api.get<{ user: AuthUser }>('/auth/me');
      window.location.assign(tenantPostAuthPath(me.user));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setFormError(AUTH_FAILED);
        return;
      }
      setFormError(NETWORK_FAILED);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const sendReset = async (event?: FormEvent) => {
    event?.preventDefault();
    if (resetLock.current) return;
    const nextEmail = resetEmail.trim();
    if (!nextEmail || !EMAIL_PATTERN.test(nextEmail)) {
      setResetError('Enter a valid email address.');
      resetRef.current?.focus();
      return;
    }
    resetLock.current = true;
    setResetSending(true);
    setResetError(null);
    try {
      await api.post('/auth/forgot-password', { email: nextEmail });
      setSheetSent(true);
    } catch {
      setResetError('Unable to send the reset link. Check your connection and try again.');
    } finally {
      resetLock.current = false;
      setResetSending(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-arc" aria-hidden="true" />
      <div className="login-arc-inner" aria-hidden="true" />
      <div className="login-shell">
        <div className="login-hero">
          <div className="login-brand">
            <Image src="/login/mark.png" alt="" width={36} height={36} priority />
            <span className="login-wordmark">Crossub</span>
          </div>
          <h1 className="login-title">Welcome back</h1>
          <p className="login-sub">Sign in to your tenant account.</p>
        </div>

        <form onSubmit={(event) => void onLogin(event)} noValidate>
          <label className="login-label" htmlFor="email">
            Email address
          </label>
          <div className={`login-field${emailError ? ' is-error' : ''}`}>
            <input
              ref={emailRef}
              id="email"
              type="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (emailError) setEmailError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  passwordRef.current?.focus();
                }
              }}
            />
          </div>
          {emailError ? <p className="login-error">{emailError}</p> : null}

          <div className="login-password-row">
            <label className="login-label" htmlFor="password">
              Password
            </label>
            <button type="button" className="login-forgot" onClick={openReset}>
              Forgot password?
            </button>
          </div>
          <div className={`login-field${passwordError ? ' is-error' : ''}`}>
            <input
              ref={passwordRef}
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (passwordError) setPasswordError(null);
              }}
            />
            <button
              type="button"
              className="login-eye"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onMouseDown={(event) => event.preventDefault()}
              onClick={togglePassword}
            >
              <Image
                src={showPassword ? '/login/password-hide.png' : '/login/password-show.png'}
                alt=""
                width={19}
                height={19}
              />
            </button>
          </div>
          {passwordError ? <p className="login-error">{passwordError}</p> : null}
          {formError ? <p className="login-error">{formError}</p> : null}

          <button type="submit" className="login-primary" disabled={submitting}>
            {submitting ? <Loader2 className="size-4 animate-spin" /> : 'Sign in'}
          </button>
        </form>

        <div className="login-extra">
          <Link href="/invite">I have an invitation</Link>
          <Link href={ROUTES.PROPERTIES}>Browse listings</Link>
        </div>

        <footer className="login-footer">
          <a href="https://www.crossub.com/AU/privacy">Privacy Policy</a>
          <span className="login-dot" aria-hidden="true">
            ·
          </span>
          <a href="https://www.crossub.com/AU/terms">Terms of Use</a>
        </footer>
      </div>

      {sheetOpen ? (
        <div
          className="login-shade"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeSheet();
          }}
        >
          <div className="login-sheet" role="dialog" aria-modal="true" aria-labelledby="reset-title">
            <button type="button" className="login-close" aria-label="Close" onClick={closeSheet}>
              ×
            </button>
            {sheetSent ? (
              <>
                <h2 id="reset-title">Check your email</h2>
                <p>If that address has an account, the reset link is on its way.</p>
                <button type="button" className="login-primary" onClick={closeSheet}>
                  Done
                </button>
              </>
            ) : (
              <form onSubmit={(event) => void sendReset(event)}>
                <h2 id="reset-title">Reset password</h2>
                <p>Enter your account email to receive a reset link.</p>
                <div className={`login-field${resetError ? ' is-error' : ''}`}>
                  <input
                    ref={resetRef}
                    type="email"
                    aria-label="Email address"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={resetEmail}
                    onChange={(event) => {
                      setResetEmail(event.target.value);
                      if (resetError) setResetError(null);
                    }}
                  />
                </div>
                {resetError ? <p className="login-error">{resetError}</p> : null}
                <button type="submit" className="login-primary" disabled={resetSending}>
                  {resetSending ? <Loader2 className="size-4 animate-spin" /> : 'Send reset link'}
                </button>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
