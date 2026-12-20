/* ==========================================================================
   AKSES DATABASE (MYSQL)
   --------------------------------------------------------------------------
   Semua query ke MySQL ada di sini. Routes hanya memanggil fungsi-fungsi
   di bawah, sehingga kalau nanti pindah database (mis. PostgreSQL) cukup
   ganti isi file ini.

   Konfigurasi koneksi diambil dari .env:
     DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
   ========================================================================== */

const mysql = require('mysql2/promise');
const crypto = require('node:crypto');
const { app: APP, jadwal: JADWAL, beranda: BERANDA } = require('./config');
const peranKelas = require('./peran');

const kolomProfil = {
    namaPanggilan: 'nama_panggilan',
    namaLengkap: 'nama_lengkap',
    kelas: 'kelas',
    ulangTahun: 'ulang_tahun',
    hobi: 'hobi',
    sekolah: 'sekolah',
    bio: 'bio',
    foto: 'foto_path'
};

const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'pkk_classpace',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    dateStrings: true
});

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/* --------------------------------------------------------------------------
   Helper
   -------------------------------------------------------------------------- */
function duaAngka(nilai) {
    return String(nilai).padStart(2, '0');
}

function keTanggal(nilai) {
    if (!nilai) return null;

    /* dateStrings mengembalikan "YYYY-MM-DD HH:mm:ss" (waktu lokal server). */
    const date = nilai instanceof Date
        ? nilai
        : new Date(String(nilai).replace(' ', 'T'));

    return Number.isNaN(date.getTime()) ? null : date;
}

/* Label waktu yang dipakai UI: "Hari ini, 08.30", "Kemarin, 16.10", dst. */
function formatWaktu(nilai) {
    const date = keTanggal(nilai);

    if (!date) return '';

    const sekarang = new Date();
    const kemarin = new Date(sekarang);
    kemarin.setDate(sekarang.getDate() - 1);

    const jam = duaAngka(date.getHours()) + '.' + duaAngka(date.getMinutes());

    if (date.toDateString() === sekarang.toDateString()) {
        return 'Hari ini, ' + jam;
    }

    if (date.toDateString() === kemarin.toDateString()) {
        return 'Kemarin, ' + jam;
    }

    return date.getDate() + ' ' + BULAN[date.getMonth()] + ' ' + date.getFullYear() + ', ' + jam;
}

function keUserId(userId) {
    return Number(userId) || 0;
}

function keKelasId(kelasId) {
    return Number(kelasId) || 0;
}

/* --------------------------------------------------------------------------
   Kelas (server) & keanggotaan
   -------------------------------------------------------------------------- */
const KODE_KELAS_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function buatKodeKelas() {
    const bytes = crypto.randomBytes(6);
    let kode = '';

    for (let i = 0; i < bytes.length; i += 1) {
        kode += KODE_KELAS_ALPHABET[bytes[i] % KODE_KELAS_ALPHABET.length];
    }

    return kode;
}

async function kodeKelasUnik(conn) {
    const penggerak = conn || pool;

    for (;;) {
        const kode = buatKodeKelas();
        const [rows] = await penggerak.query(
            'SELECT id FROM kelas WHERE kode = ? LIMIT 1',
            [kode]
        );

        if (!rows.length) return kode;
    }
}

function petakanKelas(row) {
    const peran = row.peran ? peranKelas.normalisasi(row.peran) : null;

    return {
        id: Number(row.id),
        nama: row.nama,
        kode: row.kode,
        pemilikId: Number(row.pemilik_id),
        peran: peran,
        jabatan: peran ? peranKelas.label(peran) : '',
        jumlahAnggota: Number(row.jumlah_anggota || 0)
    };
}

/* Semua kelas yang diikuti satu pengguna, beserta peran di masing-masing. */
async function listKelasUser(userId) {
    const [rows] = await pool.query(
        `SELECT k.id, k.nama, k.kode, k.pemilik_id, ka.peran,
                (SELECT COUNT(*) FROM kelas_anggota x WHERE x.kelas_id = k.id) AS jumlah_anggota
           FROM kelas_anggota ka
           JOIN kelas k ON k.id = ka.kelas_id
          WHERE ka.user_id = ?
          ORDER BY k.nama, k.id`,
        [keUserId(userId)]
    );

    return rows.map(petakanKelas);
}

/* Kelas yang diikuti pengguna, atau null bila bukan anggota. */
async function getKelasUntukUser(kelasId, userId) {
    const [rows] = await pool.query(
        `SELECT k.id, k.nama, k.kode, k.pemilik_id, ka.peran,
                (SELECT COUNT(*) FROM kelas_anggota x WHERE x.kelas_id = k.id) AS jumlah_anggota
           FROM kelas k
           JOIN kelas_anggota ka ON ka.kelas_id = k.id AND ka.user_id = ?
          WHERE k.id = ?
          LIMIT 1`,
        [keUserId(userId), keKelasId(kelasId)]
    );

    return rows.length ? petakanKelas(rows[0]) : null;
}

async function getKelasById(kelasId) {
    const [rows] = await pool.query(
        `SELECT k.id, k.nama, k.kode, k.pemilik_id,
                (SELECT COUNT(*) FROM kelas_anggota x WHERE x.kelas_id = k.id) AS jumlah_anggota
           FROM kelas k
          WHERE k.id = ?
          LIMIT 1`,
        [keKelasId(kelasId)]
    );

    return rows.length ? petakanKelas(rows[0]) : null;
}

async function getKelasByKode(kode) {
    const [rows] = await pool.query(
        `SELECT k.id, k.nama, k.kode, k.pemilik_id,
                (SELECT COUNT(*) FROM kelas_anggota x WHERE x.kelas_id = k.id) AS jumlah_anggota
           FROM kelas k
          WHERE k.kode = ?
          LIMIT 1`,
        [String(kode || '').trim().toUpperCase()]
    );

    return rows.length ? petakanKelas(rows[0]) : null;
}

/* Tentukan kelas aktif dari daftar keanggotaan. Kelas yang tidak diikuti
   diabaikan; bila kosong, pakai kelas pertama. */
async function konteksKelas(userId, kelasId) {
    const daftar = await listKelasUser(userId);
    const aktif = daftar.find(function (item) {
        return Number(item.id) === keKelasId(kelasId);
    }) || daftar[0] || null;

    return { daftar: daftar, aktif: aktif };
}

async function getAnggotaKelas(kelasId, userId) {
    const [rows] = await pool.query(
        `SELECT ka.user_id, ka.peran, u.username, u.nama_panggilan, u.nama_lengkap,
                u.foto_path
           FROM kelas_anggota ka
           JOIN users u ON u.id = ka.user_id
          WHERE ka.kelas_id = ? AND ka.user_id = ?
          LIMIT 1`,
        [keKelasId(kelasId), keUserId(userId)]
    );

    if (!rows.length) return null;

    const row = rows[0];
    const peran = peranKelas.normalisasi(row.peran);

    return {
        userId: Number(row.user_id),
        username: row.username,
        nama: row.nama_panggilan,
        namaLengkap: row.nama_lengkap,
        foto: row.foto_path,
        peran: peran,
        jabatan: peranKelas.label(peran)
    };
}

async function createKelas(data, userId) {
    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        const kode = await kodeKelasUnik(conn);
        const [hasil] = await conn.query(
            'INSERT INTO kelas (nama, kode, pemilik_id) VALUES (?, ?, ?)',
            [data.nama, kode, keUserId(userId)]
        );

        await conn.query(
            `INSERT INTO kelas_anggota (kelas_id, user_id, peran)
             VALUES (?, ?, 'ketua')`,
            [hasil.insertId, keUserId(userId)]
        );

        await conn.commit();

        return getKelasUntukUser(hasil.insertId, userId);
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
}

/* Gabung kelas lewat kode undangan. Bila sudah menjadi anggota, tidak
   menambah baris baru; peran lama dipertahankan. */
async function gabungKelas(kode, userId) {
    const kelas = await getKelasByKode(kode);

    if (!kelas) return null;

    const anggota = await getAnggotaKelas(kelas.id, userId);

    if (!anggota) {
        await pool.query(
            `INSERT INTO kelas_anggota (kelas_id, user_id, peran)
             VALUES (?, ?, 'siswa')`,
            [kelas.id, keUserId(userId)]
        );
    }

    return getKelasUntukUser(kelas.id, userId);
}

/* Keluar dari kelas. Pemilik tidak bisa keluar; kelas harus dihapus. */
async function keluarKelas(kelasId, userId) {
    const kelas = await getKelasById(kelasId);

    if (!kelas) return { status: 'tidak_ada' };

    if (Number(kelas.pemilikId) === keUserId(userId)) {
        return { status: 'pemilik', kelas: kelas };
    }

    const [hasil] = await pool.query(
        'DELETE FROM kelas_anggota WHERE kelas_id = ? AND user_id = ?',
        [keKelasId(kelasId), keUserId(userId)]
    );

    if (!hasil.affectedRows) return { status: 'bukan_anggota', kelas: kelas };

    return { status: 'keluar', kelas: kelas };
}

/* Hapus kelas beserta seluruh isinya (khusus pemilik). */
async function hapusKelas(kelasId, userId) {
    const [hasil] = await pool.query(
        'DELETE FROM kelas WHERE id = ? AND pemilik_id = ?',
        [keKelasId(kelasId), keUserId(userId)]
    );

    return hasil.affectedRows > 0;
}

/* --------------------------------------------------------------------------
   Kesehatan koneksi
   -------------------------------------------------------------------------- */
async function ping() {
    const conn = await pool.getConnection();

    try {
        await conn.query('SELECT 1');
    } finally {
        conn.release();
    }
}

async function tutup() {
    await pool.end();
}

/* --------------------------------------------------------------------------
   Kategori mata pelajaran
   -------------------------------------------------------------------------- */
function slugKategoriUnik(nama, kelasId, kecualiId) {
    return slugUnikTabel('mapel_kategori', slugDasar(nama, 'kategori'), kelasId, kecualiId);
}

async function listKategori(kelasId) {
    const [rows] = await pool.query(
        `SELECT k.id, k.nama, k.slug, k.urutan,
                (SELECT COUNT(*) FROM mapel m
                  WHERE m.kategori_id = k.id AND m.kelas_id = k.kelas_id) AS jumlah
           FROM mapel_kategori k
          WHERE k.kelas_id = ?
          ORDER BY k.urutan, k.id`,
        [keKelasId(kelasId)]
    );

    return rows;
}

async function getKategoriById(id, kelasId) {
    const [rows] = await pool.query(
        `SELECT id, nama, slug, urutan
           FROM mapel_kategori
          WHERE id = ? AND kelas_id = ?
          LIMIT 1`,
        [id, keKelasId(kelasId)]
    );

    return rows.length ? rows[0] : null;
}

async function createKategori(data, kelasId) {
    const kid = keKelasId(kelasId);
    const slug = await slugKategoriUnik(data.nama, kid);
    const [[urutan]] = await pool.query(
        'SELECT COALESCE(MAX(urutan), 0) + 1 AS berikut FROM mapel_kategori WHERE kelas_id = ?',
        [kid]
    );

    const [hasil] = await pool.query(
        'INSERT INTO mapel_kategori (kelas_id, nama, slug, urutan) VALUES (?, ?, ?, ?)',
        [kid, data.nama, slug, urutan.berikut]
    );

    return getKategoriById(hasil.insertId, kid);
}

async function updateKategori(id, data, kelasId) {
    const kid = keKelasId(kelasId);
    const [ada] = await pool.query(
        'SELECT id FROM mapel_kategori WHERE id = ? AND kelas_id = ? LIMIT 1',
        [id, kid]
    );

    if (!ada.length) return null;

    const kolom = [];
    const nilai = [];

    if (data.nama !== undefined) {
        kolom.push('slug = ?', 'nama = ?');
        nilai.push(await slugKategoriUnik(data.nama, kid, id), data.nama);
    }

    if (!kolom.length) return getKategoriById(id, kid);

    nilai.push(id, kid);
    await pool.query(
        'UPDATE mapel_kategori SET ' + kolom.join(', ') + ' WHERE id = ? AND kelas_id = ?',
        nilai
    );

    return getKategoriById(id, kid);
}

/* Mapel di dalam kategori tidak ikut terhapus (FK ON DELETE SET NULL). */
async function deleteKategori(id, kelasId) {
    const [hasil] = await pool.query(
        'DELETE FROM mapel_kategori WHERE id = ? AND kelas_id = ?',
        [id, keKelasId(kelasId)]
    );

    return hasil.affectedRows > 0;
}

/* --------------------------------------------------------------------------
   Mata pelajaran & tugas
   -------------------------------------------------------------------------- */
function petakanMapel(rows) {
    const hasil = [];
    const peta = new Map();

    rows.forEach(function (row) {
        if (!peta.has(row.id)) {
            const mapel = {
                id: row.id,
                slug: row.slug,
                nama: row.nama,
                guru: row.guru,
                jam: row.jam,
                hari: row.hari,
                kategoriId: row.kategori_id || null,
                kategori: row.kategori_nama || null,
                tugas: []
            };

            peta.set(row.id, mapel);
            hasil.push(mapel);
        }

        if (row.tugas_id) {
            peta.get(row.id).tugas.push({
                id: row.tugas_id,
                judul: row.judul,
                deskripsi: row.deskripsi,
                deadline: row.deadline,
                status: row.status
            });
        }
    });

    return hasil;
}

/* Slug ramah URL dari sebuah nama, mis. "Bahasa Indonesia" -> "bahasa-indonesia". */
function slugDasar(nama, cadangan) {
    const dasar = String(nama || '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 100);

    return dasar || cadangan || 'item';
}

/* Pastikan slug unik di dalam satu kelas; tambahkan -2, -3, ... bila dipakai. */
async function slugUnikTabel(tabel, dasar, kelasId, kecualiId) {
    let slug = dasar;
    let nomor = 1;

    for (;;) {
        const [rows] = await pool.query(
            'SELECT id FROM `' + tabel + '` WHERE slug = ? AND kelas_id = ? AND id <> ? LIMIT 1',
            [slug, keKelasId(kelasId), Number(kecualiId) || 0]
        );

        if (!rows.length) return slug;

        nomor += 1;
        slug = dasar + '-' + nomor;
    }
}

async function slugUnik(nama, kelasId, kecualiId) {
    return slugUnikTabel('mapel', slugDasar(nama, 'mapel'), kelasId, kecualiId);
}

async function listMapel(userId, kelasId) {
    const [rows] = await pool.query(
        `SELECT m.id, m.slug, m.nama, m.guru, m.jam, m.hari, m.kategori_id,
                k.nama AS kategori_nama,
                t.id AS tugas_id, t.judul, t.deskripsi, t.deadline,
                COALESCE(ts.status, 'belum') AS status
           FROM mapel m
           LEFT JOIN mapel_kategori k ON k.id = m.kategori_id
           LEFT JOIN tugas t ON t.mapel_id = m.id
           LEFT JOIN tugas_status ts ON ts.tugas_id = t.id AND ts.user_id = ?
          WHERE m.kelas_id = ?
          ORDER BY m.urutan, m.id, t.urutan, t.id`,
        [keUserId(userId), keKelasId(kelasId)]
    );

    return petakanMapel(rows);
}

async function getMapelBySlug(slug, userId, kelasId) {
    const [rows] = await pool.query(
        `SELECT m.id, m.slug, m.nama, m.guru, m.jam, m.hari, m.kategori_id,
                k.nama AS kategori_nama,
                t.id AS tugas_id, t.judul, t.deskripsi, t.deadline,
                COALESCE(ts.status, 'belum') AS status
           FROM mapel m
           LEFT JOIN mapel_kategori k ON k.id = m.kategori_id
           LEFT JOIN tugas t ON t.mapel_id = m.id
           LEFT JOIN tugas_status ts ON ts.tugas_id = t.id AND ts.user_id = ?
          WHERE m.slug = ? AND m.kelas_id = ?
          ORDER BY t.urutan, t.id`,
        [keUserId(userId), slug, keKelasId(kelasId)]
    );

    const hasil = petakanMapel(rows);
    return hasil.length ? hasil[0] : null;
}

async function getMapelById(id, kelasId) {
    const [rows] = await pool.query(
        `SELECT id, kelas_id, slug, nama, guru, jam, hari, kategori_id
           FROM mapel
          WHERE id = ? AND kelas_id = ?
          LIMIT 1`,
        [id, keKelasId(kelasId)]
    );

    return rows.length ? rows[0] : null;
}

async function createMapel(data, kelasId) {
    const kid = keKelasId(kelasId);
    const slug = await slugUnik(data.nama, kid);
    const [[urutan]] = await pool.query(
        'SELECT COALESCE(MAX(urutan), 0) + 1 AS berikut FROM mapel WHERE kelas_id = ?',
        [kid]
    );

    const [hasil] = await pool.query(
        `INSERT INTO mapel (kelas_id, slug, nama, guru, jam, hari, kategori_id, urutan)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            kid,
            slug,
            data.nama,
            data.guru || '',
            data.jam || '',
            data.hari || '',
            data.kategoriId || null,
            urutan.berikut
        ]
    );

    return getMapelById(hasil.insertId, kid);
}

async function updateMapel(id, data, kelasId) {
    const kid = keKelasId(kelasId);
    const [ada] = await pool.query(
        'SELECT id FROM mapel WHERE id = ? AND kelas_id = ? LIMIT 1',
        [id, kid]
    );

    if (!ada.length) return null;

    const kolom = [];
    const nilai = [];

    if (data.nama !== undefined) {
        kolom.push('slug = ?', 'nama = ?');
        nilai.push(await slugUnik(data.nama, kid, id), data.nama);
    }

    ['guru', 'jam', 'hari'].forEach(function (field) {
        if (data[field] === undefined) return;
        kolom.push('`' + field + '` = ?');
        nilai.push(data[field]);
    });

    if (data.kategoriId !== undefined) {
        kolom.push('kategori_id = ?');
        nilai.push(data.kategoriId || null);
    }

    if (!kolom.length) return getMapelById(id, kid);

    nilai.push(id, kid);
    await pool.query(
        'UPDATE mapel SET ' + kolom.join(', ') + ' WHERE id = ? AND kelas_id = ?',
        nilai
    );

    return getMapelById(id, kid);
}

async function deleteMapel(id, kelasId) {
    const [hasil] = await pool.query(
        'DELETE FROM mapel WHERE id = ? AND kelas_id = ?',
        [id, keKelasId(kelasId)]
    );

    return hasil.affectedRows > 0;
}

/* --------------------------------------------------------------------------
   Tugas
   -------------------------------------------------------------------------- */
async function getTugasById(id, kelasId) {
    const [rows] = await pool.query(
        `SELECT t.id, t.mapel_id, t.judul, t.deskripsi, t.deadline, t.urutan,
                m.kelas_id
           FROM tugas t
           JOIN mapel m ON m.id = t.mapel_id
          WHERE t.id = ? AND m.kelas_id = ?
          LIMIT 1`,
        [id, keKelasId(kelasId)]
    );

    if (!rows.length) return null;

    const row = rows[0];

    return {
        id: row.id,
        mapelId: row.mapel_id,
        judul: row.judul,
        deskripsi: row.deskripsi,
        deadline: row.deadline,
        urutan: row.urutan,
        kelasId: row.kelas_id
    };
}

/* Tambah tugas untuk sebuah mapel. Status awal disimpan sebagai status milik
   pembuat (tugas_status bersifat per pengguna); pengguna lain tetap mulai
   dari "belum". */
async function createTugas(data, userId, kelasId) {
    const kid = keKelasId(kelasId);
    const mapel = await getMapelById(data.mapelId, kid);

    if (!mapel) return null;

    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        const [[urutan]] = await conn.query(
            'SELECT COALESCE(MAX(urutan), 0) + 1 AS berikut FROM tugas WHERE mapel_id = ?',
            [data.mapelId]
        );

        const [hasil] = await conn.query(
            `INSERT INTO tugas (mapel_id, judul, deskripsi, deadline, urutan)
             VALUES (?, ?, ?, ?, ?)`,
            [
                data.mapelId,
                data.judul,
                data.deskripsi || null,
                data.deadline || null,
                urutan.berikut
            ]
        );

        await conn.query(
            `INSERT INTO tugas_status (tugas_id, user_id, status, selesai_pada)
             VALUES (?, ?, ?, IF(? = 'selesai', NOW(), NULL))
             ON DUPLICATE KEY UPDATE
                status = VALUES(status),
                selesai_pada = VALUES(selesai_pada)`,
            [hasil.insertId, keUserId(userId), data.status, data.status]
        );

        await conn.commit();

        const tugas = await getTugasById(hasil.insertId, kid);

        if (tugas) tugas.status = data.status;

        return tugas;
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
}

/* Ubah status tugas milik satu pengguna (dipakai tombol centang di UI). */
async function setStatusTugas(id, userId, status, kelasId) {
    const [rows] = await pool.query(
        `SELECT t.id
           FROM tugas t
           JOIN mapel m ON m.id = t.mapel_id
          WHERE t.id = ? AND m.kelas_id = ?
          LIMIT 1`,
        [id, keKelasId(kelasId)]
    );

    if (!rows.length) return null;

    await pool.query(
        `INSERT INTO tugas_status (tugas_id, user_id, status, selesai_pada)
         VALUES (?, ?, ?, IF(? = 'selesai', NOW(), NULL))
         ON DUPLICATE KEY UPDATE
            status = VALUES(status),
            selesai_pada = VALUES(selesai_pada)`,
        [id, keUserId(userId), status, status]
    );

    return { id: Number(id), status: status };
}

/* --------------------------------------------------------------------------
   Jadwal
   -------------------------------------------------------------------------- */
async function getJadwal(kelasId) {
    const [rows] = await pool.query(
        `SELECT id, nama, hari, mulai, panjang
           FROM jadwal
          WHERE kelas_id = ?
          ORDER BY urutan, id`,
        [keKelasId(kelasId)]
    );

    return {
        hari: JADWAL.hari,
        jumlahJam: JADWAL.jumlahJam,
        items: rows
    };
}

async function getJadwalItem(id, kelasId) {
    const [rows] = await pool.query(
        `SELECT id, nama, hari, mulai, panjang
           FROM jadwal
          WHERE id = ? AND kelas_id = ?
          LIMIT 1`,
        [id, keKelasId(kelasId)]
    );

    return rows.length ? rows[0] : null;
}

/* Cari jadwal lain pada hari yang sama yang beririsan dengan rentang jam.
   Rentang dihitung inklusif: jam 1-2 berarti jam 1 dan jam 2. */
async function cariJadwalBentrok(hari, mulai, panjang, kecualiId, kelasId) {
    const akhir = mulai + panjang - 1;
    const nilai = [hari, akhir, mulai, keKelasId(kelasId)];
    let sql = `SELECT id, nama, hari, mulai, panjang
               FROM jadwal
               WHERE hari = ? AND mulai <= ? AND (mulai + panjang - 1) >= ?
                 AND kelas_id = ?`;

    if (kecualiId) {
        sql += ' AND id <> ?';
        nilai.push(kecualiId);
    }

    sql += ' ORDER BY mulai, id';

    const [rows] = await pool.query(sql, nilai);
    return rows;
}

async function createJadwal(data, kelasId) {
    const kid = keKelasId(kelasId);
    const [[urutan]] = await pool.query(
        'SELECT COALESCE(MAX(urutan), 0) + 1 AS berikut FROM jadwal WHERE kelas_id = ?',
        [kid]
    );

    const [hasil] = await pool.query(
        `INSERT INTO jadwal (kelas_id, nama, hari, mulai, panjang, urutan)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [kid, data.nama, data.hari, data.mulai, data.panjang, urutan.berikut]
    );

    return getJadwalItem(hasil.insertId, kid);
}

async function updateJadwal(id, data, kelasId) {
    const kid = keKelasId(kelasId);
    const [ada] = await pool.query(
        'SELECT id FROM jadwal WHERE id = ? AND kelas_id = ? LIMIT 1',
        [id, kid]
    );

    if (!ada.length) return null;

    const kolom = [];
    const nilai = [];

    ['nama', 'hari', 'mulai', 'panjang'].forEach(function (field) {
        if (data[field] === undefined) return;
        kolom.push('`' + field + '` = ?');
        nilai.push(data[field]);
    });

    if (!kolom.length) return getJadwalItem(id, kid);

    nilai.push(id, kid);
    await pool.query(
        'UPDATE jadwal SET ' + kolom.join(', ') + ' WHERE id = ? AND kelas_id = ?',
        nilai
    );

    return getJadwalItem(id, kid);
}

async function deleteJadwal(id, kelasId) {
    const [hasil] = await pool.query(
        'DELETE FROM jadwal WHERE id = ? AND kelas_id = ?',
        [id, keKelasId(kelasId)]
    );

    return hasil.affectedRows > 0;
}

/* --------------------------------------------------------------------------
   Notifikasi
   -------------------------------------------------------------------------- */
function petakanNotifikasi(row) {
    return {
        id: row.id,
        kategori: row.kategori,
        judul: row.judul,
        waktu: formatWaktu(row.dibuat_pada),
        dibuatPada: row.dibuat_pada,
        pengirim: row.pengirim,
        isi: row.isi,
        dibaca: Boolean(row.dibaca)
    };
}

async function listNotifikasi(userId, kelasId) {
    const [rows] = await pool.query(
        `SELECT n.id, n.kategori, n.judul, n.isi, n.pengirim, n.dibuat_pada,
                IF(nd.user_id IS NULL, 0, 1) AS dibaca
           FROM notifikasi n
           LEFT JOIN notifikasi_dibaca nd
             ON nd.notifikasi_id = n.id AND nd.user_id = ?
          WHERE n.kelas_id = ?
          ORDER BY n.dibuat_pada DESC, n.id DESC`,
        [keUserId(userId), keKelasId(kelasId)]
    );

    return rows.map(petakanNotifikasi);
}

async function getNotifikasi(id, userId, kelasId) {
    const [rows] = await pool.query(
        `SELECT n.id, n.kategori, n.judul, n.isi, n.pengirim, n.dibuat_pada,
                IF(nd.user_id IS NULL, 0, 1) AS dibaca
           FROM notifikasi n
           LEFT JOIN notifikasi_dibaca nd
             ON nd.notifikasi_id = n.id AND nd.user_id = ?
          WHERE n.id = ? AND n.kelas_id = ?
          LIMIT 1`,
        [keUserId(userId), id, keKelasId(kelasId)]
    );

    return rows.length ? petakanNotifikasi(rows[0]) : null;
}

async function tandaiNotifikasiDibaca(id, userId, kelasId) {
    const [rows] = await pool.query(
        'SELECT id FROM notifikasi WHERE id = ? AND kelas_id = ? LIMIT 1',
        [id, keKelasId(kelasId)]
    );

    if (!rows.length) return null;

    await pool.query(
        `INSERT INTO notifikasi_dibaca (notifikasi_id, user_id)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE dibaca_pada = dibaca_pada`,
        [id, keUserId(userId)]
    );

    return { id: Number(id), dibaca: true };
}

async function createNotifikasi(data, kelasId) {
    const kid = keKelasId(kelasId);
    const [hasil] = await pool.query(
        `INSERT INTO notifikasi (kelas_id, kategori, judul, isi, pengirim, dibuat_pada)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [kid, data.kategori || '', data.judul, data.isi, data.pengirim || '']
    );

    return getNotifikasi(hasil.insertId, 0, kid);
}

async function updateNotifikasi(id, data, kelasId) {
    const kid = keKelasId(kelasId);
    const [ada] = await pool.query(
        'SELECT id FROM notifikasi WHERE id = ? AND kelas_id = ? LIMIT 1',
        [id, kid]
    );

    if (!ada.length) return null;

    const kolom = [];
    const nilai = [];

    ['kategori', 'judul', 'isi', 'pengirim'].forEach(function (field) {
        if (data[field] === undefined) return;
        kolom.push('`' + field + '` = ?');
        nilai.push(data[field]);
    });

    if (!kolom.length) return getNotifikasi(id, 0, kid);

    nilai.push(id, kid);
    await pool.query(
        'UPDATE notifikasi SET ' + kolom.join(', ') + ' WHERE id = ? AND kelas_id = ?',
        nilai
    );

    return getNotifikasi(id, 0, kid);
}

async function deleteNotifikasi(id, kelasId) {
    const [hasil] = await pool.query(
        'DELETE FROM notifikasi WHERE id = ? AND kelas_id = ?',
        [id, keKelasId(kelasId)]
    );

    return hasil.affectedRows > 0;
}

/* --------------------------------------------------------------------------
   Komentar notifikasi
   -------------------------------------------------------------------------- */
async function notifikasiDalamKelas(id, kelasId) {
    const [rows] = await pool.query(
        'SELECT id FROM notifikasi WHERE id = ? AND kelas_id = ? LIMIT 1',
        [id, keKelasId(kelasId)]
    );

    return rows.length > 0;
}

function petakanKomentar(row) {
    return {
        id: Number(row.id),
        isi: row.isi,
        waktu: formatWaktu(row.dibuat_pada),
        dibuatPada: row.dibuat_pada,
        user: {
            id: Number(row.user_id),
            username: row.username,
            nama: row.nama_panggilan,
            namaLengkap: row.nama_lengkap,
            foto: row.foto_path
        }
    };
}

const KOLOM_KOMENTAR = `k.id, k.user_id, k.isi, k.dibuat_pada,
        u.username, u.nama_panggilan, u.nama_lengkap, u.foto_path`;

async function listKomentar(notifikasiId, kelasId) {
    if (!await notifikasiDalamKelas(notifikasiId, kelasId)) return null;

    const [rows] = await pool.query(
        `SELECT ${KOLOM_KOMENTAR}
           FROM notifikasi_komentar k
           JOIN users u ON u.id = k.user_id
          WHERE k.notifikasi_id = ?
          ORDER BY k.dibuat_pada ASC, k.id ASC`,
        [notifikasiId]
    );

    return rows.map(petakanKomentar);
}

async function createKomentar(notifikasiId, userId, kelasId, isi) {
    if (!await notifikasiDalamKelas(notifikasiId, kelasId)) return null;

    const [hasil] = await pool.query(
        `INSERT INTO notifikasi_komentar (notifikasi_id, user_id, isi, dibuat_pada)
         VALUES (?, ?, ?, NOW())`,
        [notifikasiId, keUserId(userId), isi]
    );

    const [rows] = await pool.query(
        `SELECT ${KOLOM_KOMENTAR}
           FROM notifikasi_komentar k
           JOIN users u ON u.id = k.user_id
          WHERE k.id = ?
          LIMIT 1`,
        [hasil.insertId]
    );

    return rows.length ? petakanKomentar(rows[0]) : null;
}

/* Komentar milik notifikasi di kelas aktif, dipakai untuk cek hak hapus. */
async function getKomentar(komentarId, notifikasiId, kelasId) {
    const [rows] = await pool.query(
        `SELECT k.id, k.user_id
           FROM notifikasi_komentar k
           JOIN notifikasi n ON n.id = k.notifikasi_id
          WHERE k.id = ? AND k.notifikasi_id = ? AND n.kelas_id = ?
          LIMIT 1`,
        [komentarId, notifikasiId, keKelasId(kelasId)]
    );

    return rows.length ? rows[0] : null;
}

async function deleteKomentar(komentarId, notifikasiId, kelasId) {
    const [hasil] = await pool.query(
        `DELETE k
           FROM notifikasi_komentar k
           JOIN notifikasi n ON n.id = k.notifikasi_id
          WHERE k.id = ? AND k.notifikasi_id = ? AND n.kelas_id = ?`,
        [komentarId, notifikasiId, keKelasId(kelasId)]
    );

    return hasil.affectedRows > 0;
}

/* --------------------------------------------------------------------------
   Ringkasan beranda
   -------------------------------------------------------------------------- */
async function ringkasanBeranda(userId, kelasId) {
    const kid = keKelasId(kelasId);
    const [[row]] = await pool.query(
        `SELECT
            (SELECT COUNT(*) FROM mapel WHERE kelas_id = ?) AS jumlahMapel,
            (SELECT COUNT(*)
               FROM tugas t
               JOIN mapel m ON m.id = t.mapel_id
              WHERE m.kelas_id = ?) AS jumlahTugas,
            (SELECT COUNT(*)
               FROM notifikasi n
               LEFT JOIN notifikasi_dibaca nd
                 ON nd.notifikasi_id = n.id AND nd.user_id = ?
              WHERE n.kelas_id = ? AND nd.notifikasi_id IS NULL) AS notifikasiBelumDibaca`,
        [kid, kid, keUserId(userId), kid]
    );

    return {
        hero: BERANDA.hero,
        ringkasan: {
            jumlahMapel: Number(row.jumlahMapel),
            jumlahTugas: Number(row.jumlahTugas),
            notifikasiBelumDibaca: Number(row.notifikasiBelumDibaca)
        }
    };
}

/* --------------------------------------------------------------------------
   Profil
   -------------------------------------------------------------------------- */
function petakanProfil(row, anggota) {
    const peran = anggota ? peranKelas.normalisasi(anggota.peran) : 'siswa';

    return {
        id: row.id,
        username: row.username,
        namaPanggilan: row.nama_panggilan,
        namaLengkap: row.nama_lengkap,
        kelas: row.kelas,
        ulangTahun: row.ulang_tahun,
        hobi: row.hobi,
        sekolah: row.sekolah,
        peran: anggota ? peran : '',
        jabatan: anggota ? peranKelas.label(peran) : 'Belum gabung kelas',
        izin: anggota ? peranKelas.izin(peran) : [],
        bio: row.bio,
        foto: row.foto_path
    };
}

async function getProfil(userId, kelasId) {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [userId]);

    if (!rows.length) return null;

    let anggota = null;

    if (kelasId) {
        const [anggotaRows] = await pool.query(
            `SELECT peran
               FROM kelas_anggota
              WHERE kelas_id = ? AND user_id = ?
              LIMIT 1`,
            [keKelasId(kelasId), userId]
        );

        anggota = anggotaRows.length ? anggotaRows[0] : null;
    }

    return petakanProfil(rows[0], anggota);
}

async function cariUserByUsername(username) {
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ? LIMIT 1', [username]);
    return rows.length ? rows[0] : null;
}

async function createUser(data) {
    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        const [hasil] = await conn.query(
            `INSERT INTO users
                (username, password_hash, nama_panggilan, nama_lengkap, kelas,
                 ulang_tahun, hobi, sekolah, bio, foto_path)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.username,
                data.passwordHash,
                data.namaPanggilan || data.username,
                data.namaLengkap || data.username,
                data.kelas || '',
                data.ulangTahun || '',
                data.hobi || '',
                data.sekolah || '',
                data.bio || 'Pelajar di SMK Telekomunikasi Telesandi.',
                data.fotoPath || 'assets/img/ex2.png'
            ]
        );

        const userId = hasil.insertId;

        await conn.query(
            'INSERT INTO pengaturan (user_id, tema, bahasa) VALUES (?, ?, ?)',
            [userId, 'default', 'id']
        );

        await conn.commit();

        const [rows] = await conn.query('SELECT * FROM users WHERE id = ? LIMIT 1', [userId]);
        return rows[0];
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
}

/* Daftar anggota satu kelas (urut jabatan, lalu nama). */
async function listAnggota(kelasId) {
    const [rows] = await pool.query(
        `SELECT u.id, u.username, u.nama_panggilan, u.nama_lengkap, u.kelas,
                u.foto_path, ka.peran
           FROM kelas_anggota ka
           JOIN users u ON u.id = ka.user_id
          WHERE ka.kelas_id = ?
          ORDER BY FIELD(ka.peran, 'ketua', 'wakil', 'penanggung_jawab', 'bendahara', 'siswa'),
                   u.nama_panggilan, u.id`,
        [keKelasId(kelasId)]
    );

    return rows.map(function (row) {
        const peran = peranKelas.normalisasi(row.peran);

        return {
            id: row.id,
            username: row.username,
            nama: row.nama_panggilan,
            namaLengkap: row.nama_lengkap,
            kelas: row.kelas,
            peran: peran,
            jabatan: peranKelas.label(peran),
            foto: row.foto_path
        };
    });
}

/* Data ringkas satu akun (dipakai untuk validasi penggantian jabatan). */
async function getUserById(userId) {
    const [rows] = await pool.query(
        `SELECT id, username, nama_panggilan, nama_lengkap, kelas
           FROM users WHERE id = ? LIMIT 1`,
        [userId]
    );

    return rows.length ? rows[0] : null;
}

/* Ganti peran (jabatan) satu anggota di dalam satu kelas. */
async function setPeranAnggota(kelasId, userId, peran) {
    const kid = keKelasId(kelasId);
    const [hasil] = await pool.query(
        'UPDATE kelas_anggota SET peran = ? WHERE kelas_id = ? AND user_id = ?',
        [peran, kid, userId]
    );

    if (!hasil.affectedRows) return null;

    return getAnggotaKelas(kid, userId);
}

/* Hapus semua sesi login milik satu akun. Tersedia untuk pemaksaan logout;
   penggantian jabatan tidak lagi memakainya karena middleware kelas
   menyegarkan peran/izin dari database pada setiap request. */
async function hapusSesiUser(userId) {
    const [hasil] = await pool.query(
        `DELETE FROM sessions
         WHERE JSON_VALID(data)
           AND CAST(JSON_EXTRACT(data, '$.user.id') AS UNSIGNED) = ?`,
        [userId]
    );

    return hasil.affectedRows;
}

async function updateProfil(userId, data, kelasId) {
    const kolom = [];
    const nilai = [];

    Object.keys(kolomProfil).forEach(function (field) {
        if (!Object.prototype.hasOwnProperty.call(data, field)) return;

        kolom.push('`' + kolomProfil[field] + '` = ?');
        nilai.push(data[field]);
    });

    if (kolom.length) {
        nilai.push(userId);
        await pool.query('UPDATE users SET ' + kolom.join(', ') + ' WHERE id = ?', nilai);
    }

    return getProfil(userId, kelasId);
}

/* --------------------------------------------------------------------------
   Bootstrap (semua data awal untuk frontend)
   -------------------------------------------------------------------------- */
async function bootstrap(userId, kelasId) {
    const konteks = await konteksKelas(userId, kelasId);
    const aktif = konteks.aktif;
    const kid = aktif ? aktif.id : 0;

    const [profil, jadwal, mapel, kategori, notifikasi, beranda] = await Promise.all([
        getProfil(userId, kid),
        getJadwal(kid),
        listMapel(userId, kid),
        listKategori(kid),
        listNotifikasi(userId, kid),
        ringkasanBeranda(userId, kid)
    ]);

    return {
        meta: {
            app: APP.nama,
            versi: APP.versi
        },
        beranda: beranda,
        jadwal: jadwal,
        mapel: mapel,
        kategori: kategori,
        notifikasi: notifikasi,
        profil: profil,
        kelas: konteks.daftar,
        kelasAktif: aktif
    };
}

module.exports = {
    pool,
    ping,
    tutup,
    listMapel,
    getMapelBySlug,
    getMapelById,
    createMapel,
    updateMapel,
    deleteMapel,
    getTugasById,
    createTugas,
    setStatusTugas,
    listKategori,
    getKategoriById,
    createKategori,
    updateKategori,
    deleteKategori,
    getJadwal,
    getJadwalItem,
    cariJadwalBentrok,
    createJadwal,
    updateJadwal,
    deleteJadwal,
    listNotifikasi,
    getNotifikasi,
    tandaiNotifikasiDibaca,
    createNotifikasi,
    updateNotifikasi,
    deleteNotifikasi,
    listKomentar,
    createKomentar,
    getKomentar,
    deleteKomentar,
    ringkasanBeranda,
    getProfil,
    updateProfil,
    cariUserByUsername,
    createUser,
    listAnggota,
    getUserById,
    setPeranAnggota,
    hapusSesiUser,
    bootstrap,
    listKelasUser,
    getKelasUntukUser,
    getKelasById,
    getKelasByKode,
    konteksKelas,
    getAnggotaKelas,
    createKelas,
    gabungKelas,
    keluarKelas,
    hapusKelas
};
