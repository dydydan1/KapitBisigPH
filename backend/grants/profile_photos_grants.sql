-- PREPARED. Run it yourself, as an administrator, on the local development database only,
-- after `npm run db:migrate`. It adds to the kb_auth account. kb_api gets nothing, so
-- photos cannot reach the public endpoints. DELETE lets a person remove their own photo.

GRANT SELECT, INSERT, UPDATE, DELETE ON kapitbisigph_dev.profile_photos TO 'kb_auth'@'localhost';
