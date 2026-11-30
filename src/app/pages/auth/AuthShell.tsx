import { ReactNode } from 'react';
import { AuthSplit } from './AuthSplit';

/** Kept for the other auth screens (forgot password, verify email): same split layout as login/signup. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <AuthSplit title={title} subtitle={subtitle}>
      {children}
    </AuthSplit>
  );
}

export { authInput, authButton } from './AuthSplit';
