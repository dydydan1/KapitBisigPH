-- Manual rollback, local databases only. Deletes every profile photo.
DROP TABLE profile_photos;
DELETE FROM schema_migrations WHERE filename = '0016_create_profile_photos.sql';
