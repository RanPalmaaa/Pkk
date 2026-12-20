/* ==========================================================================
   HIERARKI KELAS
   --------------------------------------------------------------------------
   Satu sumber kebenaran untuk peran (jabatan) pengguna dan hak aksesnya.
   Peran disimpan per kelas di kolom `kelas_anggota.peran`; label jabatan di
   profil selalu diturunkan dari peran ini, sehingga tidak bisa diubah lewat
   form profil. Satu pengguna bisa punya peran berbeda di kelas berbeda.

   Peran yang tersedia saat ini:
     ketua            -> Ketua Kelas        (mapel, jadwal, notifikasi, jabatan, tugas)
     wakil            -> Wakil Ketua Kelas  (mapel, jadwal, notifikasi, jabatan)
     penanggung_jawab -> Penanggung Jawab   (tambah tugas)
     bendahara        -> Bendahara          (placeholder, belum ada hak khusus)
     siswa            -> Siswa              (tanpa hak khusus)

   Hak akses (izin) dipakai middleware `butuhIzin()` di src/routes/api.js:
   `mapel`, `jadwal`, `notifikasi` untuk konfigurasi, `tugas` untuk menambah
   tugas (ketua & penanggung jawab), dan `jabatan` untuk mengganti jabatan
   anggota lain (ketua & wakil).

   Penggantian jabatan dibatasi hierarki (lihat `bolehUbahJabatan` dan
   `bolehMemberiJabatan`): tidak bisa mengubah anggota yang jabatannya lebih
   tinggi, dan tidak bisa memberikan jabatan yang lebih tinggi dari jabatan
   sendiri.
   ========================================================================== */

const PERAN = {
    ketua: {
        label: 'Ketua Kelas',
        izin: ['mapel', 'jadwal', 'notifikasi', 'jabatan', 'tugas']
    },
    wakil: {
        label: 'Wakil Ketua Kelas',
        izin: ['mapel', 'jadwal', 'notifikasi', 'jabatan']
    },
    penanggung_jawab: {
        label: 'Penanggung Jawab',
        izin: ['tugas']
    },
    bendahara: {
        label: 'Bendahara',
        izin: []
    },
    siswa: {
        label: 'Siswa',
        izin: []
    }
};

/* Urutan tampilan: dari jabatan tertinggi ke umum. */
const URUTAN = ['ketua', 'wakil', 'penanggung_jawab', 'bendahara', 'siswa'];

function normalisasi(nilai) {
    return Object.prototype.hasOwnProperty.call(PERAN, nilai) ? nilai : 'siswa';
}

/* Apakah kode peran dikenal? Berbeda dari `normalisasi` yang diam-diam
   mengubah nilai asing menjadi `siswa`. */
function ada(nilai) {
    return Object.prototype.hasOwnProperty.call(PERAN, nilai);
}

/* Peringkat jabatan: makin kecil makin tinggi (ketua = 0). */
function peringkat(nilai) {
    const index = URUTAN.indexOf(normalisasi(nilai));
    return index === -1 ? URUTAN.length : index;
}

/* Boleh mengubah jabatan anggota ini? Jabatan pelaku harus setara atau
   lebih tinggi dari jabatan target. */
function bolehUbahJabatan(pelaku, target) {
    return peringkat(pelaku) <= peringkat(target);
}

/* Boleh memberikan jabatan baru? Hanya jabatan setara atau di bawah pelaku. */
function bolehMemberiJabatan(pelaku, baru) {
    return peringkat(baru) >= peringkat(pelaku);
}

function label(nilai) {
    return PERAN[normalisasi(nilai)].label;
}

function izin(nilai) {
    return PERAN[normalisasi(nilai)].izin.slice();
}

function boleh(nilai, aksi) {
    return izin(nilai).indexOf(aksi) !== -1;
}

function daftar() {
    return URUTAN.map(function (kode) {
        return {
            kode: kode,
            label: PERAN[kode].label,
            izin: PERAN[kode].izin.slice()
        };
    });
}

module.exports = {
    PERAN,
    normalisasi,
    ada,
    peringkat,
    bolehUbahJabatan,
    bolehMemberiJabatan,
    label,
    izin,
    boleh,
    daftar
};
