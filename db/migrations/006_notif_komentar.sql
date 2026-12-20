-- ==========================================================================
-- 006 - KOMENTAR NOTIFIKASI
-- --------------------------------------------------------------------------
-- Setiap anggota kelas dapat berkomentar pada notifikasi kelasnya. Komentar
-- menyimpan penulis (user_id) agar username dan foto profil bisa ditampilkan
-- di panel detail notifikasi.
--
-- Komentar ikut terhapus saat notifikasi atau akun penulisnya dihapus.
-- ==========================================================================

CREATE TABLE IF NOT EXISTS notifikasi_komentar (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    notifikasi_id BIGINT UNSIGNED NOT NULL,
    user_id       BIGINT UNSIGNED NOT NULL,
    isi           TEXT            NOT NULL,
    dibuat_pada   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_komentar_notif (notifikasi_id, dibuat_pada),
    KEY idx_komentar_user (user_id),
    CONSTRAINT fk_komentar_notif FOREIGN KEY (notifikasi_id)
        REFERENCES notifikasi (id) ON DELETE CASCADE,
    CONSTRAINT fk_komentar_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
