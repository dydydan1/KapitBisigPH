-- Manual rollback, local databases only. Deletes all matching and handover history.
-- Requests that an arrangement moved on go back to 'published'.
UPDATE assistance_requests SET status = 'published'
 WHERE id IN (SELECT request_id FROM assistance_matches WHERE decided_at IS NOT NULL);
DROP TABLE assistance_matches;
DELETE FROM schema_migrations WHERE filename = '0013_create_assistance_matches.sql';
