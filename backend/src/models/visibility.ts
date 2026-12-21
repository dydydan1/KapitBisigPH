// The single approval rule for everything the API shows publicly.
// A request or offer is public only when its review_state is 'approved'.
// Every query on assistance_requests or assistance_offers builds its WHERE
// clause with publicWhere(), so no endpoint can leave the rule out. New rows
// default to 'pending_review' in the database, which keeps the rule fail-closed.

export const APPROVED_CONDITION = "review_state = 'approved'";

export function publicWhere(alias: string, extraConditions: readonly string[] = []): string {
  return ['WHERE', [`${alias}.${APPROVED_CONDITION}`, ...extraConditions].join(' AND ')].join(' ');
}
