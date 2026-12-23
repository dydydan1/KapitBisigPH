-- Manual rollback, local databases only.
ALTER TABLE assistance_matches
  DROP FOREIGN KEY fk_matches_starter,
  DROP FOREIGN KEY fk_matches_completer,
  DROP KEY fk_matches_starter,
  DROP KEY fk_matches_completer,
  DROP COLUMN started_by_membership_id,
  DROP COLUMN completed_by_membership_id;
DELETE FROM schema_migrations WHERE filename = '0014_add_match_actors.sql';
