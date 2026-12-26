-- One small JPEG per account, kept in the database so no upload folder has to be hosted
-- or backed up separately. The API limits the size.
CREATE TABLE profile_photos (
  user_id INT UNSIGNED NOT NULL,
  image MEDIUMBLOB NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_profile_photos_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
