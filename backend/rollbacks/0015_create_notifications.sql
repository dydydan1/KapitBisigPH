-- Manual rollback, local databases only. Deletes all notification history.
DROP TABLE notifications;
DELETE FROM schema_migrations WHERE filename = '0015_create_notifications.sql';
