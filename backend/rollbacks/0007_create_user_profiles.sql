-- MANUAL rollback of migration 0007. Local kapitbisigph_dev / kapitbisigph_test only, never production.
-- Never run automatically. Run in reverse order, 0010 down to 0006. Deletes all data in user_profiles.
DROP TABLE IF EXISTS user_profiles;
DELETE FROM schema_migrations WHERE filename = '0007_create_user_profiles.sql';
