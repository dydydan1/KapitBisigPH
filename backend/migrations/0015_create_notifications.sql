-- In-app notifications. event_key names the business event, so creating it again is refused.
-- entity_id has no foreign key because it points at different tables; the destination page
-- checks access and answers 404 when the record is gone.
CREATE TABLE notifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  recipient_user_id INT UNSIGNED NOT NULL,
  community_id INT UNSIGNED NOT NULL,
  type VARCHAR(40) NOT NULL,
  entity_type ENUM('match', 'request', 'offer') NOT NULL,
  entity_id INT UNSIGNED NOT NULL,
  title VARCHAR(80) NOT NULL,
  message VARCHAR(200) NOT NULL,
  event_key VARCHAR(80) NOT NULL,
  created_at DATETIME NOT NULL,
  read_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_notifications_event (recipient_user_id, event_key),
  KEY idx_notifications_list (recipient_user_id, created_at, id),
  KEY idx_notifications_unread (recipient_user_id, read_at),
  CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_user_id) REFERENCES users (id),
  CONSTRAINT fk_notifications_community FOREIGN KEY (community_id) REFERENCES communities (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
