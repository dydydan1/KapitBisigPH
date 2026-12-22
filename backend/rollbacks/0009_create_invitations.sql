-- MANUAL rollback of migration 0009. Local kapitbisigph_dev / kapitbisigph_test only, never production.
-- Never run automatically. Run in reverse order, 0010 down to 0006. Deletes all data in invitations.
DROP TABLE IF EXISTS invitations;
DELETE FROM schema_migrations WHERE filename = '0009_create_invitations.sql';
