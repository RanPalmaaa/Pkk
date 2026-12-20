-- ==========================================================================
-- 004 - KATEGORI MATA PELAJARAN
-- --------------------------------------------------------------------------
-- Mata pelajaran sekarang bisa dikelompokkan, mis. "Bahasa" dan "Kejurusan".
-- Di halaman Tugas kelompok tampil sebagai dropdown (list__item-drop).
--
-- - Tabel baru `mapel_kategori` menyimpan nama + slug + urutan.
-- - Kolom `mapel.kategori_id` boleh NULL (mapel tampil langsung di daftar).
-- - Hapus kategori: mapel di dalamnya TIDAK terhapus, hanya menjadi tanpa
--   kategori (ON DELETE SET NULL).
-- ==========================================================================

CREATE TABLE IF NOT EXISTS mapel_kategori (
    id      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    nama    VARCHAR(80)  NOT NULL,
    slug    VARCHAR(100) NOT NULL,
    urutan  INT          NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uq_kategori_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE mapel
    ADD COLUMN kategori_id BIGINT UNSIGNED NULL AFTER hari,
    ADD KEY idx_mapel_kategori (kategori_id),
    ADD CONSTRAINT fk_mapel_kategori FOREIGN KEY (kategori_id)
        REFERENCES mapel_kategori (id) ON DELETE SET NULL;

/* Kategori awal mengikuti dropdown statis yang selama ini ada di halaman Tugas. */
INSERT INTO mapel_kategori (nama, slug, urutan) VALUES
    ('Bahasa', 'bahasa', 1),
    ('Kejurusan', 'kejurusan', 2);

UPDATE mapel
   SET kategori_id = (SELECT id FROM mapel_kategori WHERE slug = 'bahasa' LIMIT 1)
 WHERE slug IN ('bahasa-indonesia', 'bahasa-inggris', 'bahasa-jepang', 'bahasa-mandarin');

UPDATE mapel
   SET kategori_id = (SELECT id FROM mapel_kategori WHERE slug = 'kejurusan' LIMIT 1)
 WHERE slug IN (
    'pkk',
    'pemrograman-perangkat-bergerak',
    'pemrograman-dekstop',
    'pemrograman-web',
    'keahlian-kecerdasan-ai'
 );
