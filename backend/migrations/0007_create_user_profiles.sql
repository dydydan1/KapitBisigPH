-- One profile per account.
CREATE TABLE user_profiles (
  user_id INT UNSIGNED NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
