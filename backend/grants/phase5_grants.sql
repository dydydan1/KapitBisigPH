-- PREPARED. Run it yourself, as an administrator, on the local development database only,
-- after `npm run db:migrate`. It adds to the kb_auth account from phase4_grants.sql.
-- kb_api stays read-only and kb_owner is unchanged. No DELETE is granted.
-- INSERT leaves out review_state, so a new row can only be pending_review.

GRANT SELECT ON kapitbisigph_dev.categories TO 'kb_auth'@'localhost';

GRANT SELECT,
  INSERT (community_id, category_id, title, description, quantity, details, status,
          owner_membership_id, created_at, updated_at),
  UPDATE (category_id, title, description, quantity, details, review_state, updated_at,
          withdrawn_at, reviewed_at, reviewed_by_membership_id, revision)
  ON kapitbisigph_dev.assistance_requests TO 'kb_auth'@'localhost';

GRANT SELECT,
  INSERT (community_id, category_id, offer_type, title, description, availability,
          quantity_limit, details, owner_membership_id, created_at, updated_at),
  UPDATE (category_id, offer_type, title, description, availability, quantity_limit, details,
          review_state, updated_at, withdrawn_at, reviewed_at, reviewed_by_membership_id, revision)
  ON kapitbisigph_dev.assistance_offers TO 'kb_auth'@'localhost';
