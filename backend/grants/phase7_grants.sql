-- PREPARED. Run it yourself, as an administrator, on the local development database only,
-- after `npm run db:migrate`. It adds to the kb_auth account. No DELETE is granted.
-- INSERT leaves out read_at, so a new notification can only be unread.

GRANT SELECT,
  INSERT (recipient_user_id, community_id, type, entity_type, entity_id, title, message, event_key,
          created_at),
  UPDATE (read_at)
  ON kapitbisigph_dev.notifications TO 'kb_auth'@'localhost';

GRANT UPDATE (started_by_membership_id, completed_by_membership_id)
  ON kapitbisigph_dev.assistance_matches TO 'kb_auth'@'localhost';
