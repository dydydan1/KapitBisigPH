-- Requests for help. review_state defaults to pending_review, so a new row is hidden
-- from every public query until a coordinator approves it. status has no default.
-- Timestamps are UTC. updated_at has no automatic update: whichever later phase edits a
-- request must set it.
CREATE TABLE assistance_requests (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  community_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(1000) NOT NULL,
  quantity VARCHAR(80) NULL,
  details VARCHAR(500) NULL,
  status ENUM('published', 'matched', 'in-progress', 'completed') NOT NULL,
  review_state ENUM('pending_review', 'approved', 'rejected') NOT NULL DEFAULT 'pending_review',
  created_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  updated_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  KEY idx_requests_public_list (review_state, created_at, id),
  KEY idx_requests_community (community_id),
  KEY idx_requests_category (category_id),
  CONSTRAINT fk_requests_community FOREIGN KEY (community_id) REFERENCES communities (id),
  CONSTRAINT fk_requests_category FOREIGN KEY (category_id) REFERENCES categories (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
