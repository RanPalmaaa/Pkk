-- ==========================================================================
-- 002 - SESI LOGIN
-- --------------------------------------------------------------------------
-- session_id dibuat case-sensitive (utf8mb4_bin) agar ID sesi tidak pernah
-- dianggap sama hanya karena beda huruf besar/kecil.
-- ==========================================================================

ALTER TABLE sessions
    MODIFY session_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL;
