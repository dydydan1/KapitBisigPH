-- PREPARED, NOT EXECUTED. Needs the owner's explicit approval before anyone runs it.
-- Local development database only. Run after the Phase 4 migrations, as an administrator.
-- Choose your own passwords in place of CHANGE_ME and keep them only in backend/.env.

CREATE USER 'kb_auth'@'localhost' IDENTIFIED BY 'CHANGE_ME';
GRANT SELECT ON kapitbisigph_dev.communities TO 'kb_auth'@'localhost';
GRANT SELECT, INSERT (id, email, password_hash, account_status, created_at, updated_at)
  ON kapitbisigph_dev.users TO 'kb_auth'@'localhost';
GRANT SELECT, INSERT ON kapitbisigph_dev.user_profiles TO 'kb_auth'@'localhost';
GRANT SELECT,
  INSERT (id, community_id, email, code_hash, expires_at, created_by_membership_id, created_at),
  UPDATE (used_at, used_by_user_id, revoked_at, updated_at)
  ON kapitbisigph_dev.invitations TO 'kb_auth'@'localhost';
GRANT SELECT, INSERT ON kapitbisigph_dev.community_members TO 'kb_auth'@'localhost';
GRANT SELECT, INSERT, UPDATE (last_seen_at, revoked_at), DELETE
  ON kapitbisigph_dev.sessions TO 'kb_auth'@'localhost';

-- Owner-run coordinator script only. The API never uses this account.
CREATE USER 'kb_owner'@'localhost' IDENTIFIED BY 'CHANGE_ME';
-- UPDATE (id) exists only so the script may lock the community row with FOR UPDATE.
GRANT SELECT, UPDATE (id) ON kapitbisigph_dev.communities TO 'kb_owner'@'localhost';
GRANT SELECT, INSERT ON kapitbisigph_dev.users TO 'kb_owner'@'localhost';
GRANT SELECT, INSERT ON kapitbisigph_dev.user_profiles TO 'kb_owner'@'localhost';
GRANT SELECT, INSERT, UPDATE (role, membership_status, status_changed_at)
  ON kapitbisigph_dev.community_members TO 'kb_owner'@'localhost';
