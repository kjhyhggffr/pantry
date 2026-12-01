/**
 * Why a sign-in email could not be sent, in words the login page can show.
 *
 * sendLinkAction only reaches Supabase for addresses on ALLOWED_EMAILS, so
 * telling the visitor what went wrong does not reveal who is allowed in to a
 * stranger: they always get the plain "on its way" page.
 *
 * The error shape is Supabase's AuthError (`status`, `code`, `name`,
 * `message`), but anything thrown along the way is accepted too.
 */

export type SendFailure = 'rate-limit' | 'not-authorized' | 'unavailable' | 'other';

interface ErrorLike {
  name?: string;
  message?: string;
  status?: number;
  code?: string;
}

function asErrorLike(error: unknown): ErrorLike {
  return typeof error === 'object' && error !== null ? (error as ErrorLike) : { message: String(error) };
}

export function classifySendError(error: unknown): SendFailure {
  const { name = '', message = '', status, code = '' } = asErrorLike(error);

  // Supabase's per-address cooldown says "For security purposes, you can only request this after N seconds".
  if (
    status === 429 ||
    /rate_limit/.test(code) ||
    /rate limit|only request this after \d+ seconds?/i.test(message)
  ) {
    return 'rate-limit';
  }

  // Supabase's built-in mailer only delivers to members of the project's team.
  if (code === 'email_address_not_authorized' || /address not authori[sz]ed/i.test(message)) {
    return 'not-authorized';
  }

  // Network failures and 5xx, which is also what a paused project looks like.
  if (
    name === 'AuthRetryableFetchError' ||
    (typeof status === 'number' && (status === 0 || status >= 500)) ||
    /fetch failed|failed to fetch|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|network/i.test(message)
  ) {
    return 'unavailable';
  }

  return 'other';
}

/** True when admin.createUser failed only because the account is already there. */
export function isAlreadyRegistered(error: unknown): boolean {
  const { message = '', code = '' } = asErrorLike(error);
  return code === 'email_exists' || code === 'user_already_exists' || /already|exists|registered/i.test(message);
}

const MESSAGES: Record<SendFailure, string> = {
  'rate-limit':
    'Too many sign-in emails were requested. Wait a minute and try again; if it still fails, wait an hour.',
  'not-authorized':
    "The sign-in email was refused: Supabase's built-in mailer only sends to members of the " +
    'project team. Set up custom SMTP in Supabase (Authentication > Emails > SMTP Settings).',
  unavailable:
    'The sign-in service is unavailable right now. If the Supabase project is paused, ' +
    'resume it in the Supabase dashboard, then try again.',
  other: 'The sign-in email could not be sent. Try again in a few minutes.',
};

/** The /login query for a failed send. */
export function sendFailurePath(failure: SendFailure): string {
  return `/login?error=send&reason=${failure}`;
}

/** The message for a `reason` query param; unknown values get the generic one. */
export function sendFailureMessage(reason: string | undefined): string {
  return reason && Object.prototype.hasOwnProperty.call(MESSAGES, reason) ? MESSAGES[reason as SendFailure] : MESSAGES.other;
}
