-- Who started a handover and whose confirmation completed it, so nobody is notified about
-- their own step. Older rows keep NULLs.
ALTER TABLE assistance_matches
  ADD COLUMN started_by_membership_id INT UNSIGNED NULL,
  ADD COLUMN completed_by_membership_id INT UNSIGNED NULL,
  ADD CONSTRAINT fk_matches_starter FOREIGN KEY (started_by_membership_id) REFERENCES community_members (id),
  ADD CONSTRAINT fk_matches_completer FOREIGN KEY (completed_by_membership_id) REFERENCES community_members (id);
