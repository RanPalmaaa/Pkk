/* ==========================================================================
   PENYIMPANAN SESI DI MYSQL
   --------------------------------------------------------------------------
   Menyimpan sesi login (express-session) ke tabel `sessions`, sehingga
   pengguna tidak perlu login ulang saat server di-restart.

   Dibuat sendiri (tanpa paket tambahan) supaya memakai pool mysql2 yang
   sama dengan src/db.js dan tidak menambah dependency baru.

   Struktur tabel (lihat db/migrations/001_init.sql):
     session_id  VARCHAR(128)  PRIMARY KEY
     expires     INT UNSIGNED  (detik epoch)
     data        MEDIUMTEXT    (JSON sesi)
   ========================================================================== */

const { Store } = require('express-session');
const db = require('./db');

const BERSIHKAN_SETIAP_MS = 15 * 60 * 1000;

function sekarang() {
    return Math.floor(Date.now() / 1000);
}

function kedaluwarsa(session) {
    const akhir = session && session.cookie && session.cookie.expires;

    if (akhir) {
        const nilai = new Date(akhir).getTime();

        if (!Number.isNaN(nilai)) {
            return Math.floor(nilai / 1000);
        }
    }

    /* Cadangan bila cookie tidak punya expires: 8 jam. */
    return sekarang() + 60 * 60 * 8;
}

class MySQLSessionStore extends Store {
    constructor(options) {
        super(options || {});

        /* Bersihkan sesi kedaluwarsa secara berkala; unref agar tidak
           menahan proses tetap hidup saat server ditutup. */
        this.pembersih = setInterval(function () {
            db.pool.query('DELETE FROM sessions WHERE expires <= ?', [sekarang()])
                .catch(function () { /* abaikan */ });
        }, BERSIHKAN_SETIAP_MS);

        if (typeof this.pembersih.unref === 'function') {
            this.pembersih.unref();
        }
    }

    get(sid, callback) {
        db.pool.query(
            'SELECT data FROM sessions WHERE session_id = ? AND expires > ? LIMIT 1',
            [sid, sekarang()]
        )
            .then(function (hasil) {
                const rows = hasil[0];

                if (!rows.length) {
                    return callback(null, null);
                }

                try {
                    callback(null, JSON.parse(rows[0].data));
                } catch (error) {
                    /* Data rusak: hapus supaya tidak dipakai lagi. */
                    db.pool.query('DELETE FROM sessions WHERE session_id = ?', [sid])
                        .catch(function () { /* abaikan */ });

                    callback(null, null);
                }
            })
            .catch(callback);
    }

    set(sid, session, callback) {
        const akhir = kedaluwarsa(session);
        const data = JSON.stringify(session);

        db.pool.query(
            `INSERT INTO sessions (session_id, expires, data)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE expires = VALUES(expires), data = VALUES(data)`,
            [sid, akhir, data]
        )
            .then(function () { callback(null); })
            .catch(callback);
    }

    touch(sid, session, callback) {
        db.pool.query(
            'UPDATE sessions SET expires = ? WHERE session_id = ?',
            [kedaluwarsa(session), sid]
        )
            .then(function () { callback(null); })
            .catch(callback);
    }

    destroy(sid, callback) {
        db.pool.query('DELETE FROM sessions WHERE session_id = ?', [sid])
            .then(function () { callback(null); })
            .catch(callback);
    }

    clear(callback) {
        db.pool.query('DELETE FROM sessions')
            .then(function () { callback(null); })
            .catch(callback);
    }

    length(callback) {
        db.pool.query('SELECT COUNT(*) AS jumlah FROM sessions WHERE expires > ?', [sekarang()])
            .then(function (hasil) { callback(null, Number(hasil[0][0].jumlah)); })
            .catch(callback);
    }

    tutup() {
        clearInterval(this.pembersih);
    }
}

module.exports = MySQLSessionStore;
