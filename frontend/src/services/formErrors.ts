import { ApiError } from './apiClient';

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Email or password is incorrect.',
  invalid_invitation: 'This invitation is not valid for that email. Ask your coordinator for a new one.',
  rate_limited: 'Too many attempts. Please wait a while and try again.',
  invitation_closed: 'That invitation was already used or revoked.',
  bad_csrf_token: 'This page is out of date. Reload it and try again.',
  not_signed_in: 'Your sign-in has ended. Please sign in again.',
  forbidden: 'You no longer have permission to do that.',
  withdrawn: 'This was withdrawn and can no longer change.',
  own_submission: 'Another coordinator has to review your own submission.',
  already_reviewed: 'This was already reviewed.',
  changed: 'This was edited after you opened it. It has been reloaded, so read it again.',
  not_found: 'This could not be found.',
  active_arrangement: 'Cancel the active arrangement before changing this.',
  own_request: 'You cannot offer help on your own request.',
  unavailable: 'This is no longer available.',
  duplicate: 'You already have an open offer on this request.',
  already_matched: 'This request already has an accepted offer.',
  offer_busy: 'That offer is helping with another request right now.',
  invalid_state: 'That step is not possible now. The status has been reloaded.',
  already_confirmed: 'You already confirmed.'
};

export function describeFormError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'The service could not be reached. Check your connection and try again.';
  }
  // Validation messages name the field and the rule, so they are shown as sent.
  if (error.code === 'validation_error') return error.message;
  return MESSAGES[error.code] ?? 'Something went wrong. Please try again.';
}
