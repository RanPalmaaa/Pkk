/* ==========================================================================
   SEED DATA
   --------------------------------------------------------------------------
   Data awal untuk tahap persiapan backend. Isinya sengaja dibuat sama dengan
   data statis yang selama ini ada di public/js/main.js dan public/index.html,
   supaya tampilan tidak berubah saat data mulai diambil dari API.

   Nanti, saat database asli dipakai:
   - file ini bisa dijadikan acuan skema (bentuk data),
   - atau dipakai sebagai data demo/seed untuk pengembangan.
   ========================================================================== */

const kategoriContoh = [
    { slug: 'bahasa', nama: 'Bahasa' },
    { slug: 'kejurusan', nama: 'Kejurusan' }
];

const mapelContoh = [
    { slug: 'agama-islam', nama: 'Agama - Islam', guru: 'Bu Aminah (contoh)', jam: '1 - 2', hari: 'Senin' },
    { slug: 'sejarah', nama: 'Sejarah', guru: 'Bu Ratna (contoh)', jam: '3 - 4', hari: 'Senin' },
    { slug: 'pendidikan-pancasila', nama: 'Pendidikan Pancasila', guru: 'Pak Hendra (contoh)', jam: '5 - 6', hari: 'Senin' },
    { slug: 'matematika', nama: 'Matematika', guru: 'Bu Sari (contoh)', jam: '7 - 8', hari: 'Selasa' },
    { slug: 'pjok', nama: 'PJOK', guru: 'Pak Dedi (contoh)', jam: '9 - 10', hari: 'Kamis' },
    { slug: 'kewirausahaan', nama: 'Kewirausahaan', guru: 'Bu Lestari (contoh)', jam: '1 - 2', hari: 'Rabu' },
    { slug: 'ui-ux-designer', nama: 'UI/UX Designer', guru: 'Pak Arif (contoh)', jam: '3 - 4', hari: 'Rabu' },
    { slug: 'bahasa-indonesia', nama: 'Bahasa Indonesia', guru: 'Bu Wulan (contoh)', jam: '5 - 6', hari: 'Rabu', kategori: 'bahasa' },
    { slug: 'bahasa-inggris', nama: 'Bahasa Inggris', guru: 'Bu Nia (contoh)', jam: '7 - 8', hari: 'Kamis', kategori: 'bahasa' },
    { slug: 'bahasa-jepang', nama: 'Bahasa Jepang', guru: 'Bu Yuki (contoh)', jam: '9 - 10', hari: 'Kamis', kategori: 'bahasa' },
    { slug: 'bahasa-mandarin', nama: 'Bahasa Mandarin', guru: 'Bu Mei (contoh)', jam: '1 - 2', hari: 'Jumat', kategori: 'bahasa' },
    { slug: 'pkk', nama: 'PKK', guru: 'Pak Rudi (contoh)', jam: '3 - 4', hari: 'Jumat', kategori: 'kejurusan' },
    { slug: 'pemrograman-perangkat-bergerak', nama: 'Pemrograman Perangkat Bergerak', guru: 'Pak Fajar (contoh)', jam: '5 - 6', hari: 'Jumat', kategori: 'kejurusan' },
    { slug: 'pemrograman-dekstop', nama: 'Pemrograman Dekstop', guru: 'Pak Iqbal (contoh)', jam: '7 - 8', hari: 'Selasa', kategori: 'kejurusan' },
    { slug: 'pemrograman-web', nama: 'Pemrograman Web', guru: 'Bu Citra (contoh)', jam: '9 - 10', hari: 'Selasa', kategori: 'kejurusan' },
    { slug: 'keahlian-kecerdasan-ai', nama: 'Keahlian Kecerdasan AI', guru: 'Pak Bima (contoh)', jam: '1 - 2', hari: 'Rabu', kategori: 'kejurusan' }
];

const mapel = mapelContoh.map(function (item, index) {
    return {
        id: 'mapel-' + (index + 1),
        slug: item.slug,
        nama: item.nama,
        guru: item.guru,
        jam: item.jam,
        hari: item.hari,
        kategori: item.kategori || null,
        tugas: [
            {
                id: 'tugas-' + (index + 1) + '-1',
                judul: 'Tugas 1 - ' + item.nama + ' (placeholder)',
                deadline: null,
                status: 'belum'
            },
            {
                id: 'tugas-' + (index + 1) + '-2',
                judul: 'Tugas 2 - ' + item.nama + ' (placeholder)',
                deadline: null,
                status: 'belum'
            }
        ]
    };
});

module.exports = {
    meta: {
        app: 'ClasSpace',
        versi: '0.2.0-backend-prep',
        dibuat: '2026-11-19'
    },

    /* Data profil pemilik akun (halaman Akun). */
    pengguna: {
        id: 'user-1',
        namaPanggilan: 'Random41',
        namaLengkap: 'GreyRandom41',
        kelas: 'XI RPL 2',
        ulangTahun: '24 Jan 2010',
        hobi: 'Baca',
        sekolah: 'SMK Telekomunikasi Telesandi',
        peran: 'ketua',
        bio: 'Pelajar XI RPL 2 di SMK Telekomunikasi Telesandi. Tertarik pada pengembangan web, desain UI/UX, dan kecerdasan buatan. Suka membaca dan mengerjakan proyek kecil di waktu luang.',
        foto: 'assets/img/ex2.png'
    },

    /* Ringkasan untuk halaman Beranda (belum dipakai di UI, sudah disiapkan). */
    beranda: {
        hero: {
            judul: 'ClasSpace',
            subjudul: 'Space for you, and your Class'
        },
        ringkasan: {
            jumlahMapel: mapel.length,
            jumlahTugas: mapel.reduce(function (total, item) {
                return total + item.tugas.length;
            }, 0),
            notifikasiBelumDibaca: 4
        }
    },

    /* Jadwal pelajaran (dipakai public/js/main.js untuk menggambar tabel). */
    jadwal: {
        hari: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'],
        jumlahJam: 10,
        items: [
            { id: 'jadwal-1', nama: 'Agama', hari: 'Senin', mulai: 1, panjang: 4 },
            { id: 'jadwal-2', nama: 'Bahasa Inggris', hari: 'Senin', mulai: 5, panjang: 4 },
            { id: 'jadwal-3', nama: 'aaa', hari: 'Selasa', mulai: 4, panjang: 3 }
        ]
    },

    /* Daftar mata pelajaran + tugasnya (halaman Tugas). */
    mapel: mapel,

    /* Kategori mata pelajaran (dropdown di halaman Tugas). */
    kategori: kategoriContoh,

    /* Notifikasi (halaman Notifikasi). */
    notifikasi: [
        {
            id: 'notif-1',
            kategori: 'Tugas',
            judul: 'Tugas Matematika: Persamaan Kuadrat',
            waktu: 'Hari ini, 08.30',
            pengirim: 'Bu Sari (Matematika)',
            isi: 'Kerjakan latihan halaman 45 nomor 1 sampai 10. Tulis langkah pengerjaannya, bukan hanya jawaban akhir. Kumpulkan paling lambat Jumat, 20 November 2026 melalui ketua kelas.',
            dibaca: false
        },
        {
            id: 'notif-2',
            kategori: 'Jadwal',
            judul: 'Perubahan jadwal PJOK',
            waktu: 'Kemarin, 16.10',
            pengirim: 'Pak Dedi (PJOK)',
            isi: 'Jam PJOK hari Kamis dipindah ke jam ke-7 dan ke-8 karena lapangan dipakai kegiatan lain. Silakan bawa pakaian olahraga seperti biasa.',
            dibaca: false
        },
        {
            id: 'notif-3',
            kategori: 'Nilai',
            judul: 'Nilai Sejarah sudah keluar',
            waktu: '15 Nov 2026, 10.05',
            pengirim: 'Bu Ratna (Sejarah)',
            isi: 'Nilai ulangan bab Kerajaan Nusantara sudah bisa dilihat. Jika ada nilai yang tidak sesuai, hubungi Bu Ratna paling lambat akhir minggu ini.',
            dibaca: false
        },
        {
            id: 'notif-4',
            kategori: 'Pengumuman',
            judul: 'Class meeting minggu depan',
            waktu: '14 Nov 2026, 07.45',
            pengirim: 'OSIS',
            isi: 'Class meeting akan dilaksanakan Senin sampai Rabu minggu depan. Setiap kelas wajib mengirim satu tim untuk futsal dan satu tim untuk estafet. Pendaftaran melalui ketua kelas.',
            dibaca: false
        }
    ]
};
