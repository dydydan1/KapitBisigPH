-- Offers of help. No status column: the public filter is offer_type. review_state works
-- exactly as it does for requests. Timestamps are UTC.
CREATE TABLE assistance_offers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  community_id INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  offer_type ENUM('goods', 'skills', 'services', 'volunteer-time') NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(1000) NOT NULL,
  availability VARCHAR(120) NOT NULL,
  quantity_limit VARCHAR(80) NULL,
  details VARCHAR(500) NULL,
  review_state ENUM('pending_review', 'approved', 'rejected') NOT NULL DEFAULT 'pending_review',
  created_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  updated_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  KEY idx_offers_public_list (review_state, created_at, id),
  KEY idx_offers_community (community_id),
  KEY idx_offers_category (category_id),
  CONSTRAINT fk_offers_community FOREIGN KEY (community_id) REFERENCES communities (id),
  CONSTRAINT fk_offers_category FOREIGN KEY (category_id) REFERENCES categories (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
