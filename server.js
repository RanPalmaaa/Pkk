/* ==========================================================================
   CLASSPACE - SERVER
   --------------------------------------------------------------------------
   Tugas server ini:
   1. Menyajikan file statis dari folder public/ (HTML, CSS, JS, gambar).
   2. Menyediakan API JSON di /api untuk data dinamis.
   3. Menjalankan login dengan sesi yang disimpan di MySQL.

   Cara menjalankan:
     npm run db:setup   -> buat tabel + isi data awal (sekali saja)
     npm start          -> http://localhost:3000
     npm run dev        -> sama, dengan auto-restart saat file berubah

   Catatan:
   - Data disimpan di MySQL (lihat .env dan src/db.js).
   - Sesi login disimpan di tabel `sessions`, jadi tetap aktif setelah restart.
   - Frontend tetap bisa dibuka tanpa server; ia akan memakai data cadangan.
     Agar data dinamis aktif, buka lewat http://localhost:3000, bukan Live
     Preview atau file://.
   ========================================================================== */

const path = require('node:path');
const express = require('express');
const session = require('express-session');
const apiRouter = require('./src/routes/api');
const MySQLSessionStore = require('./src/session-store');
const db = require('./src/db');
const peranKelas = require('./src/peran');
const { app: APP } = require('./src/config');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const sessionStore = new MySQLSessionStore();

app.disable('x-powered-by');

/* --------------------------------------------------------------------------
   CORS (dukungan akses jika frontend dibuka dari VS Code Live Server/Preview/Laragon)
   -------------------------------------------------------------------------- */
app.use(function (req, res, next) {
    const origin = req.headers.origin;

    if (origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Authorization, X-Requested-With');
    }

    if (req.method === 'OPTIONS') {
        return res.sendStatus(204);
    }

    next();
});

/* --------------------------------------------------------------------------
   Middleware dasar
   -------------------------------------------------------------------------- */
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false }));

app.use(session({
    name: 'claspace.sid',
    secret: process.env.SESSION_SECRET || 'claspace-dev-secret-ganti-saat-produksi',
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 8
    }
}));

/* --------------------------------------------------------------------------
   Konteks kelas aktif
   --------------------------------------------------------------------------
   Identitas login tetap global (id, username, nama). Peran/jabatan/izin
   dihitung ulang dari keanggotaan kelas aktif pada setiap permintaan, supaya
   perubahan jabatan langsung berlaku tanpa perlu login ulang. */
app.use(function (req, res, next) {
    if (!req.session || !req.session.user) return next();

    /* Jangan query database untuk aset statis (gambar/CSS/JS). */
    const perluKonteks = req.path.startsWith('/api') ||
        !path.extname(req.path) ||
        /\.html$/i.test(req.path);

    if (!perluKonteks) return next();

    db.konteksKelas(req.session.user.id, req.session.user.kelasId)
        .then(function (konteks) {
            const aktif = konteks.aktif;
            const peran = aktif ? peranKelas.normalisasi(aktif.peran) : '';

            req.session.user.kelasId = aktif ? Number(aktif.id) : null;
            req.session.user.kelasNama = aktif ? aktif.nama : null;
            req.session.user.peran = peran;
            req.session.user.jabatan = aktif
                ? peranKelas.label(peran)
                : 'Belum gabung kelas';
            req.session.user.izin = aktif ? peranKelas.izin(peran) : [];

            next();
        })
        .catch(function (error) {
            /* Biarkan handler API yang melaporkan database_down; halaman tetap
               bisa dibuka dengan data sesi terakhir. */
            console.error('[kelas] gagal memuat konteks:', error.message);
            next();
        });
});

/* --------------------------------------------------------------------------
   API
   -------------------------------------------------------------------------- */
app.use('/api', function (req, res, next) {
    res.set('Cache-Control', 'no-store');
    next();
}, apiRouter);

/* --------------------------------------------------------------------------
   File statis
   -------------------------------------------------------------------------- */

/* Halaman utama wajib login. Kalau belum ada sesi, langsung ke halaman login.
   Halaman login dan aset (CSS/JS/gambar) tetap bisa diakses. */
app.get(['/', '/index', '/index.html'], function (req, res, next) {
    if (!req.session.user) {
        return res.redirect('/login.html');
    }

    next();
});

/* Halaman konfigurasi hanya untuk ketua/wakil kelas. */
app.get(['/konfigurasi', '/konfigurasi.html'], function (req, res, next) {
    if (!req.session.user) {
        return res.redirect('/login.html');
    }

    if (!peranKelas.boleh(req.session.user.peran, 'mapel')) {
        return res.redirect('/index.html');
    }

    next();
});

/* Halaman anggota kelas: semua pengguna yang sudah login boleh melihat. */
app.get(['/anggota', '/anggota.html'], function (req, res, next) {
    if (!req.session.user) {
        return res.redirect('/login.html');
    }

    next();
});

app.use(express.static(PUBLIC_DIR, {
    extensions: ['html'],
    index: 'index.html',
    maxAge: 0
}));

/* --------------------------------------------------------------------------
   Fallback halaman (semua GET non-API diarahkan ke index.html)
   -------------------------------------------------------------------------- */
app.use(function (req, res, next) {
    if (req.method !== 'GET' || req.path.startsWith('/api')) {
        return next();
    }

    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

/* --------------------------------------------------------------------------
   Handler error
   -------------------------------------------------------------------------- */
app.use(function (req, res) {
    res.status(404).type('text/plain').send('404 - Halaman tidak ditemukan');
});

app.use(function (error, req, res, next) { // eslint-disable-line no-unused-vars
    console.error('[server]', error);

    if (req.path.startsWith('/api')) {
        const isDbDown = error.code === 'ECONNREFUSED' ||
            error.code === 'ER_ACCESS_DENIED_ERROR' ||
            error.code === 'PROTOCOL_CONNECTION_LOST' ||
            error.code === 'EACCES' ||
            (error.message && error.message.includes('ECONNREFUSED'));

        if (isDbDown) {
            return res.status(503).json({
                ok: false,
                error: {
                    code: 'database_down',
                    message: 'Database MySQL belum terhubung. Pastikan MySQL di Laragon sudah berjalan (klik "Start All").'
                }
            });
        }

        return res.status(error.status || 500).json({
            ok: false,
            error: {
                code: 'internal_error',
                message: error.message || 'Terjadi kesalahan pada server.'
            }
        });
    }

    res.status(500).type('text/plain').send('500 - Terjadi kesalahan pada server');
});

/* --------------------------------------------------------------------------
   Jalankan server
   -------------------------------------------------------------------------- */
const server = app.listen(PORT, function () {
    console.log(APP.nama + ' berjalan di http://localhost:' + PORT);
    console.log('API siap di http://localhost:' + PORT + '/api/health');

    db.ping()
        .then(function () {
            console.log('Database terhubung: ' + (process.env.DB_NAME || 'pkk_classpace'));
        })
        .catch(function (error) {
            console.error('Database TIDAK terhubung:', error.message);
            console.error('Jalankan MySQL/Laragon, lalu cek DB_* di .env.');
        });
});

/* Tutup dengan rapi saat Ctrl+C. */
process.on('SIGINT', function () {
    server.close(function () {
        sessionStore.tutup();

        db.tutup()
            .catch(function () { /* abaikan */ })
            .finally(function () {
                process.exit(0);
            });
    });
});

module.exports = app;
