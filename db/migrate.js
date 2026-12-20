/* ==========================================================================
   MIGRASI DATABASE
   --------------------------------------------------------------------------
   Menjalankan semua file .sql di db/migrations secara berurutan.
   File yang sudah dijalankan dicatat di tabel schema_migrations sehingga
   aman dijalankan berulang kali.

   Perintah:
     npm run db:migrate
   ========================================================================== */

const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');

const DB_NAME = process.env.DB_NAME || 'pkk_classpace';

const koneksiDasar = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    charset: 'utf8mb4',
    multipleStatements: true
};

function validasiNamaDatabase(nama) {
    if (!/^[A-Za-z0-9_]+$/.test(nama)) {
        throw new Error('Nama database hanya boleh huruf, angka, dan garis bawah: ' + nama);
    }
}

async function main() {
    validasiNamaDatabase(DB_NAME);

    /* 1. Pastikan database ada. */
    const root = await mysql.createConnection(koneksiDasar);

    await root.query(
        'CREATE DATABASE IF NOT EXISTS `' + DB_NAME + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
    );
    await root.end();

    console.log('[migrate] database:', DB_NAME);

    /* 2. Tabel pencatat migrasi. */
    const conn = await mysql.createConnection(Object.assign({}, koneksiDasar, {
        database: DB_NAME
    }));

    await conn.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
            nama VARCHAR(255) NOT NULL,
            dijalankan_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (nama)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const [sudah] = await conn.query('SELECT nama FROM schema_migrations');
    const selesai = new Set(sudah.map(function (row) { return row.nama; }));

    /* 3. Jalankan file migrasi yang belum tercatat. */
    const folder = path.join(__dirname, 'migrations');
    const files = fs.readdirSync(folder)
        .filter(function (file) { return file.endsWith('.sql'); })
        .sort();

    let jumlah = 0;

    for (const file of files) {
        if (selesai.has(file)) {
            console.log('[migrate] dilewati (sudah ada):', file);
            continue;
        }

        const sql = fs.readFileSync(path.join(folder, file), 'utf8');
        console.log('[migrate] menjalankan:', file);

        await conn.query(sql);
        await conn.query('INSERT INTO schema_migrations (nama) VALUES (?)', [file]);
        jumlah += 1;
    }

    await conn.end();

    console.log(jumlah > 0
        ? '[migrate] selesai, ' + jumlah + ' migrasi baru dijalankan.'
        : '[migrate] tidak ada migrasi baru.');
}

main().catch(function (error) {
    console.error('[migrate] gagal:', error.message);
    process.exitCode = 1;
});
