// Deez
const btnHNav = document.querySelectorAll('[data-btn="headerNav"]');
const panels = document.querySelectorAll('[data-panel="panel"]');
const logo = document.getElementById('logo');

/* Halaman yang dibuka pertama kali saat aplikasi dimuat. */
const HALAMAN_AWAL = 'berandaId';

function openTab(id, opsi) {
    const adaPanel = Array.prototype.some.call(panels, function (panel) {
        return panel.id == id;
    });

    if (!adaPanel) id = HALAMAN_AWAL;

    panels.forEach(function (panel){
        panel.classList.toggle('active', panel.id == id);
    });

    btnHNav.forEach(function (btn){
        btn.classList.toggle('tabbed', btn.dataset.target == id);
    });

    /* Simpan halaman aktif di URL (#berandaId, #tugasId, ...) supaya
       bisa di-refresh / dibagikan tanpa kehilangan posisi. */
    if (!opsi || !opsi.diam) {
        try {
            history.replaceState(null, '', '#' + id);
        } catch (error) {
            /* file:// di beberapa browser membatasi history; abaikan. */
        }
    }
};

btnHNav.forEach(function (btn){
    btn.addEventListener('click', function (){
        openTab(btn.dataset.target);
    });
});

logo.addEventListener('click', function (){
    openTab('berandaId');
});

window.addEventListener('hashchange', function () {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) openTab(id, { diam: true });
});

/* Buka halaman dari URL, atau Beranda kalau tidak ada / tidak valid. */
function bukaTabAwal() {
    const dariHash = decodeURIComponent(window.location.hash.slice(1));
    openTab(dariHash || HALAMAN_AWAL, { diam: true });
}

const dropButtons = document.querySelectorAll('[data-btn="dropBtn"]');

    dropButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            const target = document.getElementById(btn.dataset.target);
            const isOpen = target.classList.toggle('dropped');
        btn.setAttribute('aria-expanded', isOpen);
        });
    });


/* ==========================================================================
   JADWAL
   Data awal (cadangan) dipakai saat server API tidak tersedia.
   Struktur data mengikuti endpoint GET /api/jadwal.
   ========================================================================== */
const jadwal = document.getElementById('jadwalTableId');

let jadwalData = {
    hari: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'],
    jumlahJam: 10,
    items: [
        { nama: 'Agama', hari: 'Senin', mulai: 1, panjang: 4 },
        { nama: 'Bahasa Inggris', hari: 'Senin', mulai: 5, panjang: 4 },
        { nama: 'aaa', hari: 'Selasa', mulai: 4, panjang: 3 }
    ]
};

function createCell(className, text, column, row){
    const div = document.createElement('div');
    div.className = className;
    div.textContent =text;
    div.style.gridColumn = column;
    div.style.gridRow = row;
    return div;
}

function render(data){
    const jadwalAktif = data || jadwalData;
    const daftarHari = jadwalAktif.hari || [];
    const daftarMatPel = jadwalAktif.items || [];
    const jumlahJam = jadwalAktif.jumlahJam || 10;

    jadwal.innerHTML = '';

    // Hari
    jadwal.append(createCell('jadwalTable__hari', 'Jam', 1, 1))
    daftarHari.forEach(function(hari, i){
        jadwal.append(createCell('jadwalTable__hari', hari, i + 2, 1));
    });

    for (let p = 1; p <= jumlahJam; p++){
        jadwal.append(createCell('jadwalTable__jam', p, 1, p +1))
    }

    daftarMatPel.forEach(function (matPel){
        const column = daftarHari.indexOf(matPel.hari) + 2;

        /* Lewati data yang harinya tidak dikenal supaya tidak menumpuk
           di kolom pertama. */
        if (column < 2) return;

        const row = `${matPel.mulai + 1} / span ${matPel.panjang}`;
        jadwal.append(createCell('jadwalMatpel', matPel.nama, column, row));
    })
}

/* ==========================================================================
   NOTIFIKASI
   Struktur data mengikuti endpoint GET /api/notifikasi.
   ========================================================================== */
let notifData = [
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
];

const notifListEl = document.getElementById('notifList');
const notifDetailEl = document.getElementById('notifDetail');
const notifTemplate = document.getElementById('notif-template');

function tandaiSudahDibaca(data) {
    if (data.dibaca) return;
    data.dibaca = true;

    /* Kirim ke server kalau sedang mode dinamis; kalau gagal, state lokal
       tetap dianggap sudah dibaca sampai halaman di-refresh. */
    if (window.ClasSpaceAPI && data.id) {
        window.ClasSpaceAPI
            .patch('/notifikasi/' + encodeURIComponent(data.id) + '/read')
            .catch(function () { /* mode statis / offline: abaikan */ });
    }
}

/* ==========================================================================
   KOMENTAR NOTIFIKASI
   --------------------------------------------------------------------------
   Komentar dimuat dari GET /api/notifikasi/:id/komentar dan dikirim lewat
   POST /api/notifikasi/:id/komentar. Tiap komentar menampilkan foto profil
   dan username penulisnya. Saat mode statis, bagian komentar tetap tampil
   dengan keterangan bahwa komentar butuh server.
   ========================================================================== */
const KOMENTAR_MAKS = 1000;
let nomorPermintaanKomentar = 0;
let sesiAktif = null;

function peranModeratorKomentar() {
    const peran = sesiAktif && sesiAktif.peran;

    return peran === 'ketua' || peran === 'wakil';
}

function bisaHapusKomentar(komentar) {
    if (!sesiAktif || !komentar || !komentar.user) return false;

    return Number(komentar.user.id) === Number(sesiAktif.id) ||
        peranModeratorKomentar();
}

function buatTeksKomentar(kelas, teks) {
    const node = document.createElement('p');

    node.className = kelas;
    node.textContent = teks;

    return node;
}

function buatAvatarKomentar(user) {
    const bingkai = document.createElement('span');
    const gambar = document.createElement('img');
    const nama = (user && (user.nama || user.username)) || 'Anggota';

    bingkai.className = 'notifKomentar__avatar';
    gambar.src = (user && user.foto) ? user.foto : 'assets/img/ex2.png';
    gambar.alt = 'Foto profil ' + nama;
    gambar.loading = 'lazy';

    gambar.addEventListener('error', function () {
        if (gambar.getAttribute('src') !== 'assets/img/ex2.png') {
            gambar.src = 'assets/img/ex2.png';
        }
    });

    bingkai.append(gambar);

    return bingkai;
}

function buatItemKomentar(komentar, refs) {
    const user = (komentar && komentar.user) || {};
    const item = document.createElement('article');
    const isi = document.createElement('div');
    const kepala = document.createElement('div');
    const nama = document.createElement('strong');
    const waktu = document.createElement('span');
    const teks = document.createElement('p');

    item.className = 'notifKomentar__item';
    isi.className = 'notifKomentar__isi';
    kepala.className = 'notifKomentar__kepala';
    nama.className = 'notifKomentar__nama';
    waktu.className = 'notifKomentar__waktu';
    teks.className = 'notifKomentar__teks';

    nama.textContent = '@' + (user.username || 'anggota');
    if (user.nama) nama.title = user.nama;
    waktu.textContent = komentar.waktu || '';
    teks.textContent = komentar.isi || '';

    kepala.append(nama, waktu);

    if (bisaHapusKomentar(komentar)) {
        const hapus = document.createElement('button');

        hapus.type = 'button';
        hapus.className = 'notifKomentar__hapus';
        hapus.textContent = 'Hapus';
        hapus.title = 'Hapus komentar';
        hapus.setAttribute('aria-label', 'Hapus komentar dari @' + (user.username || 'anggota'));
        hapus.addEventListener('click', function () {
            hapusKomentar(komentar, refs, hapus);
        });

        kepala.append(hapus);
    }

    isi.append(kepala, teks);
    item.append(buatAvatarKomentar(user), isi);

    return item;
}

function buatBagianKomentar(data) {
    const bagian = document.createElement('div');
    const judul = document.createElement('h2');
    const jumlah = document.createElement('span');
    const daftar = document.createElement('div');
    const form = document.createElement('form');
    const label = document.createElement('label');
    const input = document.createElement('textarea');
    const kirim = document.createElement('button');
    const status = document.createElement('p');

    bagian.className = 'notifDetail__komentar';
    judul.className = 'notifKomentar__judul';
    jumlah.className = 'notifKomentar__jumlah';
    daftar.className = 'notifKomentar__daftar';
    form.className = 'notifKomentar__form';
    label.className = 'notifKomentar__label';
    input.className = 'notifKomentar__input';
    kirim.className = 'notifKomentar__kirim';
    status.className = 'notifKomentar__status';

    jumlah.textContent = '0';
    judul.append('Komentar ', jumlah);

    label.textContent = 'Tulis komentar';
    label.htmlFor = 'inputKomentar';
    input.id = 'inputKomentar';
    input.rows = 2;
    input.maxLength = KOMENTAR_MAKS;
    input.placeholder = 'Tulis komentar untuk notifikasi ini...';

    kirim.type = 'submit';
    kirim.textContent = 'Kirim';

    status.hidden = true;
    status.setAttribute('role', 'status');
    form.hidden = true;
    form.append(label, input, kirim);

    daftar.append(buatTeksKomentar('notifKomentar__kosong', 'Memuat komentar...'));
    bagian.append(judul, daftar, form, status);

    const refs = {
        bagian: bagian,
        data: data,
        daftar: daftar,
        form: form,
        input: input,
        kirim: kirim,
        status: status,
        jumlah: jumlah
    };

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        kirimKomentar(data, refs);
    });

    return refs;
}

function tampilkanStatusKomentar(refs, pesan, gagal) {
    refs.status.textContent = pesan;
    refs.status.hidden = false;
    refs.status.classList.toggle('notifKomentar__status--error', Boolean(gagal));
}

function renderKomentar(refs, daftar) {
    refs.daftar.replaceChildren();
    refs.jumlah.textContent = String(daftar.length);
    refs.form.hidden = false;

    if (!daftar.length) {
        refs.daftar.append(buatTeksKomentar(
            'notifKomentar__kosong',
            'Belum ada komentar. Jadilah yang pertama berkomentar.'
        ));
        return;
    }

    daftar.forEach(function (komentar) {
        refs.daftar.append(buatItemKomentar(komentar, refs));
    });
}

async function hapusKomentar(komentar, refs, tombol) {
    if (!window.ClasSpaceAPI || !refs || !refs.data || !refs.data.id || tombol.disabled) return;

    if (!window.confirm('Hapus komentar ini?')) return;

    tombol.disabled = true;
    tombol.textContent = 'Menghapus...';
    refs.status.hidden = true;

    try {
        await window.ClasSpaceAPI.del(
            '/notifikasi/' + encodeURIComponent(refs.data.id) +
            '/komentar/' + encodeURIComponent(komentar.id)
        );

        if (!document.contains(refs.bagian)) return;

        const item = tombol.closest('.notifKomentar__item');
        if (item) item.remove();

        const sisa = refs.daftar.querySelectorAll('.notifKomentar__item').length;
        refs.jumlah.textContent = String(sisa);

        if (!sisa) {
            refs.daftar.append(buatTeksKomentar(
                'notifKomentar__kosong',
                'Belum ada komentar. Jadilah yang pertama berkomentar.'
            ));
        }

        tampilkanStatusKomentar(refs, 'Komentar dihapus.', false);
    } catch (error) {
        if (!document.contains(refs.bagian)) return;

        tampilkanStatusKomentar(refs, error.message || 'Komentar gagal dihapus.', true);
        tombol.disabled = false;
        tombol.textContent = 'Hapus';
    }
}

async function muatKomentar(data, refs) {
    const nomor = ++nomorPermintaanKomentar;
    const dinamis = document.body.dataset.mode === 'dinamis' && window.ClasSpaceAPI;

    if (!dinamis || !data.id) {
        refs.daftar.replaceChildren(buatTeksKomentar(
            'notifKomentar__kosong',
            'Komentar hanya tersedia saat terhubung ke server.'
        ));
        return;
    }

    try {
        const daftar = await window.ClasSpaceAPI.get(
            '/notifikasi/' + encodeURIComponent(data.id) + '/komentar'
        );

        if (nomor !== nomorPermintaanKomentar) return;

        renderKomentar(refs, Array.isArray(daftar) ? daftar : []);
    } catch (error) {
        if (nomor !== nomorPermintaanKomentar) return;

        refs.daftar.replaceChildren(buatTeksKomentar(
            'notifKomentar__kosong',
            'Komentar gagal dimuat.'
        ));
        tampilkanStatusKomentar(refs, error.message || 'Komentar gagal dimuat.', true);
    }
}

async function kirimKomentar(data, refs) {
    if (!window.ClasSpaceAPI || refs.kirim.disabled) return;

    const isi = refs.input.value.trim();

    if (!isi) {
        tampilkanStatusKomentar(refs, 'Tulis komentar terlebih dahulu.', true);
        refs.input.focus();
        return;
    }

    if (isi.length > KOMENTAR_MAKS) {
        tampilkanStatusKomentar(
            refs,
            'Komentar maksimal ' + KOMENTAR_MAKS + ' karakter.',
            true
        );
        return;
    }

    refs.kirim.disabled = true;
    refs.kirim.textContent = 'Mengirim...';
    refs.status.hidden = true;

    try {
        const komentar = await window.ClasSpaceAPI.post(
            '/notifikasi/' + encodeURIComponent(data.id) + '/komentar',
            { isi: isi }
        );

        if (!document.contains(refs.bagian)) return;

        refs.input.value = '';

        const kosong = refs.daftar.querySelector('.notifKomentar__kosong');
        if (kosong) refs.daftar.replaceChildren();

        if (komentar) refs.daftar.append(buatItemKomentar(komentar, refs));

        refs.jumlah.textContent = String(
            refs.daftar.querySelectorAll('.notifKomentar__item').length
        );
        tampilkanStatusKomentar(refs, 'Komentar terkirim.', false);
    } catch (error) {
        if (!document.contains(refs.bagian)) return;
        tampilkanStatusKomentar(
            refs,
            error.message || 'Komentar gagal dikirim.',
            true
        );
    } finally {
        refs.kirim.disabled = false;
        refs.kirim.textContent = 'Kirim';
    }
}

function selectNotif(data, item) {
    notifListEl.querySelectorAll('.notif__item.active').forEach(function (el) {
        el.classList.remove('active');
    });
    item.classList.add('active');
    item.classList.add('viewed');

    tandaiSudahDibaca(data);

    notifDetailEl.replaceChildren();

    const head = document.createElement('div');
    head.className = 'notifDetail__head';

    const badge = document.createElement('span');
    badge.className = 'notifDetail__badge';
    badge.textContent = data.kategori;

    const title = document.createElement('h1');
    title.className = 'notifDetail__title';
    title.textContent = data.judul;

    const time = document.createElement('span');
    time.className = 'notifDetail__time';
    time.textContent = `${data.waktu} \u2022 ${data.pengirim}`;

    head.append(badge, title, time);

    const body = document.createElement('div');
    body.className = 'notifDetail__body';
    body.textContent = data.isi;

    const komentar = buatBagianKomentar(data);

    notifDetailEl.append(head, body, komentar.bagian);
    muatKomentar(data, komentar);
}

function renderNotif() {
    notifListEl.replaceChildren();
    notifDetailEl.replaceChildren();

    if (!notifData.length) {
        const kosong = document.createElement('li');
        kosong.className = 'list__item';
        kosong.textContent = 'Belum ada notifikasi.';
        notifListEl.append(kosong);

        const info = document.createElement('p');
        info.className = 'notifDetail__body';
        info.textContent = 'Belum ada notifikasi untuk ditampilkan.';
        notifDetailEl.append(info);
        return;
    }

    notifData.forEach(function (data, index) {
        const node = notifTemplate.content.cloneNode(true);
        const item = node.querySelector('.notif__item');

        if (data.id) item.dataset.id = data.id;
        if (data.dibaca) item.classList.add('viewed');

        node.querySelector('.notif__title').textContent = data.judul;
        node.querySelector('.notif__time').textContent = data.waktu;

        node.querySelector('.notif__btn').addEventListener('click', function () {
            selectNotif(data, item);
        });

        notifListEl.append(node);

        if (index === 0) {
            selectNotif(data, item);
        }
    });
}

/* ==========================================================================
   DROPDOWN SETTINGS
   ========================================================================== */
const settingsBtn = document.querySelector('[data-btn="settings"]');
const settingsDropdown = document.getElementById('settingsDropdown');

function setSettingsOpen(isOpen) {
    settingsDropdown.classList.toggle('open', isOpen);
    settingsBtn.setAttribute('aria-expanded', isOpen);
}

settingsBtn.addEventListener('click', function (event) {
    event.stopPropagation();
    setSettingsOpen(!settingsDropdown.classList.contains('open'));
});

settingsDropdown.addEventListener('click', function (event) {
    event.stopPropagation();
});

settingsDropdown.querySelectorAll('.settingsDropdown__item').forEach(function (item) {
    item.addEventListener('click', function () {
        setSettingsOpen(false);
    });
});

/* "Pengaturan Akun" membuka panel Akun, bukan halaman terpisah. */
const settingsAkun = document.getElementById('settingsAkun');
const settingsPreferensi = document.getElementById('settingsPreferensi');
const modalPreferensi = document.getElementById('modalPreferensi');
const tombolTema = modalPreferensi
    ? modalPreferensi.querySelectorAll('[data-tema]')
    : [];

if (settingsAkun) {
    settingsAkun.addEventListener('click', function () {
        openTab('accId');
    });
}

/* Preferensi tampilan: "biru" (default) dan "green". Nilai disimpan di
   localStorage dan diterapkan lewat atribut data-tema pada <html>. */
function temaSaatIni() {
    return document.documentElement.dataset.tema === 'green' ? 'green' : 'biru';
}

function tandaiTema(tema) {
    tombolTema.forEach(function (tombol) {
        tombol.setAttribute('aria-pressed', tombol.dataset.tema === tema ? 'true' : 'false');
    });
}

function terapkanTema(tema) {
    const pilihan = tema === 'green' ? 'green' : 'biru';

    if (pilihan === 'green') {
        document.documentElement.dataset.tema = 'green';
    } else {
        delete document.documentElement.dataset.tema;
    }

    try {
        localStorage.setItem('claspace.tema', pilihan);
    } catch (error) {
        /* localStorage diblokir: tema tetap berlaku untuk sesi ini. */
    }

    tandaiTema(pilihan);
}

function bukaModalPreferensi() {
    if (!modalPreferensi) return;

    tandaiTema(temaSaatIni());
    modalPreferensi.hidden = false;
    document.body.classList.add('modalTerbuka');
}

function tutupModalPreferensi() {
    if (!modalPreferensi || modalPreferensi.hidden) return;

    modalPreferensi.hidden = true;
    document.body.classList.remove('modalTerbuka');
}

if (settingsPreferensi) {
    settingsPreferensi.addEventListener('click', bukaModalPreferensi);
}

if (modalPreferensi) {
    modalPreferensi.querySelectorAll('[data-tutup-preferensi]').forEach(function (el) {
        el.addEventListener('click', tutupModalPreferensi);
    });

    tombolTema.forEach(function (tombol) {
        tombol.addEventListener('click', function () {
            terapkanTema(tombol.dataset.tema);
        });
    });
}

document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') tutupModalPreferensi();
});

tandaiTema(temaSaatIni());

document.addEventListener('click', function () {
    setSettingsOpen(false);
});

document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && settingsDropdown.classList.contains('open')) {
        setSettingsOpen(false);
        settingsBtn.focus();
    }
});

/* ==========================================================================
   DETAIL MATA PELAJARAN
   Data cadangan di bawah dipakai kalau API tidak tersedia. Kalau tersedia,
   daftar dari GET /api/mapel akan menggantikannya (lihat bangunIndexMapel).
   ========================================================================== */
const matPelItems = document.querySelectorAll('#matPelList .list__item');
const matPelTitle = document.getElementById('matPelTitle');
const matPelGuru = document.getElementById('matPelGuru');
const matPelJam = document.getElementById('matPelJam');
const matPelHari = document.getElementById('matPelHari');
const tugasList = document.getElementById('tugasList');
const tugasRingkasan = document.getElementById('tugasRingkasan');

/* Mata pelajaran yang sedang dibuka di panel kanan (dipakai form Tambah). */
let mapelAktif = null;

const matPelInfo = {
    'Agama - Islam': { guru: 'Bu Aminah (contoh)', jam: '1 - 2', hari: 'Senin' },
    'Sejarah': { guru: 'Bu Ratna (contoh)', jam: '3 - 4', hari: 'Senin' },
    'Pendidikan Pancasila': { guru: 'Pak Hendra (contoh)', jam: '5 - 6', hari: 'Senin' },
    'Matematika': { guru: 'Bu Sari (contoh)', jam: '7 - 8', hari: 'Selasa' },
    'PJOK': { guru: 'Pak Dedi (contoh)', jam: '9 - 10', hari: 'Kamis' },
    'Kewirausahaan': { guru: 'Bu Lestari (contoh)', jam: '1 - 2', hari: 'Rabu' },
    'UI/UX Designer': { guru: 'Pak Arif (contoh)', jam: '3 - 4', hari: 'Rabu' },
    'Bahasa Indonesia': { guru: 'Bu Wulan (contoh)', jam: '5 - 6', hari: 'Rabu' },
    'Bahasa Inggris': { guru: 'Bu Nia (contoh)', jam: '7 - 8', hari: 'Kamis' },
    'Bahasa Jepang': { guru: 'Bu Yuki (contoh)', jam: '9 - 10', hari: 'Kamis' },
    'Bahasa Mandarin': { guru: 'Bu Mei (contoh)', jam: '1 - 2', hari: 'Jumat' },
    'PKK': { guru: 'Pak Rudi (contoh)', jam: '3 - 4', hari: 'Jumat' },
    'Pemrograman Perangkat Bergerak': { guru: 'Pak Fajar (contoh)', jam: '5 - 6', hari: 'Jumat' },
    'Pemrograman Dekstop': { guru: 'Pak Iqbal (contoh)', jam: '7 - 8', hari: 'Selasa' },
    'Pemrograman Web': { guru: 'Bu Citra (contoh)', jam: '9 - 10', hari: 'Selasa' },
    'Keahlian Kecerdasan AI': { guru: 'Pak Bima (contoh)', jam: '1 - 2', hari: 'Rabu' }
};

const infoKosong = { guru: '-', jam: '-', hari: '-' };

let mapelIndex = matPelInfo;

/* Ubah array dari API menjadi objek { namaMapel: dataMapel }. */
function bangunIndexMapel(daftar) {
    const index = {};

    (daftar || []).forEach(function (mapel) {
        if (!mapel || !mapel.nama) return;
        index[mapel.nama] = mapel;
    });

    return index;
}

/* Render daftar mata pelajaran dari API, dikelompokkan per kategori.
   Kategori tampil sebagai dropdown (pola yang sama dengan markup statis
   "Bahasa" / "Kejurusan"). Markup statis dibiarkan sebagai cadangan saat
   server tidak tersedia, jadi fungsi ini hanya dipanggil di mode dinamis. */
let mapelListTerpasang = false;

function renderDaftarMapel(daftar, kategori) {
    const panel = document.getElementById('matPelList');
    const wadah = panel && panel.querySelector('ul.list');

    if (!wadah) return;

    const semua = Array.isArray(daftar) ? daftar : [];
    const grup = Array.isArray(kategori) ? kategori : [];

    function buatItemMapel(mapel, tipe) {
        const li = document.createElement('li');
        li.className = 'list__item hoverBg';
        li.dataset.item = tipe;
        li.textContent = mapel.nama;
        return li;
    }

    /* Tanpa kategori: tampil langsung di daftar utama. */
    const tanpaKategori = semua.filter(function (mapel) {
        return mapel && mapel.nama && !mapel.kategoriId;
    });

    wadah.replaceChildren();

    if (!semua.length && !grup.length) {
        const kosong = document.createElement('li');
        kosong.className = 'list__item bordersmall';
        kosong.textContent = document.body.dataset.kelasAktif
            ? 'Belum ada mata pelajaran di kelas ini.'
            : 'Buat atau gabung kelas dulu untuk melihat mata pelajaran.';
        wadah.append(kosong);
    }

    tanpaKategori.forEach(function (mapel) {
        wadah.append(buatItemMapel(mapel, 'item'));
    });

    grup.forEach(function (kat) {
        const isi = semua.filter(function (mapel) {
            return mapel && mapel.nama &&
                Number(mapel.kategoriId) === Number(kat.id);
        });

        const li = document.createElement('li');
        li.className = 'list__item list__item-drop';

        const tombol = document.createElement('button');
        tombol.type = 'button';
        tombol.className = 'btn btn-listdrop hoverBg-target';
        tombol.dataset.target = 'drop-kategori-' + kat.id;
        tombol.dataset.btn = 'dropBtn';
        tombol.setAttribute('aria-expanded', 'false');
        tombol.textContent = kat.nama;

        const kotak = document.createElement('div');
        kotak.className = 'list__item-grid';
        kotak.id = 'drop-kategori-' + kat.id;

        const ul = document.createElement('ul');
        ul.className = 'list';

        if (!isi.length) {
            const kosong = document.createElement('li');
            kosong.className = 'list__item bordersmall';
            kosong.textContent = 'Belum ada mata pelajaran di kategori ini.';
            ul.append(kosong);
        } else {
            isi.forEach(function (mapel) {
                ul.append(buatItemMapel(mapel, 'dropitem'));
            });
        }

        kotak.append(ul);
        li.append(tombol, kotak);
        wadah.append(li);
    });

    /* Satu listener untuk seluruh panel (bertahan walau daftar diganti). */
    if (mapelListTerpasang) return;

    mapelListTerpasang = true;

    panel.addEventListener('click', function (event) {
        const tombolDrop = event.target.closest('[data-btn="dropBtn"]');

        if (tombolDrop) {
            const target = document.getElementById(tombolDrop.dataset.target);
            if (!target) return;

            const isOpen = target.classList.toggle('dropped');
            tombolDrop.setAttribute('aria-expanded', isOpen);
            return;
        }

        const item = event.target.closest('li[data-item]');
        if (item) tampilkanMatPel(item.textContent.trim());
    });
}

function labelStatusTugas(status) {
    return status === 'selesai' ? 'Sudah selesai' : 'Belum selesai';
}

/* Deadline dari API berupa YYYY-MM-DD; tampilkan dalam format Indonesia. */
function formatDeadlineTugas(nilai) {
    if (!nilai) return 'Belum ditentukan';

    const teks = String(nilai).slice(0, 10);
    const bagian = teks.split('-');

    if (bagian.length === 3) {
        const tanggal = new Date(
            Number(bagian[0]), Number(bagian[1]) - 1, Number(bagian[2])
        );

        if (!Number.isNaN(tanggal.getTime())) {
            return tanggal.toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            });
        }
    }

    return String(nilai);
}

/* Baris informasi tugas selain deskripsi/status. */
function buatBarisInfoTugas(label, nilai) {
    const li = document.createElement('li');
    li.className = 'tugasInfo__item';

    const teksLabel = document.createElement('span');
    teksLabel.className = 'tugasInfo__label';
    teksLabel.textContent = label;

    const teksNilai = document.createElement('span');
    teksNilai.className = 'tugasInfo__nilai';
    teksNilai.textContent = nilai;

    li.append(teksLabel, teksNilai);
    return li;
}

/* Satu tugas = satu dropdown: judul jadi tombol, informasi jadi isi dropdown.
   Deskripsi selalu punya ruang sendiri di atas baris status, dan status punya
   tombol centang di sisi kiri. */
function buatTugasDropdown(item, index) {
    const data = typeof item === 'string' ? { judul: item } : (item || {});
    const judul = data.judul || ('Tugas ' + (index + 1));
    const idDetail = 'tugasDetail-' + (data.id || (index + 1));
    const idCek = 'tugasCek-' + (data.id ? 'id-' + data.id : 'idx-' + index);

    const li = document.createElement('li');
    li.className = 'list__item list__item-drop bordersmall tugasItem';

    const tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.className = 'btn btn-listdrop tugasItem__toggle';
    tombol.dataset.btn = 'tugasToggle';
    tombol.dataset.target = idDetail;
    tombol.setAttribute('aria-expanded', 'false');

    const teks = document.createElement('span');
    teks.className = 'tugasItem__judul';
    teks.textContent = judul;
    tombol.append(teks);

    const kotak = document.createElement('div');
    kotak.className = 'list__item-grid';
    kotak.id = idDetail;

    const daftarInfo = document.createElement('ul');
    daftarInfo.className = 'list tugasInfo';

    /* Ruang deskripsi tepat di atas status. */
    const barisDeskripsi = document.createElement('li');
    barisDeskripsi.className = 'tugasInfo__item tugasInfo__item--deskripsi';

    const labelDeskripsi = document.createElement('span');
    labelDeskripsi.className = 'tugasInfo__label';
    labelDeskripsi.textContent = 'Deskripsi';

    const nilaiDeskripsi = document.createElement('span');
    nilaiDeskripsi.className = 'tugasInfo__nilai';
    nilaiDeskripsi.textContent = data.deskripsi || 'Belum ada deskripsi.';

    barisDeskripsi.append(labelDeskripsi, nilaiDeskripsi);
    daftarInfo.append(barisDeskripsi);

    /* Status dengan tombol centang di kiri; centang = "Sudah selesai". */
    const barisStatus = document.createElement('li');
    barisStatus.className = 'tugasInfo__item tugasInfo__item--status';

    const cek = document.createElement('input');
    cek.type = 'checkbox';
    cek.className = 'tugasInfo__cek';
    cek.id = idCek;
    cek.checked = data.status === 'selesai';
    cek.disabled = !data.id;
    cek.setAttribute('aria-label', 'Tandai tugas ' + judul + ' sudah selesai');

    if (data.id) cek.dataset.tugasId = String(data.id);

    const labelStatus = document.createElement('label');
    labelStatus.className = 'tugasInfo__label';
    labelStatus.htmlFor = idCek;
    labelStatus.textContent = 'Status';

    const nilaiStatus = document.createElement('span');
    nilaiStatus.className = 'tugasInfo__nilai';
    nilaiStatus.textContent = labelStatusTugas(data.status);

    barisStatus.append(cek, labelStatus, nilaiStatus);
    daftarInfo.append(barisStatus);

    daftarInfo.append(buatBarisInfoTugas('Deadline', formatDeadlineTugas(data.deadline)));

    kotak.append(daftarInfo);
    li.append(tombol, kotak);

    return li;
}

let tugasListTerpasang = false;

/* Satu listener untuk seluruh daftar tugas (bertahan saat daftar diganti). */
function pasangListenerTugas() {
    if (tugasListTerpasang || !tugasList) return;

    tugasListTerpasang = true;

    tugasList.addEventListener('click', function (event) {
        const tombol = event.target.closest('[data-btn="tugasToggle"]');
        if (!tombol) return;

        const target = document.getElementById(tombol.dataset.target);
        if (!target) return;

        const isOpen = target.classList.toggle('dropped');
        tombol.setAttribute('aria-expanded', isOpen);
    });

    tugasList.addEventListener('change', tanganiCekTugas);
}

/* Centang status tugas: PATCH /api/tugas/:id/status untuk pengguna ini. */
async function tanganiCekTugas(event) {
    const cek = event.target.closest('.tugasInfo__cek');
    if (!cek) return;

    if (!cek.dataset.tugasId) {
        cek.checked = !cek.checked;
        return;
    }

    if (document.body.dataset.mode !== 'dinamis' || !window.ClasSpaceAPI) {
        cek.checked = !cek.checked;
        tampilkanStatusTugas('Mode statis: jalankan server untuk mengubah status tugas.', true);
        return;
    }

    const id = Number(cek.dataset.tugasId);
    const status = cek.checked ? 'selesai' : 'belum';
    const baris = cek.closest('.tugasInfo__item--status');
    const nilai = baris ? baris.querySelector('.tugasInfo__nilai') : null;

    cek.disabled = true;

    try {
        await window.ClasSpaceAPI.patch('/tugas/' + id + '/status', { status: status });

        if (nilai) nilai.textContent = labelStatusTugas(status);

        /* Simpan juga di data lokal supaya status bertahan saat mapel dibuka ulang. */
        Object.keys(mapelIndex).forEach(function (nama) {
            const daftar = mapelIndex[nama] && mapelIndex[nama].tugas;
            if (!Array.isArray(daftar)) return;

            daftar.forEach(function (tugas) {
                if (Number(tugas.id) === id) tugas.status = status;
            });
        });

        tampilkanStatusTugas(status === 'selesai'
            ? 'Status tugas: sudah selesai.'
            : 'Status tugas: belum selesai.');

        perbaruiRingkasanTugas();
    } catch (error) {
        cek.checked = !cek.checked;
        tampilkanStatusTugas(error.message || 'Status tugas gagal diperbarui.', true);
    } finally {
        if (cek.dataset.tugasId) cek.disabled = false;
    }
}

/* Ringkasan jumlah tugas selesai milik pengguna yang sedang login pada mapel
   yang dibuka. Data status berasal dari `tugas_status` (per pengguna). */
function perbaruiRingkasanTugas() {
    if (!tugasRingkasan) return;

    const info = mapelAktif ? mapelIndex[mapelAktif] : null;
    const daftar = info && Array.isArray(info.tugas) ? info.tugas : null;

    if (!daftar || !daftar.length) {
        tugasRingkasan.hidden = true;
        tugasRingkasan.textContent = '';
        tugasRingkasan.classList.remove('tugasRingkasan--selesai');
        return;
    }

    const total = daftar.length;
    const selesai = daftar.filter(function (tugas) {
        return tugas && tugas.status === 'selesai';
    }).length;

    tugasRingkasan.textContent = selesai === total
        ? 'Semua ' + total + ' tugas selesai'
        : selesai + ' dari ' + total + ' tugas selesai';
    tugasRingkasan.hidden = false;
    tugasRingkasan.classList.toggle('tugasRingkasan--selesai', selesai === total);
}

/* Ambil jadwal milik satu mata pelajaran dari data Jadwal. Satu mapel bisa
   punya beberapa blok (mis. 2 jam Selasa dan 2 jam Rabu). Blok yang bersambung
   pada hari yang sama digabung agar tampil ringkas. */
function ringkasJadwalMapel(nama) {
    const daftar = (jadwalData && Array.isArray(jadwalData.items)) ? jadwalData.items : [];
    const target = String(nama || '').trim();

    if (!target || !daftar.length) return null;

    const urutanHari = Array.isArray(jadwalData.hari) ? jadwalData.hari : [];
    const perHari = {};

    daftar.forEach(function (item) {
        if (!item || String(item.nama || '').trim() !== target) return;

        const hari = item.hari;
        const mulai = Number(item.mulai);
        const panjang = Number(item.panjang);

        if (!hari || !Number.isFinite(mulai) || !Number.isFinite(panjang) || panjang < 1) {
            return;
        }

        if (!perHari[hari]) perHari[hari] = [];
        perHari[hari].push({ mulai: mulai, akhir: mulai + panjang - 1 });
    });

    const hariAda = Object.keys(perHari);

    if (!hariAda.length) return null;

    hariAda.sort(function (a, b) {
        const posisiA = urutanHari.indexOf(a);
        const posisiB = urutanHari.indexOf(b);

        return (posisiA === -1 ? urutanHari.length : posisiA) -
            (posisiB === -1 ? urutanHari.length : posisiB);
    });

    const beberapaHari = hariAda.length > 1;
    const bagianJam = [];

    hariAda.forEach(function (hari) {
        const blok = perHari[hari].sort(function (a, b) {
            return a.mulai - b.mulai;
        });
        const gabung = [];

        blok.forEach(function (b) {
            const terakhir = gabung[gabung.length - 1];

            if (terakhir && b.mulai <= terakhir.akhir + 1) {
                if (b.akhir > terakhir.akhir) terakhir.akhir = b.akhir;
            } else {
                gabung.push({ mulai: b.mulai, akhir: b.akhir });
            }
        });

        const teksJam = gabung.map(function (b) {
            return b.akhir > b.mulai
                ? b.mulai + ' - ' + b.akhir
                : String(b.mulai);
        }).join(', ');

        bagianJam.push((beberapaHari ? hari + ' ' : '') + teksJam);
    });

    return {
        jam: bagianJam.join(', '),
        hari: hariAda.join(', ')
    };
}

function tampilkanMatPel(nama) {
    mapelAktif = nama;

    const info = mapelIndex[nama] || infoKosong;
    const jadwalMapel = ringkasJadwalMapel(nama);

    matPelTitle.textContent = nama.toUpperCase();
    matPelGuru.textContent = info.guru || '-';
    matPelJam.textContent = (jadwalMapel && jadwalMapel.jam) || info.jam || '-';
    matPelHari.textContent = (jadwalMapel && jadwalMapel.hari) || info.hari || '-';

    tugasList.replaceChildren();
    pasangListenerTugas();

    const tugas = Array.isArray(info.tugas) ? info.tugas : [];

    if (!tugas.length) {
        const kosong = document.createElement('li');
        kosong.className = 'list__item bordersmall';
        kosong.textContent = 'Belum ada tugas untuk mata pelajaran ini.';
        tugasList.append(kosong);
    } else {
        tugas.forEach(function (item, index) {
            tugasList.append(buatTugasDropdown(item, index));
        });
    }

    perbaruiRingkasanTugas();
}

/* ==========================================================================
   TAMBAH TUGAS (KETUA KELAS & PENANGGUNG JAWAB)
   --------------------------------------------------------------------------
   Tombol "Tambah" hanya tampil bila sesi punya izin `tugas` (peran
   Ketua Kelas atau Penanggung Jawab). Form mengirim POST /api/tugas.
   ========================================================================== */
const modalTugas = document.getElementById('modalTambahTugas');
const formTugas = document.getElementById('formTugas');
const btnTambahTugas = document.getElementById('btnTambahTugas');
const pilihanMapelTugas = document.getElementById('tugasMapel');
const inputJudulTugas = document.getElementById('tugasJudul');
const inputDeskripsiTugas = document.getElementById('tugasDeskripsi');
const pilihanStatusTugas = document.getElementById('tugasStatus');
const inputDeadlineTugas = document.getElementById('tugasDeadline');
const errorFormTugas = document.getElementById('tugasFormError');
const simpanTugas = document.getElementById('tugasSimpan');

let timerStatusTugas = null;

function tampilkanStatusTugas(pesan, gagal) {
    const el = document.getElementById('tugasStatusPesan');
    if (!el) return;

    el.textContent = pesan;
    el.hidden = false;
    el.classList.toggle('tugasStatus--error', Boolean(gagal));

    clearTimeout(timerStatusTugas);
    timerStatusTugas = setTimeout(function () {
        el.hidden = true;
    }, 5000);
}

function sembunyikanErrorTugas() {
    if (!errorFormTugas) return;

    errorFormTugas.textContent = '';
    errorFormTugas.hidden = true;
}

function tampilkanErrorTugas(pesan) {
    if (!errorFormTugas) return;

    errorFormTugas.textContent = pesan;
    errorFormTugas.hidden = false;
}

function aturFormTugasAktif(aktif) {
    if (!formTugas) return;

    formTugas.querySelectorAll('input, textarea, select, button[type="submit"]').forEach(function (el) {
        el.disabled = !aktif;
    });
}

function isiPilihanMapelTugas() {
    if (!pilihanMapelTugas) return;

    const daftar = Object.keys(mapelIndex).filter(function (nama) {
        return mapelIndex[nama] && mapelIndex[nama].id;
    });

    pilihanMapelTugas.replaceChildren();

    if (!daftar.length) {
        const kosong = document.createElement('option');
        kosong.value = '';
        kosong.textContent = 'Belum ada mata pelajaran';
        pilihanMapelTugas.append(kosong);
        return;
    }

    daftar.forEach(function (nama) {
        const opsi = document.createElement('option');
        opsi.value = String(mapelIndex[nama].id);
        opsi.textContent = nama;
        pilihanMapelTugas.append(opsi);
    });

    if (mapelAktif && mapelIndex[mapelAktif] && mapelIndex[mapelAktif].id) {
        pilihanMapelTugas.value = String(mapelIndex[mapelAktif].id);
    }
}

function bukaModalTugas() {
    if (!modalTugas) return;

    isiPilihanMapelTugas();
    sembunyikanErrorTugas();

    if (inputJudulTugas) inputJudulTugas.value = '';
    if (inputDeskripsiTugas) inputDeskripsiTugas.value = '';
    if (inputDeadlineTugas) inputDeadlineTugas.value = '';
    if (pilihanStatusTugas) pilihanStatusTugas.value = 'belum';

    const statis = document.body.dataset.mode !== 'dinamis' || !window.ClasSpaceAPI;

    aturFormTugasAktif(!statis);

    if (statis) {
        tampilkanErrorTugas('Mode statis: jalankan server (npm start) untuk menambah tugas.');
    }

    modalTugas.hidden = false;
    document.body.classList.add('modalTerbuka');

    if (!statis && inputJudulTugas) inputJudulTugas.focus();
}

function tutupModalTugas() {
    if (!modalTugas || modalTugas.hidden) return;

    modalTugas.hidden = true;
    document.body.classList.remove('modalTerbuka');
    sembunyikanErrorTugas();

    if (btnTambahTugas) btnTambahTugas.focus();
}

function aturTombolSimpanTugas(sibuk) {
    if (!simpanTugas) return;

    simpanTugas.disabled = sibuk;
    simpanTugas.textContent = sibuk ? 'Menyimpan...' : 'Simpan';
}

function cariNamaMapelById(id) {
    let hasil = null;

    Object.keys(mapelIndex).some(function (nama) {
        if (Number(mapelIndex[nama].id) === Number(id)) {
            hasil = nama;
            return true;
        }

        return false;
    });

    return hasil;
}

if (btnTambahTugas) {
    btnTambahTugas.addEventListener('click', bukaModalTugas);
}

document.querySelectorAll('[data-tutup-tugas]').forEach(function (el) {
    el.addEventListener('click', tutupModalTugas);
});

document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') tutupModalTugas();
});

if (formTugas) {
    formTugas.addEventListener('submit', async function (event) {
        event.preventDefault();
        sembunyikanErrorTugas();

        if (document.body.dataset.mode !== 'dinamis' || !window.ClasSpaceAPI) {
            tampilkanErrorTugas('Mode statis: jalankan server (npm start) untuk menambah tugas.');
            return;
        }

        const data = {
            mapelId: Number(pilihanMapelTugas ? pilihanMapelTugas.value : 0),
            judul: inputJudulTugas ? inputJudulTugas.value.trim() : '',
            deskripsi: inputDeskripsiTugas ? inputDeskripsiTugas.value.trim() : '',
            status: pilihanStatusTugas && pilihanStatusTugas.value === 'selesai'
                ? 'selesai'
                : 'belum',
            deadline: inputDeadlineTugas && inputDeadlineTugas.value
                ? inputDeadlineTugas.value
                : null
        };

        if (!data.mapelId) {
            tampilkanErrorTugas('Pilih mata pelajaran terlebih dahulu.');
            if (pilihanMapelTugas) pilihanMapelTugas.focus();
            return;
        }

        if (!data.judul) {
            tampilkanErrorTugas('Judul tugas wajib diisi.');
            if (inputJudulTugas) inputJudulTugas.focus();
            return;
        }

        aturTombolSimpanTugas(true);

        try {
            const hasil = await window.ClasSpaceAPI.post('/tugas', data);
            const namaMapel = cariNamaMapelById(data.mapelId);

            if (namaMapel) {
                const mapel = mapelIndex[namaMapel];

                if (!Array.isArray(mapel.tugas)) mapel.tugas = [];

                mapel.tugas.push({
                    id: hasil && hasil.id,
                    judul: (hasil && hasil.judul) || data.judul,
                    deskripsi: (hasil && hasil.deskripsi) || data.deskripsi || '',
                    deadline: (hasil && hasil.deadline) || data.deadline || null,
                    status: (hasil && hasil.status) || data.status
                });

                mapelAktif = namaMapel;
            }

            tutupModalTugas();

            if (namaMapel) tampilkanMatPel(namaMapel);

            tampilkanStatusTugas('Tugas berhasil ditambahkan.');
        } catch (error) {
            tampilkanErrorTugas(error.message || 'Tugas gagal ditambahkan.');
        } finally {
            aturTombolSimpanTugas(false);
        }
    });
}

matPelItems.forEach(function (item) {
    if (item.classList.contains('list__item-drop')) return;

    item.addEventListener('click', function () {
        tampilkanMatPel(item.textContent.trim());
    });
});

/* ==========================================================================
   PROFIL
   Struktur data mengikuti endpoint GET /api/profil.
   ========================================================================== */
function setTeks(id, nilai) {
    const el = document.getElementById(id);
    if (el && nilai !== undefined && nilai !== null) {
        el.textContent = nilai;
    }
}

/* Profil terakhir dari API, dipakai untuk mengisi form Ubah Profil. */
let profilAktif = null;

function renderProfil(profil) {
    if (!profil) return;

    profilAktif = profil;

    setTeks('profileNama', profil.namaPanggilan);
    setTeks('profileNamaLengkap', profil.namaLengkap);

    setTeks('profileFieldNama', profil.namaLengkap);
    setTeks('profileFieldKelas', profil.kelas);
    setTeks('profileFieldUlangTahun', profil.ulangTahun);
    setTeks('profileFieldHobi', profil.hobi);
    setTeks('profileFieldSekolah', profil.sekolah);
    setTeks('profileFieldJabatan', profil.jabatan);

    const foto = document.getElementById('ProfilePicId');
    if (foto && profil.foto) {
        foto.src = profil.foto;
        foto.alt = profil.namaLengkap || profil.namaPanggilan || '';
    }

}

/* Tombol Log Out (sementara hanya mengakhiri sesi demo). */
const btnLogout = document.querySelector('.btnLogout');

if (btnLogout) {
    btnLogout.addEventListener('click', function () {
        if (!window.ClasSpaceAPI) return;

        window.ClasSpaceAPI
            .post('/auth/logout')
            .catch(function () { /* abaikan saat mode statis */ })
            .then(function () {
                window.location.reload();
            });
    });
}

/* ==========================================================================
   UBAH PROFIL
   --------------------------------------------------------------------------
   Form modal yang mengirim PATCH /api/profil dan (opsional) unggah foto ke
   POST /api/profil/foto. Saat mode statis form dinonaktifkan dengan pesan.
   ========================================================================== */
const FIELD_PROFIL = [
    { nama: 'namaPanggilan', id: 'formNamaPanggilan', cadangan: 'profileNama' },
    { nama: 'namaLengkap', id: 'formNamaLengkap', cadangan: 'profileFieldNama' },
    { nama: 'kelas', id: 'formKelas', cadangan: 'profileFieldKelas' },
    { nama: 'ulangTahun', id: 'formUlangTahun', cadangan: 'profileFieldUlangTahun' },
    { nama: 'hobi', id: 'formHobi', cadangan: 'profileFieldHobi' },
    { nama: 'sekolah', id: 'formSekolah', cadangan: 'profileFieldSekolah' }
];

const BATAS_FOTO = 2 * 1024 * 1024;
const TIPE_FOTO = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const modalProfil = document.getElementById('modalUbahProfil');
const formProfil = document.getElementById('formProfil');
const btnUbahProfil = document.getElementById('btnUbahProfil');
const formError = document.getElementById('formError');
const formSimpan = document.getElementById('formSimpan');
const formFoto = document.getElementById('formFoto');
const formFotoPreview = document.getElementById('formFotoPreview');
const profileStatus = document.getElementById('profileStatus');

let urlPratinjauFoto = null;
let timerStatusProfil = null;

function teksElemen(id) {
    const el = document.getElementById(id);
    return el ? el.textContent.trim() : '';
}

function sembunyikanError() {
    if (!formError) return;
    formError.textContent = '';
    formError.hidden = true;
}

function tampilkanError(pesan) {
    if (!formError) return;
    formError.textContent = pesan;
    formError.hidden = false;
}

function tampilkanStatusProfil(pesan) {
    if (!profileStatus) return;

    profileStatus.textContent = pesan;
    profileStatus.hidden = false;

    clearTimeout(timerStatusProfil);
    timerStatusProfil = setTimeout(function () {
        profileStatus.hidden = true;
    }, 5000);
}

function fotoSaatIni() {
    if (profilAktif && profilAktif.foto) return profilAktif.foto;

    const fotoProfil = document.getElementById('ProfilePicId');
    return fotoProfil ? fotoProfil.getAttribute('src') : 'assets/img/ex2.png';
}

function bersihkanPratinjauFoto(keFotoAsli) {
    if (urlPratinjauFoto) {
        URL.revokeObjectURL(urlPratinjauFoto);
        urlPratinjauFoto = null;
    }

    if (keFotoAsli && formFotoPreview) {
        formFotoPreview.src = fotoSaatIni();
    }
}

function isiFormProfil() {
    FIELD_PROFIL.forEach(function (field) {
        const input = document.getElementById(field.id);
        if (!input) return;

        let nilai = '';

        if (profilAktif && profilAktif[field.nama] !== undefined && profilAktif[field.nama] !== null) {
            nilai = profilAktif[field.nama];
        } else {
            nilai = teksElemen(field.cadangan);
        }

        input.value = nilai;
    });

    if (formFotoPreview) {
        formFotoPreview.src = fotoSaatIni();
    }

    /* Jabatan hanya ditampilkan; nilainya berasal dari hierarki kelas. */
    setTeks(
        'formJabatan',
        (profilAktif && profilAktif.jabatan) || teksElemen('profileFieldJabatan')
    );
}

function aturFormAktif(aktif) {
    if (!formProfil) return;

    formProfil.querySelectorAll('input, textarea, button[type="submit"]').forEach(function (el) {
        el.disabled = !aktif;
    });
}

function bukaModalProfil() {
    if (!modalProfil) return;

    isiFormProfil();
    sembunyikanError();
    bersihkanPratinjauFoto(true);

    if (formFoto) formFoto.value = '';

    const statis = document.body.dataset.mode !== 'dinamis';

    aturFormAktif(!statis);

    if (statis) {
        tampilkanError('Mode statis: jalankan server (npm start) untuk mengubah profil.');
    }

    modalProfil.hidden = false;
    document.body.classList.add('modalTerbuka');

    const inputPertama = document.getElementById('formNamaPanggilan');
    if (inputPertama && !statis) inputPertama.focus();
}

function tutupModalProfil() {
    if (!modalProfil || modalProfil.hidden) return;

    modalProfil.hidden = true;
    document.body.classList.remove('modalTerbuka');
    bersihkanPratinjauFoto(false);
    sembunyikanError();

    if (btnUbahProfil) btnUbahProfil.focus();
}

function aturTombolSimpan(sibuk) {
    if (!formSimpan) return;

    formSimpan.disabled = sibuk;
    formSimpan.textContent = sibuk ? 'Menyimpan...' : 'Simpan';
}

if (btnUbahProfil) {
    btnUbahProfil.addEventListener('click', bukaModalProfil);
}

document.querySelectorAll('[data-tutup-modal]').forEach(function (el) {
    el.addEventListener('click', tutupModalProfil);
});

document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') tutupModalProfil();
});

if (formFoto) {
    formFoto.addEventListener('change', function () {
        const file = formFoto.files && formFoto.files[0];

        if (!file) {
            bersihkanPratinjauFoto(true);
            return;
        }

        if (TIPE_FOTO.indexOf(file.type) === -1) {
            formFoto.value = '';
            bersihkanPratinjauFoto(true);
            tampilkanError('Tipe foto tidak didukung. Pakai JPG, PNG, WEBP, atau GIF.');
            return;
        }

        if (file.size > BATAS_FOTO) {
            formFoto.value = '';
            bersihkanPratinjauFoto(true);
            tampilkanError('Ukuran foto maksimal 2 MB.');
            return;
        }

        sembunyikanError();
        bersihkanPratinjauFoto(false);
        urlPratinjauFoto = URL.createObjectURL(file);
        if (formFotoPreview) formFotoPreview.src = urlPratinjauFoto;
    });
}

if (formProfil) {
    formProfil.addEventListener('submit', async function (event) {
        event.preventDefault();
        sembunyikanError();

        if (document.body.dataset.mode !== 'dinamis' || !window.ClasSpaceAPI) {
            tampilkanError('Mode statis: jalankan server (npm start) untuk mengubah profil.');
            return;
        }

        const data = {};

        FIELD_PROFIL.forEach(function (field) {
            const input = document.getElementById(field.id);
            data[field.nama] = input ? input.value.trim() : '';
        });

        if (!data.namaPanggilan || !data.namaLengkap) {
            tampilkanError('Nama panggilan dan nama lengkap wajib diisi.');

            const kosong = document.getElementById(!data.namaPanggilan ? 'formNamaPanggilan' : 'formNamaLengkap');
            if (kosong) kosong.focus();
            return;
        }

        const file = formFoto && formFoto.files ? formFoto.files[0] : null;

        aturTombolSimpan(true);

        try {
            if (file) {
                const kirimFoto = new FormData();
                kirimFoto.append('foto', file);

                const hasilFoto = await window.ClasSpaceAPI.upload('/profil/foto', kirimFoto);

                if (hasilFoto && hasilFoto.profil) {
                    profilAktif = hasilFoto.profil;
                    renderProfil(profilAktif);
                }
            }

            const hasil = await window.ClasSpaceAPI.patch('/profil', data);

            if (hasil && hasil.profil) {
                profilAktif = hasil.profil;
                renderProfil(profilAktif);
            }

            tutupModalProfil();
            tampilkanStatusProfil('Profil berhasil disimpan.');
        } catch (error) {
            tampilkanError(error.message || 'Profil gagal disimpan.');
        } finally {
            aturTombolSimpan(false);
        }
    });
}

/* ==========================================================================
   MUAT DATA
   --------------------------------------------------------------------------
   Coba ambil /api/bootstrap. Kalau server tidak ada (file:// / Live Preview),
   pakai data cadangan di atas tanpa error.
   ========================================================================== */
async function muatDataAwal() {
    if (!window.ClasSpaceAPI) return null;

    try {
        return await window.ClasSpaceAPI.get('/bootstrap');
    } catch (error) {
        console.info('[ClasSpace] Mode statis (' + error.message + ')');
        return null;
    }
}

async function mulai() {
    const data = await muatDataAwal();

    if (data) {
        if (data.jadwal) jadwalData = data.jadwal;
        if (Array.isArray(data.notifikasi)) notifData = data.notifikasi;

        document.body.dataset.kelasAktif = data.kelasAktif ? String(data.kelasAktif.id) : '';

        if (Array.isArray(data.mapel)) {
            mapelIndex = bangunIndexMapel(data.mapel);
            renderDaftarMapel(data.mapel, data.kategori);
        }

        if (data.sesi) sesiAktif = data.sesi;
        if (data.profil) renderProfil(data.profil);
        aturTombolKonfigurasi(data.sesi);
        aturTombolTambahTugas(data.sesi);

        document.body.dataset.mode = 'dinamis';
    } else {
        document.body.dataset.mode = 'statis';
    }

    render(jadwalData);
    renderNotif();
    bukaTabAwal();

    /* Tanpa kelas aktif, arahkan ke halaman Kelas supaya pengguna bisa
       membuat atau bergabung terlebih dahulu. */
    if (data && !data.kelasAktif && !window.location.hash) {
        openTab('kelasId');
    }
}

/* Tombol Konfigurasi hanya tampil untuk peran yang punya izin konfigurasi
   (saat ini Ketua Kelas dan Wakil Ketua Kelas). */
function aturTombolKonfigurasi(sesi) {
    const tombol = document.getElementById('btnKonfigurasi');

    if (!tombol) return;

    if (!tombol.dataset.siap) {
        tombol.dataset.siap = '1';
        tombol.addEventListener('click', function () {
            window.location.href = 'konfigurasi.html';
        });
    }

    const izin = sesi && Array.isArray(sesi.izin) ? sesi.izin : [];
    const boleh = ['mapel', 'jadwal', 'notifikasi'].some(function (aksi) {
        return izin.indexOf(aksi) !== -1;
    });

    tombol.hidden = !boleh;
}

/* Tombol "Tambah" tugas hanya untuk peran yang punya izin `tugas`
   (Ketua Kelas atau Penanggung Jawab). */
function aturTombolTambahTugas(sesi) {
    const tombol = document.getElementById('btnTambahTugas');

    if (!tombol) return;

    const izin = sesi && Array.isArray(sesi.izin) ? sesi.izin : [];

    tombol.hidden = izin.indexOf('tugas') === -1;
}

mulai();
