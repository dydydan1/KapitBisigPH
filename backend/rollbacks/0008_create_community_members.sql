-- MANUAL rollback of migration 0008. Local kapitbisigph_dev / kapitbisigph_test only, never production.
-- Never run automatically. Run in reverse order, 0010 down to 0006. Deletes all data in community_members.
DROP TABLE IF EXISTS community_members;
DELETE FROM schema_migrations WHERE filename = '0008_create_community_members.sql';
