-- ==========================================================================
-- CLASSPACE - SKEMA DATABASE (MySQL / MariaDB)
-- --------------------------------------------------------------------------
-- Dijalankan otomatis oleh: npm run db:migrate
-- File migrasi dijalankan berurutan dan dicatat di tabel schema_migrations.
-- ==========================================================================

-- --------------------------------------------------------------------------
-- Pengguna
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    username        VARCHAR(50)  NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    nama_panggilan  VARCHAR(80)  NOT NULL DEFAULT '',
    nama_lengkap    VARCHAR(150) NOT NULL DEFAULT '',
    kelas           VARCHAR(50)  NOT NULL DEFAULT '',
    ulang_tahun     VARCHAR(40)  NOT NULL DEFAULT '',
    hobi            VARCHAR(120) NOT NULL DEFAULT '',
    sekolah         VARCHAR(180) NOT NULL DEFAULT '',
    jabatan         VARCHAR(80)  NOT NULL DEFAULT '',
    bio             TEXT         NULL,
    foto_path       VARCHAR(255) NOT NULL DEFAULT '',
    dibuat_pada     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    diperbarui_pada TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Media sosial profil
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_sosial_media (
    id       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id  BIGINT UNSIGNED NOT NULL,
    label    VARCHAR(40)  NOT NULL DEFAULT '',
    href     VARCHAR(300) NOT NULL DEFAULT '',
    tipe     VARCHAR(10)  NOT NULL DEFAULT 'link',
    urutan   INT          NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_sosial_user (user_id),
    CONSTRAINT fk_sosial_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Pengaturan per pengguna (disiapkan untuk menu Settings)
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pengaturan (
    user_id BIGINT UNSIGNED NOT NULL,
    tema    VARCHAR(30) NOT NULL DEFAULT 'default',
    bahasa  VARCHAR(10) NOT NULL DEFAULT 'id',
    PRIMARY KEY (user_id),
    CONSTRAINT fk_pengaturan_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Mata pelajaran
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mapel (
    id      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    slug    VARCHAR(120) NOT NULL,
    nama    VARCHAR(120) NOT NULL,
    guru    VARCHAR(120) NOT NULL DEFAULT '',
    jam     VARCHAR(30)  NOT NULL DEFAULT '',
    hari    VARCHAR(20)  NOT NULL DEFAULT '',
    urutan  INT          NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uq_mapel_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Jadwal pelajaran
-- Menyimpan nama langsung agar entri non-mapel (mis. kegiatan) tetap bisa
-- ditampilkan. Relasi ke mapel bisa ditambahkan nanti bila diperlukan.
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS jadwal (
    id       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    nama     VARCHAR(120) NOT NULL,
    hari     VARCHAR(20)  NOT NULL,
    mulai    TINYINT UNSIGNED NOT NULL,
    panjang  TINYINT UNSIGNED NOT NULL,
    urutan   INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_jadwal_hari (hari)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Tugas per mata pelajaran
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tugas (
    id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    mapel_id   BIGINT UNSIGNED NOT NULL,
    judul      VARCHAR(200) NOT NULL,
    deskripsi  TEXT NULL,
    deadline   DATE NULL,
    urutan     INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_tugas_mapel (mapel_id),
    CONSTRAINT fk_tugas_mapel FOREIGN KEY (mapel_id) REFERENCES mapel (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Status tugas per pengguna (belum / selesai)
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tugas_status (
    tugas_id     BIGINT UNSIGNED NOT NULL,
    user_id      BIGINT UNSIGNED NOT NULL,
    status       VARCHAR(20) NOT NULL DEFAULT 'belum',
    selesai_pada DATETIME NULL,
    PRIMARY KEY (tugas_id, user_id),
    KEY idx_status_user (user_id),
    CONSTRAINT fk_status_tugas FOREIGN KEY (tugas_id) REFERENCES tugas (id) ON DELETE CASCADE,
    CONSTRAINT fk_status_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Notifikasi
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifikasi (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    kategori    VARCHAR(40)  NOT NULL DEFAULT '',
    judul       VARCHAR(200) NOT NULL,
    isi         TEXT         NOT NULL,
    pengirim    VARCHAR(120) NOT NULL DEFAULT '',
    dibuat_pada DATETIME     NOT NULL,
    PRIMARY KEY (id),
    KEY idx_notif_waktu (dibuat_pada)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Status "sudah dibaca" per pengguna
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifikasi_dibaca (
    notifikasi_id BIGINT UNSIGNED NOT NULL,
    user_id       BIGINT UNSIGNED NOT NULL,
    dibaca_pada   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (notifikasi_id, user_id),
    KEY idx_dibaca_user (user_id),
    CONSTRAINT fk_dibaca_notif FOREIGN KEY (notifikasi_id) REFERENCES notifikasi (id) ON DELETE CASCADE,
    CONSTRAINT fk_dibaca_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------------------------
-- Sesi login (disiapkan untuk express-mysql-session; belum dipakai)
-- --------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sessions (
    session_id VARCHAR(128) NOT NULL,
    expires    INT UNSIGNED NOT NULL,
    data       MEDIUMTEXT,
    PRIMARY KEY (session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
