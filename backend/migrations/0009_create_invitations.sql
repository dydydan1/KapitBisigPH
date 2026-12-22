-- Email-bound, single-use invitations. Only an HMAC of the code is stored.
CREATE TABLE invitations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  community_id INT UNSIGNED NOT NULL,
  email VARCHAR(254) NOT NULL,
  code_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_by_membership_id INT UNSIGNED NOT NULL,
  used_at DATETIME NULL,
  used_by_user_id INT UNSIGNED NULL,
  revoked_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  updated_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  UNIQUE KEY uq_invitations_code (code_hash),
  KEY idx_invitations_community (community_id, expires_at),
  CONSTRAINT fk_invitations_community FOREIGN KEY (community_id) REFERENCES communities (id),
  CONSTRAINT fk_invitations_creator FOREIGN KEY (created_by_membership_id) REFERENCES community_members (id),
  CONSTRAINT fk_invitations_used_by FOREIGN KEY (used_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
