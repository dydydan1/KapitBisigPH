-- MANUAL rollback of migration 0011. Local kapitbisigph_dev / kapitbisigph_test only, never production.
-- Never run automatically. Run in reverse order, 0012 down to 0011, before any Phase 4 rollback.
-- Listings stay, but ownership, withdrawal and review records are lost. Withdrawn listings
-- that were approved become public again.
ALTER TABLE assistance_requests
  DROP FOREIGN KEY fk_requests_owner,
  DROP FOREIGN KEY fk_requests_reviewer,
  DROP KEY idx_requests_owner,
  DROP KEY idx_requests_review_queue,
  DROP KEY fk_requests_reviewer,
  DROP COLUMN owner_membership_id,
  DROP COLUMN withdrawn_at,
  DROP COLUMN reviewed_at,
  DROP COLUMN reviewed_by_membership_id,
  DROP COLUMN revision;
DELETE FROM schema_migrations WHERE filename = '0011_add_request_ownership.sql';
