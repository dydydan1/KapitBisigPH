-- PREPARED. Run it yourself, as an administrator, on the local development database only,
-- after `npm run db:migrate`. It adds to the kb_auth account. No DELETE is granted.
-- INSERT leaves out status, so a new row can only be 'pending'.

GRANT SELECT,
  INSERT (community_id, request_id, offer_id, helper_membership_id, created_at, updated_at),
  UPDATE (status, updated_at, decided_at, started_at, requester_confirmed_at, helper_confirmed_at,
          completed_at, cancelled_at, cancelled_by_membership_id)
  ON kapitbisigph_dev.assistance_matches TO 'kb_auth'@'localhost';

-- The public status of a request follows its arrangement.
GRANT UPDATE (status) ON kapitbisigph_dev.assistance_requests TO 'kb_auth'@'localhost';
