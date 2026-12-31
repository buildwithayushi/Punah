-- Migration 0007: Server-side admin mode state on sessions
--
-- sessions.admin_mode_until (Unix epoch ms, nullable):
--   * NULL or <= now means admin mode is OFF.
--   * POST /api/admin/mode/enter sets it to now + 30 minutes (sliding window on admin actions)
--     ONLY if the user is active, has role = 'admin', and the session is < 12 hours old.
--   * POST /api/admin/mode/exit clears it back to NULL.
--   * Never controlled by client flags; every /api/admin/* route verifies it server-side.

ALTER TABLE sessions ADD COLUMN admin_mode_until INTEGER;
