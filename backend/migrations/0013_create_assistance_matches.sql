-- One row per submitted offer of help: the decision, the handover and both confirmations.
-- Rows are never deleted. The generated columns are NULL once a row stops being open or
-- active, so the unique keys limit only live rows: one open submission per helper and
-- request, and one accepted arrangement per request and per offer.
CREATE TABLE assistance_matches (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  community_id INT UNSIGNED NOT NULL,
  request_id INT UNSIGNED NOT NULL,
  offer_id INT UNSIGNED NOT NULL,
  helper_membership_id INT UNSIGNED NOT NULL,
  status ENUM('pending', 'declined', 'withdrawn', 'matched', 'in_progress', 'awaiting_confirmation',
              'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  decided_at DATETIME NULL,
  started_at DATETIME NULL,
  requester_confirmed_at DATETIME NULL,
  helper_confirmed_at DATETIME NULL,
  completed_at DATETIME NULL,
  cancelled_at DATETIME NULL,
  cancelled_by_membership_id INT UNSIGNED NULL,
  open_request_id INT UNSIGNED AS (IF(status IN ('pending', 'matched', 'in_progress', 'awaiting_confirmation'), request_id, NULL)) VIRTUAL,
  active_request_id INT UNSIGNED AS (IF(status IN ('matched', 'in_progress', 'awaiting_confirmation'), request_id, NULL)) VIRTUAL,
  active_offer_id INT UNSIGNED AS (IF(status IN ('matched', 'in_progress', 'awaiting_confirmation'), offer_id, NULL)) VIRTUAL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_matches_open_helper (open_request_id, helper_membership_id),
  UNIQUE KEY uq_matches_active_request (active_request_id),
  UNIQUE KEY uq_matches_active_offer (active_offer_id),
  KEY idx_matches_request (request_id),
  KEY idx_matches_offer (offer_id),
  KEY idx_matches_helper (helper_membership_id),
  CONSTRAINT fk_matches_community FOREIGN KEY (community_id) REFERENCES communities (id),
  CONSTRAINT fk_matches_request FOREIGN KEY (request_id) REFERENCES assistance_requests (id),
  CONSTRAINT fk_matches_offer FOREIGN KEY (offer_id) REFERENCES assistance_offers (id),
  CONSTRAINT fk_matches_helper FOREIGN KEY (helper_membership_id) REFERENCES community_members (id),
  CONSTRAINT fk_matches_canceller FOREIGN KEY (cancelled_by_membership_id) REFERENCES community_members (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
