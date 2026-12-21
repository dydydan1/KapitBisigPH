-- Communities (barangays). No status column until its values are defined.
-- Verified on local MySQL 9.7.0 (InnoDB, utf8mb4_0900_ai_ci). Re-check the version and
-- collation on any other server before using this file there.
CREATE TABLE communities (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  province VARCHAR(100) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
