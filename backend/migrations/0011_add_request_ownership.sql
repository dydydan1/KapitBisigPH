-- Ownership, withdrawal and review bookkeeping. Existing rows keep NULLs: their owner is
-- unknown and is not invented. revision changes on every owner edit, so a coordinator
-- cannot approve text they have not seen.
ALTER TABLE assistance_requests
  ADD COLUMN owner_membership_id INT UNSIGNED NULL,
  ADD COLUMN withdrawn_at DATETIME NULL,
  ADD COLUMN reviewed_at DATETIME NULL,
  ADD COLUMN reviewed_by_membership_id INT UNSIGNED NULL,
  ADD COLUMN revision INT UNSIGNED NOT NULL DEFAULT 1,
  ADD KEY idx_requests_owner (owner_membership_id),
  ADD KEY idx_requests_review_queue (community_id, review_state, created_at, id),
  ADD CONSTRAINT fk_requests_owner FOREIGN KEY (owner_membership_id) REFERENCES community_members (id),
  ADD CONSTRAINT fk_requests_reviewer FOREIGN KEY (reviewed_by_membership_id) REFERENCES community_members (id);
