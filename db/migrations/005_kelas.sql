-- ==========================================================================
-- 005 - MULTI KELAS
-- --------------------------------------------------------------------------
-- ClasSpace sekarang mendukung banyak kelas (mirip server Discord / grup
-- WhatsApp). Setiap pengguna dapat membuat kelas sendiri dan mengundang
-- anggota lewat kode.
--
-- Perubahan:
-- - Tabel `kelas` (nama, kode undangan, pemilik) dan `kelas_anggota`
--   (peran per kelas: ketua, wakil, penanggung_jawab, bendahara, siswa).
-- - Kolom `kelas_id` pada mapel, kategori mapel, jadwal, dan notifikasi.
-- - Slug mapel/kategori unik per kelas, bukan global.
-- - Data lama dipindahkan ke kelas awal "XI RPL 2".
-- - Kolom `users.peran` dihapus karena peran sekarang per kelas.
-- ==========================================================================

CREATE TABLE IF NOT EXISTS kelas (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    nama        VARCHAR(120) NOT NULL,
    kode        VARCHAR(20)  NOT NULL,
    pemilik_id  BIGINT UNSIGNED NOT NULL,
    dibuat_pada TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_kelas_kode (kode),
    KEY idx_kelas_pemilik (pemilik_id),
    CONSTRAINT fk_kelas_pemilik FOREIGN KEY (pemilik_id)
        REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kelas_anggota (
    kelas_id       BIGINT UNSIGNED NOT NULL,
    user_id        BIGINT UNSIGNED NOT NULL,
    peran          VARCHAR(20) NOT NULL DEFAULT 'siswa',
    bergabung_pada TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (kelas_id, user_id),
    KEY idx_anggota_user (user_id),
    CONSTRAINT fk_anggota_kelas FOREIGN KEY (kelas_id)
        REFERENCES kelas (id) ON DELETE CASCADE,
    CONSTRAINT fk_anggota_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE mapel_kategori ADD COLUMN kelas_id BIGINT UNSIGNED NULL AFTER id;
ALTER TABLE mapel          ADD COLUMN kelas_id BIGINT UNSIGNED NULL AFTER id;
ALTER TABLE jadwal         ADD COLUMN kelas_id BIGINT UNSIGNED NULL AFTER id;
ALTER TABLE notifikasi     ADD COLUMN kelas_id BIGINT UNSIGNED NULL AFTER id;

/* Kelas awal hanya dibuat bila sudah ada pengguna. Pada database baru,
   kelas dibuat oleh `npm run db:seed` setelah pengguna pertama dibuat. */
SET @ada_kelas = (SELECT COUNT(*) FROM kelas);

INSERT INTO kelas (nama, kode, pemilik_id)
SELECT 'XI RPL 2', 'XIRPL2', u.id
  FROM users u
 WHERE @ada_kelas = 0
 ORDER BY FIELD(u.peran, 'ketua', 'wakil', 'penanggung_jawab', 'bendahara', 'siswa'),
          u.id
 LIMIT 1;

SET @kelas_awal = (SELECT id FROM kelas ORDER BY id LIMIT 1);

UPDATE mapel_kategori SET kelas_id = @kelas_awal WHERE kelas_id IS NULL;
UPDATE mapel          SET kelas_id = @kelas_awal WHERE kelas_id IS NULL;
UPDATE jadwal         SET kelas_id = @kelas_awal WHERE kelas_id IS NULL;
UPDATE notifikasi     SET kelas_id = @kelas_awal WHERE kelas_id IS NULL;

INSERT INTO kelas_anggota (kelas_id, user_id, peran)
SELECT @kelas_awal, u.id, u.peran
  FROM users u
 WHERE @kelas_awal IS NOT NULL
ON DUPLICATE KEY UPDATE peran = VALUES(peran);

/* Semua baris lama sudah punya kelas; kolom sekarang wajib diisi. */
ALTER TABLE mapel_kategori MODIFY kelas_id BIGINT UNSIGNED NOT NULL;
ALTER TABLE mapel          MODIFY kelas_id BIGINT UNSIGNED NOT NULL;
ALTER TABLE jadwal         MODIFY kelas_id BIGINT UNSIGNED NOT NULL;
ALTER TABLE notifikasi     MODIFY kelas_id BIGINT UNSIGNED NOT NULL;

ALTER TABLE mapel_kategori
    ADD CONSTRAINT fk_kategori_kelas FOREIGN KEY (kelas_id)
        REFERENCES kelas (id) ON DELETE CASCADE;
ALTER TABLE mapel
    ADD CONSTRAINT fk_mapel_kelas FOREIGN KEY (kelas_id)
        REFERENCES kelas (id) ON DELETE CASCADE;
ALTER TABLE jadwal
    ADD CONSTRAINT fk_jadwal_kelas FOREIGN KEY (kelas_id)
        REFERENCES kelas (id) ON DELETE CASCADE;
ALTER TABLE notifikasi
    ADD CONSTRAINT fk_notifikasi_kelas FOREIGN KEY (kelas_id)
        REFERENCES kelas (id) ON DELETE CASCADE;

/* Nama mapel/kategori cukup unik di dalam satu kelas. */
ALTER TABLE mapel
    DROP INDEX uq_mapel_slug,
    ADD UNIQUE KEY uq_mapel_kelas_slug (kelas_id, slug);
ALTER TABLE mapel_kategori
    DROP INDEX uq_kategori_slug,
    ADD UNIQUE KEY uq_kategori_kelas_slug (kelas_id, slug);

/* Peran sekarang disimpan di kelas_anggota, bukan di users. */
ALTER TABLE users DROP COLUMN peran;
