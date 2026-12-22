-- MANUAL rollback of migration 0006. Local kapitbisigph_dev / kapitbisigph_test only, never production.
-- Never run automatically. Run in reverse order, 0010 down to 0006. Deletes all data in users.
DROP TABLE IF EXISTS users;
DELETE FROM schema_migrations WHERE filename = '0006_create_users.sql';
