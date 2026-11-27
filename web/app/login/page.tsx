/**
 * Magic-link sign-in. The app refuses anything not on ALLOWED_EMAILS before
 * even asking Supabase, and a stranger always sees the same "on its way"
 * page, so it does not reveal which addresses are allowed.
 *
 * For an allowed address, the auth account is created on the spot if it is
 * missing (adding an address to ALLOWED_EMAILS then works without a
 * redeploy), and a failed send is shown on the page instead of being
 * swallowed: the list is tiny and personal, and a silent failure is worse.
 */

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { isAllowedEmail } from '@/lib/access';
import {
  classifySendError,
  isAlreadyRegistered,
  sendFailureMessage,
  sendFailurePath,
  type SendFailure,
} from '@/lib/login-errors';
import { supabaseAuthClient } from '@/lib/supabase-auth';
import { adminClient } from '@/lib/supabase-store';

export const dynamic = 'force-dynamic';

/** Make sure an allowed address has a confirmed auth account. */
async function ensureAuthUser(email: string): Promise<void> {
  const { error } = await adminClient().auth.admin.createUser({ email, email_confirm: true });
  if (error && !isAlreadyRegistered(error)) throw error;
}

/** Ask Supabase to mail the link; returns why it failed, or null. */
async function sendLink(email: string): Promise<SendFailure | null> {
  try {
    await ensureAuthUser(email);

    const requestHeaders = await headers();
    const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
    const proto = requestHeaders.get('x-forwarded-proto') ?? 'https';

    const supabase = await supabaseAuthClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${proto}://${host}/auth/callback`,
      },
    });
    if (!error) return null;
    throw error;
  } catch (error) {
    const failure = classifySendError(error);
    const { name, status, code, message } = (error ?? {}) as Record<string, unknown>;
    console.error('[login] sending the magic link failed', { failure, name, status, code, message });
    return failure;
  }
}

async function sendLinkAction(formData: FormData): Promise<void> {
  'use server';

  const email = String(formData.get('email') ?? '').trim().toLowerCase();

  // The allow-list check comes first: nobody else can make the app create an
  // account or send mail.
  if (isAllowedEmail(email)) {
    const failure = await sendLink(email);
    if (failure) redirect(sendFailurePath(failure));
  }

  redirect('/login?sent=1');
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string; reason?: string }>;
}) {
  const { sent, error, reason } = await searchParams;

  return (
    <main>
      <h1>Pantry scanner</h1>
      <section className="panel">
        <h2>Sign in</h2>
        {sent ? (
          <p>If that address is allowed in, a sign-in link is on its way. Check your inbox.</p>
        ) : (
          <form action={sendLinkAction} className="manual">
            <input name="email" type="email" placeholder="you@example.com" required />
            <button type="submit" className="button">
              Email me a link
            </button>
          </form>
        )}
        {error === 'send' ? (
          <p className="muted">{sendFailureMessage(reason)}</p>
        ) : (
          error && (
            <p className="muted">
              That sign-in link has expired or was already used. Ask for a new one above.
            </p>
          )
        )}
      </section>
    </main>
  );
}
