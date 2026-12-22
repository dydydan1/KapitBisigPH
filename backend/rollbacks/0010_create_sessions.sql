-- MANUAL rollback of migration 0010. Local kapitbisigph_dev / kapitbisigph_test only, never production.
-- Never run automatically. Run in reverse order, 0010 down to 0006. Deletes all data in sessions.
DROP TABLE IF EXISTS sessions;
DELETE FROM schema_migrations WHERE filename = '0010_create_sessions.sql';
