-- Community-scoped roles. Removal is soft (membership_status = 'revoked'). The rule that a
-- community keeps an active coordinator is enforced by the owner script's transaction.
CREATE TABLE community_members (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  community_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  role ENUM('member', 'coordinator') NOT NULL,
  membership_status ENUM('active', 'revoked') NOT NULL DEFAULT 'active',
  joined_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  status_changed_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_members_community_user (community_id, user_id),
  KEY idx_members_role (community_id, role, membership_status),
  KEY idx_members_user (user_id),
  CONSTRAINT fk_members_community FOREIGN KEY (community_id) REFERENCES communities (id),
  CONSTRAINT fk_members_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
