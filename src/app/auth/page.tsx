'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { LoginForm } from './login/LoginForm';
import { ParentRegisterForm } from './register/ParentRegisterForm';
import { ForgotPasswordForm } from './forgot-password/ForgotPasswordForm';
import { ResetPasswordForm } from './reset-password/ResetPasswordForm';
import { VerifyEmailForm } from './verify-email/VerifyEmailForm';

export type AuthView =
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'reset-password'
  | 'verify-email';

// 'staff-login' is retained only as a backward-compatible alias of the unified sign-in view.
const AUTH_VIEWS = ['login', 'register', 'staff-login', 'forgot-password', 'reset-password', 'verify-email'];

function AuthPageContainer() {
  const searchParams = useSearchParams();
  const requestedView = searchParams.get('view');
  const tokenParam = searchParams.get('token');

  let activeView: AuthView = 'login';

  if (requestedView && AUTH_VIEWS.includes(requestedView)) {
    activeView = requestedView === 'staff-login' ? 'login' : (requestedView as AuthView);
  } else if (tokenParam) {
    if (searchParams.get('mode') === 'reset' || searchParams.has('reset')) {
      activeView = 'reset-password';
    } else {
      activeView = 'verify-email';
    }
  }

  return (
    <>
      {activeView === 'login' && <LoginForm />}
      {activeView === 'register' && <ParentRegisterForm />}
      {activeView === 'forgot-password' && (
        <ForgotPasswordForm initialEmail={searchParams ? searchParams.get('email') || undefined : undefined} />
      )}
      {activeView === 'reset-password' && <ResetPasswordForm />}
      {activeView === 'verify-email' && <VerifyEmailForm />}
    </>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--color-roles-background)',
            color: 'var(--color-roles-on-surface-variant)',
            fontFamily: 'var(--typography-body-medium-fontfamily)',
          }}
        >
          Loading SchoolPass authentication...
        </div>
      }
    >
      <AuthPageContainer />
    </Suspense>
  );
}
