-- ==========================================================================
-- 003 - HIERARKI KELAS
-- --------------------------------------------------------------------------
-- Menambah kolom `peran` sebagai sumber jabatan pengguna.
-- Nilai: ketua, wakil, bendahara, siswa.
--
-- Kolom `jabatan` lama dihapus karena sekarang label jabatan diturunkan dari
-- `peran` (lihat src/peran.js), sehingga tidak bisa diubah lewat form profil.
-- ==========================================================================

ALTER TABLE users
    ADD COLUMN peran VARCHAR(20) NOT NULL DEFAULT 'siswa' AFTER bio;

/* Pindahkan data jabatan lama (bila ada) ke peran yang sesuai. */
UPDATE users SET peran = CASE
    WHEN jabatan LIKE 'Ketua%' THEN 'ketua'
    WHEN jabatan LIKE 'Wakil%' THEN 'wakil'
    WHEN jabatan LIKE 'Bendahara%' THEN 'bendahara'
    ELSE 'siswa'
END;

ALTER TABLE users DROP COLUMN jabatan;
