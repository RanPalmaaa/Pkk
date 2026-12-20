/* ==========================================================================
   SEED DATABASE
   --------------------------------------------------------------------------
   Mengisi data awal dari src/seed.js ke MySQL: user (password di-hash),
   profil, mata pelajaran, tugas, jadwal, dan notifikasi.

   Perintah:
     npm run db:seed                 -> isi kalau database masih kosong
     npm run db:seed -- --reset      -> hapus data lama lalu isi ulang

   Kredensial user awal diambil dari .env:
     SEED_USER      (default: Random41)
     SEED_PASSWORD  (default: claspace)
     SEED_PERAN     (default: ketua; ketua|wakil|penanggung_jawab|bendahara|siswa)
   ========================================================================== */

const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const seed = require('../src/seed');
const peranKelas = require('../src/peran');

const DB_NAME = process.env.DB_NAME || 'pkk_classpace';
const USERNAME = process.env.SEED_USER || 'Random41';
const PASSWORD = process.env.SEED_PASSWORD || 'claspace';
const PERAN = peranKelas.normalisasi(process.env.SEED_PERAN || seed.pengguna.peran || 'siswa');
const RESET = process.argv.includes('--reset');

const koneksi = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: DB_NAME,
    charset: 'utf8mb4'
};

const TABEL = [
    'sessions',
    'notifikasi_dibaca',
    'tugas_status',
    'pengaturan',
    'tugas',
    'jadwal',
    'notifikasi',
    'mapel',
    'mapel_kategori',
    'kelas_anggota',
    'kelas',
    'users'
];

function duaAngka(nilai) {
    return String(nilai).padStart(2, '0');
}

function keMySQLDateTime(date) {
    return date.getFullYear() + '-' +
        duaAngka(date.getMonth() + 1) + '-' +
        duaAngka(date.getDate()) + ' ' +
        duaAngka(date.getHours()) + ':' +
        duaAngka(date.getMinutes()) + ':' +
        duaAngka(date.getSeconds());
}

function waktuLalu(jam) {
    return keMySQLDateTime(new Date(Date.now() - jam * 60 * 60 * 1000));
}

async function kosongkan(conn) {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    for (const tabel of TABEL) {
        await conn.query('TRUNCATE TABLE `' + tabel + '`');
    }

    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('[seed] data lama dihapus.');
}

async function main() {
    const conn = await mysql.createConnection(koneksi);

    const [[{ jumlah }]] = await conn.query('SELECT COUNT(*) AS jumlah FROM users');

    if (jumlah > 0 && !RESET) {
        console.log('[seed] database sudah berisi ' + jumlah + ' user.');
        console.log('[seed] tidak ada yang diubah. Pakai "npm run db:seed -- --reset" untuk mengisi ulang.');
        await conn.end();
        return;
    }

    if (RESET) {
        await kosongkan(conn);
    }

    await conn.beginTransaction();

    try {
        /* 1. User + hash password. */
        const hash = await bcrypt.hash(PASSWORD, 10);
        const profil = seed.pengguna;

        const [userResult] = await conn.query(
            `INSERT INTO users
                (username, password_hash, nama_panggilan, nama_lengkap, kelas,
                 ulang_tahun, hobi, sekolah, bio, foto_path)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                USERNAME, hash, profil.namaPanggilan, profil.namaLengkap,
                '', profil.ulangTahun, profil.hobi, '',
                profil.bio, profil.foto
            ]
        );

        const userId = userResult.insertId;

        /* 2. Kelas awal + keanggotaan pemilik. */
        const [kelasResult] = await conn.query(
            'INSERT INTO kelas (nama, kode, pemilik_id) VALUES (?, ?, ?)',
            [profil.kelas, 'XIRPL2', userId]
        );

        const kelasId = kelasResult.insertId;

        await conn.query(
            'INSERT INTO kelas_anggota (kelas_id, user_id, peran) VALUES (?, ?, ?)',
            [kelasId, userId, PERAN]
        );

        /* 3. Pengaturan default. */
        await conn.query('INSERT INTO pengaturan (user_id, tema, bahasa) VALUES (?, ?, ?)', [
            userId, 'default', 'id'
        ]);

        /* 4. Kategori mata pelajaran. */
        const idKategori = new Map();

        for (let i = 0; i < seed.kategori.length; i += 1) {
            const kategori = seed.kategori[i];

            const [hasilKategori] = await conn.query(
                'INSERT INTO mapel_kategori (kelas_id, nama, slug, urutan) VALUES (?, ?, ?, ?)',
                [kelasId, kategori.nama, kategori.slug, i + 1]
            );

            idKategori.set(kategori.slug, hasilKategori.insertId);
        }

        /* 5. Mata pelajaran + tugas. */
        const idMapel = new Map();

        for (let i = 0; i < seed.mapel.length; i += 1) {
            const mapel = seed.mapel[i];

            const [result] = await conn.query(
                `INSERT INTO mapel (kelas_id, slug, nama, guru, jam, hari, kategori_id, urutan)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    kelasId, mapel.slug, mapel.nama, mapel.guru, mapel.jam, mapel.hari,
                    idKategori.get(mapel.kategori) || null, i
                ]
            );

            idMapel.set(mapel.slug, result.insertId);

            for (let j = 0; j < mapel.tugas.length; j += 1) {
                const tugas = mapel.tugas[j];

                await conn.query(
                    'INSERT INTO tugas (mapel_id, judul, deskripsi, deadline, urutan) VALUES (?, ?, ?, ?, ?)',
                    [result.insertId, tugas.judul, null, null, j]
                );
            }
        }

        /* 6. Jadwal. */
        for (let i = 0; i < seed.jadwal.items.length; i += 1) {
            const item = seed.jadwal.items[i];

            await conn.query(
                'INSERT INTO jadwal (kelas_id, nama, hari, mulai, panjang, urutan) VALUES (?, ?, ?, ?, ?, ?)',
                [kelasId, item.nama, item.hari, item.mulai, item.panjang, i]
            );
        }

        /* 7. Notifikasi (waktu relatif supaya label "Hari ini"/"Kemarin" wajar). */
        const selang = [2, 26, 96, 120];

        for (let i = 0; i < seed.notifikasi.length; i += 1) {
            const notif = seed.notifikasi[i];

            await conn.query(
                'INSERT INTO notifikasi (kelas_id, kategori, judul, isi, pengirim, dibuat_pada) VALUES (?, ?, ?, ?, ?, ?)',
                [kelasId, notif.kategori, notif.judul, notif.isi, notif.pengirim, waktuLalu(selang[i] || (i + 1) * 24)]
            );
        }

        await conn.commit();

        console.log('[seed] selesai:');
        console.log('  user        : ' + USERNAME + ' (' + peranKelas.label(PERAN) + ', password dari SEED_PASSWORD, default "claspace")');
        console.log('  mapel       : ' + seed.mapel.length);
        console.log('  kategori    : ' + seed.kategori.length);
        console.log('  tugas       : ' + seed.mapel.reduce(function (total, item) {
            return total + item.tugas.length;
        }, 0));
        console.log('  jadwal      : ' + seed.jadwal.items.length);
        console.log('  notifikasi  : ' + seed.notifikasi.length);
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        await conn.end();
    }
}

main().catch(function (error) {
    console.error('[seed] gagal:', error.message);
    process.exitCode = 1;
});
