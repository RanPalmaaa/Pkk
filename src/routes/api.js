/* ==========================================================================
   API ROUTER
   --------------------------------------------------------------------------
   Semua endpoint mengembalikan bentuk yang konsisten:

     sukses : { "ok": true,  "data": ... }
     gagal  : { "ok": false, "error": { "code": "...", "message": "..." } }

   Data diambil dari MySQL lewat src/db.js. Endpoint yang memerlukan akun
   memakai middleware butuhLogin (sesi express-session).
   ========================================================================== */

const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const db = require('../db');
const peranKelas = require('../peran');
const { app: APP, jadwal: JADWAL } = require('../config');

const router = express.Router();

/* --------------------------------------------------------------------------
   Helper
   -------------------------------------------------------------------------- */
function ok(res, data, status) {
    res.status(status || 200).json({ ok: true, data: data });
}

function fail(res, status, code, message) {
    res.status(status).json({
        ok: false,
        error: { code: code, message: message }
    });
}

function butuhLogin(req, res, next) {
    if (!req.session || !req.session.user) {
        return fail(res, 401, 'belum_login', 'Silakan login terlebih dahulu.');
    }

    next();
}

function userId(req) {
    return req.session && req.session.user ? req.session.user.id : null;
}

function kelasId(req) {
    return req.session && req.session.user ? req.session.user.kelasId : null;
}

/* Terapkan kelas aktif ke sesi: peran/jabatan/izin selalu diturunkan dari
   keanggotaan kelas, bukan disimpan permanen di akun. */
function aturKelasSesi(req, kelas) {
    if (!req.session || !req.session.user) return;

    req.session.user.kelasId = kelas ? Number(kelas.id) : null;
    req.session.user.kelasNama = kelas ? kelas.nama : null;
    req.session.user.peran = kelas ? peranKelas.normalisasi(kelas.peran) : '';
    req.session.user.jabatan = kelas ? peranKelas.label(kelas.peran) : 'Belum gabung kelas';
    req.session.user.izin = kelas ? peranKelas.izin(kelas.peran) : [];
}

function butuhKelas(req, res, next) {
    if (!kelasId(req)) {
        return fail(
            res,
            403,
            'belum_gabung_kelas',
            'Pilih atau gabung kelas terlebih dahulu.'
        );
    }

    next();
}

/* Middleware izin berdasarkan hierarki kelas.
   Dipakai endpoint pengelolaan mapel/jadwal/notifikasi, tambah tugas, dan
   penggantian jabatan anggota. */
function butuhIzin(aksi) {
    return function (req, res, next) {
        if (!req.session || !req.session.user) {
            return fail(res, 401, 'belum_login', 'Silakan login terlebih dahulu.');
        }

        if (!kelasId(req)) {
            return fail(
                res,
                403,
                'belum_gabung_kelas',
                'Pilih atau gabung kelas terlebih dahulu.'
            );
        }

        if (!peranKelas.boleh(req.session.user.peran, aksi)) {
            return fail(
                res,
                403,
                'akses_ditolak',
                'Jabatan Anda tidak memiliki izin untuk mengubah ' + aksi + '.'
            );
        }

        next();
    };
}

/* --------------------------------------------------------------------------
   Helper validasi endpoint konfigurasi
   -------------------------------------------------------------------------- */
function ambilId(req) {
    const id = Number(req.params.id);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function ambilTeks(body, field, maks) {
    const nilai = body && typeof body[field] === 'string' ? body[field].trim() : '';
    return nilai.slice(0, maks || 500);
}

function validasiMapel(body) {
    const data = {
        nama: ambilTeks(body, 'nama', 120),
        guru: ambilTeks(body, 'guru', 120),
        jam: ambilTeks(body, 'jam', 30),
        hari: ambilTeks(body, 'hari', 20)
    };

    if (!data.nama) {
        return { pesan: 'Nama mata pelajaran wajib diisi.' };
    }

    if (JADWAL.hari.indexOf(data.hari) === -1) {
        return { pesan: 'Hari mata pelajaran tidak valid.' };
    }

    /* Kategori opsional. Hanya ikut diubah kalau field-nya dikirim, supaya
       PATCH yang tidak menyertakan kategori tidak menghapus kategori lama. */
    if (body && Object.prototype.hasOwnProperty.call(body, 'kategoriId')) {
        const nilai = body.kategoriId;

        if (nilai === null || nilai === '' || nilai === 0 || nilai === '0') {
            data.kategoriId = null;
        } else {
            const id = Number(nilai);

            if (!Number.isInteger(id) || id <= 0) {
                return { pesan: 'Kategori mata pelajaran tidak valid.' };
            }

            data.kategoriId = id;
        }
    }

    return { data: data };
}

function validasiKategori(body) {
    const nama = ambilTeks(body, 'nama', 80);

    if (!nama) {
        return { pesan: 'Nama kategori wajib diisi.' };
    }

    return { data: { nama: nama } };
}

function validasiJadwal(body) {
    const data = {
        nama: ambilTeks(body, 'nama', 120),
        hari: ambilTeks(body, 'hari', 20),
        mulai: Number(body && body.mulai),
        panjang: Number(body && body.panjang)
    };

    if (!data.nama) {
        return { pesan: 'Nama kegiatan/jadwal wajib diisi.' };
    }

    if (JADWAL.hari.indexOf(data.hari) === -1) {
        return { pesan: 'Hari jadwal tidak valid.' };
    }

    if (!Number.isInteger(data.mulai) || data.mulai < 1 || data.mulai > JADWAL.jumlahJam) {
        return { pesan: 'Jam mulai harus antara 1 dan ' + JADWAL.jumlahJam + '.' };
    }

    if (!Number.isInteger(data.panjang) || data.panjang < 1) {
        return { pesan: 'Panjang jam minimal 1.' };
    }

    if (data.mulai + data.panjang - 1 > JADWAL.jumlahJam) {
        return {
            pesan: 'Jadwal melewati jam terakhir (maksimal jam ' + JADWAL.jumlahJam + ').'
        };
    }

    return { data: data };
}

/* Pesan bentrok memakai rentang jam inklusif, mis. "jam 1 - 4". */
function pesanJadwalBentrok(daftar) {
    const rincian = daftar.map(function (item) {
        const akhir = item.mulai + item.panjang - 1;
        const jam = akhir > item.mulai
            ? 'jam ' + item.mulai + ' - ' + akhir
            : 'jam ' + item.mulai;

        return '"' + item.nama + '" (' + item.hari + ', ' + jam + ')';
    }).join(', ');

    return 'Jadwal bentrok dengan ' + rincian + '. Pilih jam lain.';
}

function validasiNotifikasi(body) {
    const data = {
        kategori: ambilTeks(body, 'kategori', 40) || 'Pengumuman',
        judul: ambilTeks(body, 'judul', 200),
        isi: ambilTeks(body, 'isi', 10000),
        pengirim: ambilTeks(body, 'pengirim', 120)
    };

    if (!data.judul) {
        return { pesan: 'Judul notifikasi wajib diisi.' };
    }

    if (!data.isi) {
        return { pesan: 'Isi notifikasi wajib diisi.' };
    }

    return { data: data };
}

/* Komentar notifikasi: teks wajib, maksimal 1000 karakter. */
function validasiKomentar(body) {
    const isi = body && typeof body.isi === 'string' ? body.isi.trim() : '';

    if (!isi) {
        return { pesan: 'Komentar tidak boleh kosong.' };
    }

    if (isi.length > 1000) {
        return { pesan: 'Komentar maksimal 1000 karakter.' };
    }

    return { data: { isi: isi } };
}

/* Deadline tugas disimpan sebagai DATE; pastikan tanggalnya benar-benar ada
   (mis. 2026-02-31 ditolak, bukan digeser ke Maret). */
function tanggalIsoValid(teks) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(teks)) return false;

    const bagian = teks.split('-').map(Number);
    const tanggal = new Date(bagian[0], bagian[1] - 1, bagian[2]);

    return tanggal.getFullYear() === bagian[0] &&
        tanggal.getMonth() === bagian[1] - 1 &&
        tanggal.getDate() === bagian[2];
}

function validasiTugas(body) {
    const data = {
        mapelId: Number(body && body.mapelId),
        judul: ambilTeks(body, 'judul', 200),
        deskripsi: ambilTeks(body, 'deskripsi', 10000),
        status: body && typeof body.status === 'string' ? body.status.trim() : 'belum',
        deadline: null
    };

    if (!Number.isInteger(data.mapelId) || data.mapelId <= 0) {
        return { pesan: 'Mata pelajaran tugas wajib dipilih.' };
    }

    if (!data.judul) {
        return { pesan: 'Judul tugas wajib diisi.' };
    }

    if (['belum', 'selesai'].indexOf(data.status) === -1) {
        return { pesan: 'Status tugas tidak valid.' };
    }

    if (body && body.deadline !== undefined && body.deadline !== null && body.deadline !== '') {
        const teks = String(body.deadline).trim().slice(0, 10);

        if (!tanggalIsoValid(teks)) {
            return { pesan: 'Deadline tidak valid. Gunakan format YYYY-MM-DD.' };
        }

        data.deadline = teks;
    }

    return { data: data };
}

function validasiStatusTugas(body) {
    const status = body && typeof body.status === 'string' ? body.status.trim() : '';

    if (['belum', 'selesai'].indexOf(status) === -1) {
        return { pesan: 'Status tugas tidak valid.' };
    }

    return { data: { status: status } };
}

/* --------------------------------------------------------------------------
   Unggah foto profil
   --------------------------------------------------------------------------
   File disimpan ke public/uploads/avatars/ dengan nama acak. Yang dicatat
   di database hanya path relatifnya (mis. uploads/avatars/user-1-....jpg).
   -------------------------------------------------------------------------- */
const AVATAR_DIR = path.join(__dirname, '..', '..', 'public', 'uploads', 'avatars');

fs.mkdirSync(AVATAR_DIR, { recursive: true });

const EKSTENSI_FOTO = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif'
};

const simpanFoto = multer({
    storage: multer.diskStorage({
        destination: function (req, file, callback) {
            callback(null, AVATAR_DIR);
        },
        filename: function (req, file, callback) {
            const pemilik = req.session && req.session.user ? req.session.user.id : 'user';
            const acak = crypto.randomBytes(4).toString('hex');
            const ext = EKSTENSI_FOTO[file.mimetype] || 'jpg';

            callback(null, 'user-' + pemilik + '-' + Date.now() + '-' + acak + '.' + ext);
        }
    }),
    limits: {
        fileSize: 2 * 1024 * 1024,
        files: 1
    },
    fileFilter: function (req, file, callback) {
        if (!EKSTENSI_FOTO[file.mimetype]) {
            const error = new Error('Tipe file tidak didukung. Pakai JPG, PNG, WEBP, atau GIF.');
            error.code = 'TIPE_FILE';
            return callback(error);
        }

        callback(null, true);
    }
});

function terimaFoto(req, res, next) {
    simpanFoto.single('foto')(req, res, function (error) {
        if (!error) return next();

        const pesan = error.code === 'LIMIT_FILE_SIZE'
            ? 'Ukuran foto maksimal 2 MB.'
            : error.message || 'Foto gagal diunggah.';

        fail(res, 400, 'upload_gagal', pesan);
    });
}

function hapusFotoLama(foto) {
    if (typeof foto !== 'string' || !foto.startsWith('uploads/avatars/')) {
        return;
    }

    const nama = path.basename(foto);

    fs.promises.unlink(path.join(AVATAR_DIR, nama))
        .catch(function () { /* file mungkin sudah tidak ada */ });
}

/* --------------------------------------------------------------------------
   Health check (termasuk koneksi database)
   -------------------------------------------------------------------------- */
router.get('/health', async function (req, res) {
    try {
        await db.ping();

        ok(res, {
            status: 'ok',
            app: APP.nama,
            versi: APP.versi,
            database: 'ok',
            uptime: Math.round(process.uptime())
        });
    } catch (error) {
        fail(res, 503, 'database_down', 'Database tidak bisa dihubungi.');
    }
});

/* --------------------------------------------------------------------------
   Bootstrap: semua data awal untuk satu kali muat halaman
   -------------------------------------------------------------------------- */
router.get('/bootstrap', butuhLogin, async function (req, res) {
    const data = await db.bootstrap(userId(req), kelasId(req));
    data.sesi = req.session.user;
    ok(res, data);
});

/* --------------------------------------------------------------------------
   Kelas (server) & kelas aktif
   -------------------------------------------------------------------------- */
router.get('/kelas', butuhLogin, async function (req, res) {
    ok(res, await db.listKelasUser(userId(req)));
});

router.post('/kelas', butuhLogin, async function (req, res) {
    const body = req.body || {};
    const nama = typeof body.nama === 'string' ? body.nama.trim().slice(0, 120) : '';

    if (nama.length < 3) {
        return fail(
            res,
            400,
            'invalid_nama_kelas',
            'Nama kelas minimal 3 karakter.'
        );
    }

    const kelas = await db.createKelas({ nama: nama }, userId(req));
    aturKelasSesi(req, kelas);

    ok(res, kelas, 201);
});

router.post('/kelas/gabung', butuhLogin, async function (req, res) {
    const body = req.body || {};
    const kode = typeof body.kode === 'string' ? body.kode.trim().slice(0, 20) : '';

    if (!kode) {
        return fail(res, 400, 'invalid_kode', 'Kode kelas wajib diisi.');
    }

    const kelas = await db.gabungKelas(kode, userId(req));

    if (!kelas) {
        return fail(
            res,
            404,
            'kode_kelas_tidak_valid',
            'Kode kelas tidak ditemukan. Periksa kembali kode dari ketua kelas.'
        );
    }

    aturKelasSesi(req, kelas);
    ok(res, kelas);
});

router.post('/kelas/:id/aktif', butuhLogin, async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID kelas tidak valid.');
    }

    const kelas = await db.getKelasUntukUser(id, userId(req));

    if (!kelas) {
        return fail(res, 404, 'kelas_not_found', 'Kelas tidak ditemukan atau Anda bukan anggotanya.');
    }

    aturKelasSesi(req, kelas);
    ok(res, kelas);
});

router.post('/kelas/:id/keluar', butuhLogin, async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID kelas tidak valid.');
    }

    const hasil = await db.keluarKelas(id, userId(req));

    if (hasil.status === 'tidak_ada') {
        return fail(res, 404, 'kelas_not_found', 'Kelas tidak ditemukan.');
    }

    if (hasil.status === 'bukan_anggota') {
        return fail(res, 404, 'bukan_anggota', 'Anda bukan anggota kelas ini.');
    }

    if (hasil.status === 'pemilik') {
        return fail(
            res,
            400,
            'pemilik_tidak_bisa_keluar',
            'Pemilik kelas tidak dapat keluar. Hapus kelas bila sudah tidak dipakai.'
        );
    }

    const konteks = await db.konteksKelas(userId(req), kelasId(req));
    aturKelasSesi(req, konteks.aktif);

    ok(res, {
        keluar: true,
        kelas: hasil.kelas,
        kelasAktif: konteks.aktif,
        kelasSaya: konteks.daftar
    });
});

router.delete('/kelas/:id', butuhLogin, async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID kelas tidak valid.');
    }

    const terhapus = await db.hapusKelas(id, userId(req));

    if (!terhapus) {
        return fail(
            res,
            403,
            'bukan_pemilik',
            'Hanya pemilik kelas yang dapat menghapus kelas.'
        );
    }

    const konteks = await db.konteksKelas(userId(req), kelasId(req));
    aturKelasSesi(req, konteks.aktif);

    ok(res, {
        id: id,
        dihapus: true,
        kelasAktif: konteks.aktif,
        kelasSaya: konteks.daftar
    });
});

/* --------------------------------------------------------------------------
   Beranda
   -------------------------------------------------------------------------- */
router.get('/beranda', butuhLogin, async function (req, res) {
    ok(res, await db.ringkasanBeranda(userId(req), kelasId(req)));
});

/* --------------------------------------------------------------------------
   Jadwal
   -------------------------------------------------------------------------- */
router.get('/jadwal', async function (req, res) {
    ok(res, await db.getJadwal(kelasId(req)));
});

/* Konfigurasi jadwal: hanya ketua/wakil (izin `jadwal`). */
router.post('/jadwal', butuhIzin('jadwal'), async function (req, res) {
    const hasil = validasiJadwal(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    const bentrok = await db.cariJadwalBentrok(
        hasil.data.hari, hasil.data.mulai, hasil.data.panjang, null, kelasId(req)
    );

    if (bentrok.length) {
        return fail(res, 409, 'jadwal_bentrok', pesanJadwalBentrok(bentrok));
    }

    ok(res, await db.createJadwal(hasil.data, kelasId(req)), 201);
});

router.patch('/jadwal/:id', butuhIzin('jadwal'), async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID jadwal tidak valid.');
    }

    const hasil = validasiJadwal(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    const lama = await db.getJadwalItem(id, kelasId(req));

    if (!lama) {
        return fail(res, 404, 'jadwal_not_found', 'Jadwal tidak ditemukan.');
    }

    const bentrok = await db.cariJadwalBentrok(
        hasil.data.hari, hasil.data.mulai, hasil.data.panjang, id, kelasId(req)
    );

    if (bentrok.length) {
        return fail(res, 409, 'jadwal_bentrok', pesanJadwalBentrok(bentrok));
    }

    const jadwal = await db.updateJadwal(id, hasil.data, kelasId(req));

    if (!jadwal) {
        return fail(res, 404, 'jadwal_not_found', 'Jadwal tidak ditemukan.');
    }

    ok(res, jadwal);
});

router.delete('/jadwal/:id', butuhIzin('jadwal'), async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID jadwal tidak valid.');
    }

    const terhapus = await db.deleteJadwal(id, kelasId(req));

    if (!terhapus) {
        return fail(res, 404, 'jadwal_not_found', 'Jadwal tidak ditemukan.');
    }

    ok(res, { id: id, dihapus: true });
});

/* --------------------------------------------------------------------------
   Kategori mata pelajaran
   -------------------------------------------------------------------------- */
router.get('/kategori', async function (req, res) {
    ok(res, await db.listKategori(kelasId(req)));
});

/* Kelola kategori: hanya ketua/wakil (izin `mapel`). */
router.post('/kategori', butuhIzin('mapel'), async function (req, res) {
    const hasil = validasiKategori(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    ok(res, await db.createKategori(hasil.data, kelasId(req)), 201);
});

router.patch('/kategori/:id', butuhIzin('mapel'), async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID kategori tidak valid.');
    }

    const hasil = validasiKategori(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    const kategori = await db.updateKategori(id, hasil.data, kelasId(req));

    if (!kategori) {
        return fail(res, 404, 'kategori_not_found', 'Kategori tidak ditemukan.');
    }

    ok(res, kategori);
});

router.delete('/kategori/:id', butuhIzin('mapel'), async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID kategori tidak valid.');
    }

    const terhapus = await db.deleteKategori(id, kelasId(req));

    if (!terhapus) {
        return fail(res, 404, 'kategori_not_found', 'Kategori tidak ditemukan.');
    }

    ok(res, { id: id, dihapus: true });
});

/* --------------------------------------------------------------------------
   Mata pelajaran & tugas
   -------------------------------------------------------------------------- */
router.get('/mapel', async function (req, res) {
    ok(res, await db.listMapel(userId(req), kelasId(req)));
});

router.get('/mapel/:slug', async function (req, res) {
    const mapel = await db.getMapelBySlug(req.params.slug, userId(req), kelasId(req));

    if (!mapel) {
        return fail(res, 404, 'mapel_not_found', 'Mata pelajaran tidak ditemukan.');
    }

    ok(res, mapel);
});

/* false bila kategori yang diminta tidak ada di database. */
async function kategoriTidakAda(data, kelasIdAktif) {
    if (!data.kategoriId) return false;
    return !(await db.getKategoriById(data.kategoriId, kelasIdAktif));
}

/* Konfigurasi mata pelajaran: hanya ketua/wakil (izin `mapel`). */
router.post('/mapel', butuhIzin('mapel'), async function (req, res) {
    const hasil = validasiMapel(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    if (await kategoriTidakAda(hasil.data, kelasId(req))) {
        return fail(res, 400, 'kategori_not_found', 'Kategori tidak ditemukan.');
    }

    ok(res, await db.createMapel(hasil.data, kelasId(req)), 201);
});

router.patch('/mapel/:id', butuhIzin('mapel'), async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID mata pelajaran tidak valid.');
    }

    const hasil = validasiMapel(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    if (await kategoriTidakAda(hasil.data, kelasId(req))) {
        return fail(res, 400, 'kategori_not_found', 'Kategori tidak ditemukan.');
    }

    const mapel = await db.updateMapel(id, hasil.data, kelasId(req));

    if (!mapel) {
        return fail(res, 404, 'mapel_not_found', 'Mata pelajaran tidak ditemukan.');
    }

    ok(res, mapel);
});

router.delete('/mapel/:id', butuhIzin('mapel'), async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID mata pelajaran tidak valid.');
    }

    const terhapus = await db.deleteMapel(id, kelasId(req));

    if (!terhapus) {
        return fail(res, 404, 'mapel_not_found', 'Mata pelajaran tidak ditemukan.');
    }

    ok(res, { id: id, dihapus: true });
});

/* Semua tugas dari seluruh mata pelajaran, sudah diberi nama mapelnya. */
router.get('/tugas', async function (req, res) {
    const mapel = await db.listMapel(userId(req), kelasId(req));
    const tugas = [];

    mapel.forEach(function (item) {
        item.tugas.forEach(function (t) {
            tugas.push({
                id: t.id,
                mapelId: item.id,
                judul: t.judul,
                deskripsi: t.deskripsi,
                deadline: t.deadline,
                status: t.status,
                mapel: item.nama,
                slug: item.slug
            });
        });
    });

    ok(res, tugas);
});

/* Tambah tugas: Ketua Kelas & Penanggung Jawab (izin `tugas`). */
router.post('/tugas', butuhIzin('tugas'), async function (req, res) {
    const hasil = validasiTugas(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    const mapel = await db.getMapelById(hasil.data.mapelId, kelasId(req));

    if (!mapel) {
        return fail(res, 404, 'mapel_not_found', 'Mata pelajaran tidak ditemukan.');
    }

    const tugas = await db.createTugas(hasil.data, userId(req), kelasId(req));

    ok(res, Object.assign({ mapel: mapel.nama, slug: mapel.slug }, tugas), 201);
});

/* Centang tugas: semua pengguna boleh mengubah status miliknya sendiri. */
router.patch('/tugas/:id/status', butuhLogin, async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID tugas tidak valid.');
    }

    const hasil = validasiStatusTugas(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    const tugas = await db.setStatusTugas(id, userId(req), hasil.data.status, kelasId(req));

    if (!tugas) {
        return fail(res, 404, 'tugas_not_found', 'Tugas tidak ditemukan.');
    }

    ok(res, tugas);
});

/* --------------------------------------------------------------------------
   Notifikasi
   -------------------------------------------------------------------------- */
router.get('/notifikasi', async function (req, res) {
    ok(res, await db.listNotifikasi(userId(req), kelasId(req)));
});

router.get('/notifikasi/:id', async function (req, res) {
    const notif = await db.getNotifikasi(req.params.id, userId(req), kelasId(req));

    if (!notif) {
        return fail(res, 404, 'notif_not_found', 'Notifikasi tidak ditemukan.');
    }

    ok(res, notif);
});

router.patch('/notifikasi/:id/read', butuhLogin, async function (req, res) {
    const hasil = await db.tandaiNotifikasiDibaca(req.params.id, userId(req), kelasId(req));

    if (!hasil) {
        return fail(res, 404, 'notif_not_found', 'Notifikasi tidak ditemukan.');
    }

    ok(res, hasil);
});

/* Komentar notifikasi: semua anggota kelas aktif boleh membaca dan menulis.
   Komentar hanya bisa diakses lewat notifikasi milik kelas yang sama. */
router.get('/notifikasi/:id/komentar', butuhLogin, butuhKelas, async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID notifikasi tidak valid.');
    }

    const daftar = await db.listKomentar(id, kelasId(req));

    if (!daftar) {
        return fail(res, 404, 'notif_not_found', 'Notifikasi tidak ditemukan.');
    }

    ok(res, daftar);
});

router.post('/notifikasi/:id/komentar', butuhLogin, butuhKelas, async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID notifikasi tidak valid.');
    }

    const hasil = validasiKomentar(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    const komentar = await db.createKomentar(
        id,
        userId(req),
        kelasId(req),
        hasil.data.isi
    );

    if (!komentar) {
        return fail(res, 404, 'notif_not_found', 'Notifikasi tidak ditemukan.');
    }

    ok(res, komentar, 201);
});

/* Hapus komentar: penulis sendiri, Ketua Kelas, atau Wakil Ketua Kelas.
   Komentar harus berada di notifikasi milik kelas aktif. */
router.delete('/notifikasi/:id/komentar/:komentarId', butuhLogin, butuhKelas, async function (req, res) {
    const id = ambilId(req);
    const komentarId = Number(req.params.komentarId);

    if (!id || !Number.isInteger(komentarId) || komentarId <= 0) {
        return fail(res, 400, 'invalid_id', 'ID notifikasi atau komentar tidak valid.');
    }

    const komentar = await db.getKomentar(komentarId, id, kelasId(req));

    if (!komentar) {
        return fail(res, 404, 'komentar_not_found', 'Komentar tidak ditemukan.');
    }

    const peran = req.session.user.peran;
    const milikSendiri = Number(komentar.user_id) === Number(userId(req));
    const moderator = peran === 'ketua' || peran === 'wakil';

    if (!milikSendiri && !moderator) {
        return fail(
            res,
            403,
            'akses_ditolak',
            'Hanya penulis komentar, Ketua Kelas, atau Wakil Ketua Kelas yang dapat menghapus komentar ini.'
        );
    }

    const terhapus = await db.deleteKomentar(komentarId, id, kelasId(req));

    if (!terhapus) {
        return fail(res, 404, 'komentar_not_found', 'Komentar tidak ditemukan.');
    }

    ok(res, { id: komentarId });
});

/* Konfigurasi notifikasi: hanya ketua/wakil (izin `notifikasi`). */
router.post('/notifikasi', butuhIzin('notifikasi'), async function (req, res) {
    const hasil = validasiNotifikasi(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    ok(res, await db.createNotifikasi(hasil.data, kelasId(req)), 201);
});

router.patch('/notifikasi/:id', butuhIzin('notifikasi'), async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID notifikasi tidak valid.');
    }

    const hasil = validasiNotifikasi(req.body || {});

    if (hasil.pesan) {
        return fail(res, 400, 'invalid_body', hasil.pesan);
    }

    const notif = await db.updateNotifikasi(id, hasil.data, kelasId(req));

    if (!notif) {
        return fail(res, 404, 'notif_not_found', 'Notifikasi tidak ditemukan.');
    }

    ok(res, notif);
});

router.delete('/notifikasi/:id', butuhIzin('notifikasi'), async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID notifikasi tidak valid.');
    }

    const terhapus = await db.deleteNotifikasi(id, kelasId(req));

    if (!terhapus) {
        return fail(res, 404, 'notif_not_found', 'Notifikasi tidak ditemukan.');
    }

    ok(res, { id: id, dihapus: true });
});

/* --------------------------------------------------------------------------
   Anggota kelas
   -------------------------------------------------------------------------- */
router.get('/anggota', butuhLogin, butuhKelas, async function (req, res) {
    const daftar = await db.listAnggota(kelasId(req));
    const sesi = req.session.user;
    const bolehAtur = peranKelas.boleh(sesi.peran, 'jabatan');

    /* Pilihan jabatan yang boleh diberikan pelaku (setara atau di bawahnya). */
    const peranTersedia = peranKelas.daftar().filter(function (item) {
        return peranKelas.bolehMemberiJabatan(sesi.peran, item.kode);
    });

    ok(res, daftar.map(function (anggota) {
        const bisaDiubah = bolehAtur &&
            Number(anggota.id) !== Number(sesi.id) &&
            peranKelas.bolehUbahJabatan(sesi.peran, anggota.peran);

        return Object.assign({}, anggota, {
            bisaDiubah: bisaDiubah,
            peranTersedia: bisaDiubah ? peranTersedia : []
        });
    }));
});

/* Ganti jabatan anggota lain — khusus ketua & wakil (izin `jabatan`).
   Jabatan sendiri tidak bisa diubah, jabatan target tidak boleh lebih tinggi
   dari pelaku, dan jabatan baru tidak boleh lebih tinggi dari jabatan pelaku. */
router.patch('/anggota/:id/peran', butuhIzin('jabatan'), async function (req, res) {
    const id = ambilId(req);

    if (!id) {
        return fail(res, 400, 'invalid_id', 'ID anggota tidak valid.');
    }

    const body = req.body || {};
    const peranBaru = typeof body.peran === 'string'
        ? body.peran.trim().slice(0, 40)
        : '';

    if (!peranKelas.ada(peranBaru)) {
        return fail(res, 400, 'invalid_peran', 'Jabatan tidak dikenal.');
    }

    const pelaku = req.session.user;

    if (Number(pelaku.id) === id) {
        return fail(
            res,
            400,
            'tidak_bisa_diri_sendiri',
            'Anda tidak dapat mengubah jabatan sendiri.'
        );
    }

    const target = await db.getAnggotaKelas(kelasId(req), id);

    if (!target) {
        return fail(res, 404, 'user_not_found', 'Anggota tidak ditemukan di kelas ini.');
    }

    if (!peranKelas.bolehUbahJabatan(pelaku.peran, target.peran)) {
        return fail(
            res,
            403,
            'akses_ditolak',
            'Anda tidak dapat mengubah jabatan anggota dengan jabatan lebih tinggi.'
        );
    }

    if (!peranKelas.bolehMemberiJabatan(pelaku.peran, peranBaru)) {
        return fail(
            res,
            403,
            'akses_ditolak',
            'Anda tidak dapat memberikan jabatan yang lebih tinggi dari jabatan Anda.'
        );
    }

    if (peranKelas.normalisasi(target.peran) === peranBaru) {
        return ok(res, {
            id: id,
            peran: peranBaru,
            jabatan: peranKelas.label(peranBaru),
            izin: peranKelas.izin(peranBaru),
            berubah: false
        });
    }

    const diperbarui = await db.setPeranAnggota(kelasId(req), id, peranBaru);

    if (!diperbarui) {
        return fail(res, 404, 'user_not_found', 'Anggota tidak ditemukan di kelas ini.');
    }

    ok(res, {
        id: id,
        username: diperbarui.username,
        peran: peranBaru,
        jabatan: peranKelas.label(peranBaru),
        izin: peranKelas.izin(peranBaru),
        berubah: true
    });
});

/* --------------------------------------------------------------------------
   Profil
   -------------------------------------------------------------------------- */
const PROFIL_FIELDS = [
    'namaPanggilan',
    'namaLengkap',
    'kelas',
    'ulangTahun',
    'hobi',
    'sekolah',
    'bio',
    'foto'
];

/* Field yang hanya boleh diubah oleh sistem (bukan lewat form profil). */
const PROFIL_TERKUNCI = ['id', 'username', 'peran', 'jabatan'];

router.get('/profil', butuhLogin, async function (req, res) {
    const profil = await db.getProfil(userId(req), kelasId(req));

    if (!profil) {
        return fail(res, 404, 'user_not_found', 'Profil tidak ditemukan.');
    }

    ok(res, profil);
});

/* Unggah / ganti foto profil. Field multipart: `foto`. */
router.post('/profil/foto', butuhLogin, terimaFoto, async function (req, res) {
    if (!req.file) {
        return fail(res, 400, 'foto_kosong', 'Pilih foto terlebih dahulu.');
    }

    const pathFoto = 'uploads/avatars/' + req.file.filename;

    try {
        const sebelum = await db.getProfil(userId(req), kelasId(req));
        const profil = await db.updateProfil(userId(req), { foto: pathFoto }, kelasId(req));

        if (!profil) {
            await fs.promises.unlink(req.file.path).catch(function () { /* abaikan */ });
            return fail(res, 404, 'user_not_found', 'Profil tidak ditemukan.');
        }

        if (sebelum && sebelum.foto !== pathFoto) {
            hapusFotoLama(sebelum.foto);
        }

        ok(res, { foto: pathFoto, profil: profil });
    } catch (error) {
        /* Jangan tinggalkan file yatim kalau penyimpanan ke database gagal. */
        await fs.promises.unlink(req.file.path).catch(function () { /* abaikan */ });
        throw error;
    }
});

router.patch('/profil', butuhLogin, async function (req, res) {
    const body = req.body || {};
    const data = {};
    const updated = [];

    for (const field of PROFIL_TERKUNCI) {
        if (Object.prototype.hasOwnProperty.call(body, field)) {
            return fail(
                res,
                400,
                'field_terkunci',
                'Field ' + field + ' adalah bagian dari hierarki kelas dan tidak dapat diubah dari profil.'
            );
        }
    }

    for (const field of PROFIL_FIELDS) {
        if (!Object.prototype.hasOwnProperty.call(body, field)) continue;

        if (typeof body[field] !== 'string') {
            return fail(res, 400, 'invalid_field', 'Field ' + field + ' harus berupa teks.');
        }

        data[field] = body[field].slice(0, 500);
        updated.push(field);
    }

    if (updated.length === 0) {
        return fail(res, 400, 'no_field', 'Tidak ada field profil yang dikirim.');
    }

    const profil = await db.updateProfil(userId(req), data, kelasId(req));

    if (!profil) {
        return fail(res, 404, 'user_not_found', 'Profil tidak ditemukan.');
    }

    ok(res, { updated: updated, profil: profil });
});

/* --------------------------------------------------------------------------
   Autentikasi
   -------------------------------------------------------------------------- */
router.get('/auth/me', function (req, res) {
    if (!req.session.user) {
        return fail(res, 401, 'belum_login', 'Belum ada sesi login.');
    }

    ok(res, req.session.user);
});

router.post(['/auth/register', '/auth/signup'], async function (req, res) {
    const body = req.body || {};

    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const namaLengkap = typeof body.nama === 'string'
        ? body.nama.trim()
        : (typeof body.namaLengkap === 'string' ? body.namaLengkap.trim() : '');
    const kodeKelas = typeof body.kodeKelas === 'string'
        ? body.kodeKelas.trim().toUpperCase().slice(0, 20)
        : '';

    if (!username || !password) {
        return fail(res, 400, 'invalid_body', 'Username dan password wajib diisi.');
    }

    if (username.length < 3 || username.length > 50) {
        return fail(res, 400, 'invalid_username', 'Username minimal 3 dan maksimal 50 karakter.');
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
        return fail(
            res,
            400,
            'invalid_username_format',
            'Username hanya boleh berisi huruf, angka, titik, strip, atau garis bawah.'
        );
    }

    if (password.length < 6) {
        return fail(res, 400, 'password_terlalu_pendek', 'Password minimal 6 karakter.');
    }

    /* Validasi kode undangan sebelum akun dibuat, supaya tidak ada akun
       setengah jadi ketika kodenya salah. */
    if (kodeKelas) {
        const kelasUndangan = await db.getKelasByKode(kodeKelas);

        if (!kelasUndangan) {
            return fail(
                res,
                404,
                'kode_kelas_tidak_valid',
                'Kode kelas tidak ditemukan. Kosongkan kolom kode untuk mendaftar tanpa kelas.'
            );
        }
    }

    const sudahAda = await db.cariUserByUsername(username);
    if (sudahAda) {
        return fail(res, 409, 'username_terdaftar', 'Username sudah terdaftar. Silakan gunakan username lain.');
    }

    const hash = await bcrypt.hash(password, 10);
    const namaPanggilan = namaLengkap ? namaLengkap.split(' ')[0].slice(0, 80) : username;

    const userBaru = await db.createUser({
        username: username,
        passwordHash: hash,
        namaLengkap: namaLengkap || username,
        namaPanggilan: namaPanggilan
    });

    if (kodeKelas) {
        await db.gabungKelas(kodeKelas, userBaru.id);
    }

    const konteks = await db.konteksKelas(userBaru.id, 0);

    req.session.user = {
        id: userBaru.id,
        username: userBaru.username,
        nama: userBaru.nama_panggilan,
        namaLengkap: userBaru.nama_lengkap
    };

    aturKelasSesi(req, konteks.aktif);

    ok(res, req.session.user, 201);
});

router.post('/auth/login', async function (req, res) {
    const body = req.body || {};

    if (typeof body.username !== 'string' || typeof body.password !== 'string') {
        return fail(res, 400, 'invalid_body', 'username dan password wajib diisi.');
    }

    const username = body.username.trim().slice(0, 50);
    const password = body.password.slice(0, 200);

    if (!username || !password) {
        return fail(res, 400, 'invalid_body', 'username dan password wajib diisi.');
    }

    const user = await db.cariUserByUsername(username);
    const cocok = user ? await bcrypt.compare(password, user.password_hash) : false;

    if (!cocok) {
        return fail(res, 401, 'kredensial_salah', 'Username atau password salah.');
    }

    const konteks = await db.konteksKelas(user.id, 0);

    req.session.user = {
        id: user.id,
        username: user.username,
        nama: user.nama_panggilan,
        namaLengkap: user.nama_lengkap
    };

    aturKelasSesi(req, konteks.aktif);

    ok(res, req.session.user);
});

router.post('/auth/logout', function (req, res) {
    if (!req.session) {
        return ok(res, { loggedOut: true });
    }

    req.session.destroy(function (error) {
        if (error) {
            return fail(res, 500, 'logout_gagal', 'Sesi gagal diakhiri.');
        }

        res.clearCookie('claspace.sid');
        ok(res, { loggedOut: true });
    });
});

/* --------------------------------------------------------------------------
   Fallback khusus /api
   -------------------------------------------------------------------------- */
router.use(function (req, res) {
    fail(res, 404, 'endpoint_not_found', 'Endpoint API tidak ditemukan: ' + req.method + ' ' + req.originalUrl);
});

module.exports = router;
