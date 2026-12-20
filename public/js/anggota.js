/* ==========================================================================
   HALAMAN ANGGOTA KELAS
   --------------------------------------------------------------------------
   Menampilkan daftar akun yang ada di kelas beserta jabatannya. Data diambil
   dari GET /api/anggota (urut jabatan tertinggi lebih dulu, lalu nama).

   Ketua Kelas dan Wakil Ketua Kelas (izin `jabatan`) dapat mengganti jabatan
   anggota lain lewat PATCH /api/anggota/:id/peran. Server yang menentukan
   anggota mana yang boleh diubah dan jabatan apa saja yang boleh diberikan,
   jadi halaman ini hanya menampilkan kontrol untuk baris yang `bisaDiubah`.

   Tanpa server, halaman menampilkan pesan mode statis (tidak error).
   ========================================================================== */

(function () {
    'use strict';

    const api = window.ClasSpaceAPI;
    const el = {};

    let timerStatus = null;

    function buat(tag, kelas, teks) {
        const node = document.createElement(tag);

        if (kelas) node.className = kelas;
        if (teks !== undefined) node.textContent = teks;

        return node;
    }

    function siapkanElemen() {
        el.state = document.getElementById('anggotaState');
        el.stateJudul = document.getElementById('anggotaStateJudul');
        el.stateTeks = document.getElementById('anggotaStateTeks');
        el.panel = document.getElementById('anggotaPanel');
        el.deskripsi = document.getElementById('anggotaDeskripsi');
        el.jumlah = document.getElementById('anggotaJumlah');
        el.daftar = document.getElementById('anggotaDaftar');
        el.user = document.getElementById('anggotaUser');
        el.status = document.getElementById('anggotaStatus');
    }

    function tampilkanState(judul, teks, gagal) {
        el.panel.hidden = true;
        el.state.hidden = false;
        el.state.classList.toggle('konfigurasiState--error', Boolean(gagal));
        el.stateJudul.textContent = judul;
        el.stateTeks.textContent = teks;
    }

    function tampilkanStatus(pesan, gagal) {
        if (!el.status) return;

        el.status.textContent = pesan;
        el.status.hidden = false;
        el.status.classList.toggle('konfigurasiStatus--error', Boolean(gagal));

        clearTimeout(timerStatus);
        timerStatus = setTimeout(function () {
            el.status.hidden = true;
        }, 6000);
    }

    /* Kontrol ganti jabatan untuk satu anggota. Pilihan jabatan berasal dari
       server (`peranTersedia`) agar aturan hierarki tidak diduplikasi di sini. */
    function buatKontrolJabatan(anggota) {
        const bungkus = buat('div', 'anggotaAtur');
        const idPilih = 'peranAnggota' + anggota.id;
        const label = buat('label', 'anggotaAtur__label', 'Jabatan');

        label.htmlFor = idPilih;

        const pilih = buat('select', 'anggotaAtur__pilih');
        pilih.id = idPilih;
        pilih.dataset.anggotaId = anggota.id;
        pilih.setAttribute(
            'aria-label',
            'Jabatan ' + (anggota.nama || anggota.username || 'anggota')
        );

        (anggota.peranTersedia || []).forEach(function (item) {
            const opsi = document.createElement('option');

            opsi.value = item.kode;
            opsi.textContent = item.label;

            if (item.kode === anggota.peran) opsi.selected = true;

            pilih.append(opsi);
        });

        const simpan = buat('button', 'btn konfigurasiBtn anggotaAtur__simpan', 'Simpan');
        simpan.type = 'button';
        simpan.dataset.anggotaId = anggota.id;
        simpan.disabled = true;

        pilih.addEventListener('change', function () {
            simpan.disabled = pilih.value === anggota.peran;
        });

        simpan.addEventListener('click', function () {
            simpanJabatan(anggota, pilih, simpan);
        });

        bungkus.append(label, pilih, simpan);

        return bungkus;
    }

    function renderAnggota(daftar) {
        const kelas = daftar.length ? (daftar[0].kelas || '') : '';

        el.state.hidden = true;
        el.panel.hidden = false;
        el.jumlah.textContent = daftar.length + ' anggota';
        el.deskripsi.textContent = kelas
            ? 'Daftar akun yang tergabung di kelas ' + kelas + '.'
            : 'Daftar akun yang tergabung di kelas.';

        el.daftar.replaceChildren();

        if (!daftar.length) {
            el.daftar.append(buat(
                'p',
                'konfigurasiKosong',
                'Belum ada anggota kelas.'
            ));
            return;
        }

        daftar.forEach(function (anggota) {
            const kartu = buat('article', 'konfigurasiItem anggotaItem');
            const identitas = buat('div', 'anggotaIdentitas');
            const utama = buat('div', 'konfigurasiItem__utama');
            const nama = anggota.nama || anggota.username || '(tanpa nama)';
            const keterangan = ['@' + (anggota.username || '-')];

            if (anggota.namaLengkap && anggota.namaLengkap !== nama) {
                keterangan.push(anggota.namaLengkap);
            }

            if (anggota.kelas) keterangan.push(anggota.kelas);

            const avatar = document.createElement('img');
            avatar.className = 'anggotaAvatar';
            avatar.src = anggota.foto || 'assets/img/ex2.png';
            avatar.alt = 'Foto profil ' + nama;
            avatar.loading = 'lazy';
            avatar.addEventListener('error', function () {
                if (avatar.getAttribute('src') !== 'assets/img/ex2.png') {
                    avatar.src = 'assets/img/ex2.png';
                }
            });

            utama.append(buat('h2', 'konfigurasiItem__judul', nama));
            utama.append(buat('p', 'konfigurasiItem__meta', keterangan.join(' · ')));
            identitas.append(avatar, utama);

            const peran = anggota.peran || 'siswa';
            const sisi = buat('div', 'anggotaSisi');
            const badge = buat(
                'span',
                'konfigurasiItem__badge anggotaJabatan anggotaJabatan--' + peran,
                anggota.jabatan || 'Siswa'
            );

            sisi.append(badge);

            if (anggota.bisaDiubah) {
                sisi.append(buatKontrolJabatan(anggota));
            }

            kartu.append(identitas, sisi);
            el.daftar.append(kartu);
        });
    }

    async function muatAnggota() {
        const daftar = await api.get('/anggota');
        renderAnggota(Array.isArray(daftar) ? daftar : []);
    }

    async function simpanJabatan(anggota, pilih, tombol) {
        if (!api) return;

        const peranBaru = pilih.value;

        if (!peranBaru || peranBaru === anggota.peran) {
            tombol.disabled = true;
            return;
        }

        const nama = anggota.nama || anggota.username || 'Anggota';
        const opsiTerpilih = pilih.selectedOptions && pilih.selectedOptions[0];
        const labelBaru = opsiTerpilih ? opsiTerpilih.textContent : peranBaru;

        pilih.disabled = true;
        tombol.disabled = true;
        tombol.textContent = 'Menyimpan...';

        try {
            const hasil = await api.patch('/anggota/' + anggota.id + '/peran', {
                peran: peranBaru
            });

            tampilkanStatus(
                'Jabatan ' + nama + ' diubah menjadi ' +
                ((hasil && hasil.jabatan) || labelBaru) +
                '. Anggota perlu login ulang agar jabatan baru berlaku.'
            );

            await muatAnggota();
        } catch (error) {
            if (error.status === 401) {
                window.location.href = 'login.html';
                return;
            }

            tampilkanStatus(error.message || 'Jabatan gagal diubah.', true);

            pilih.disabled = false;
            pilih.value = anggota.peran;
            tombol.disabled = true;
            tombol.textContent = 'Simpan';
        }
    }

    async function mulai() {
        siapkanElemen();

        if (!api) {
            tampilkanState(
                'Mode statis',
                'Halaman anggota membutuhkan server. Jalankan "npm start" lalu buka ' +
                    'http://localhost:3000/anggota.html.',
                true
            );
            return;
        }

        try {
            const sesi = await api.get('/auth/me');

            if (sesi) {
                el.user.textContent = sesi.nama + ' · ' + sesi.jabatan;
            }

            await muatAnggota();
        } catch (error) {
            if (error.status === 401) {
                window.location.href = 'login.html';
                return;
            }

            if (error.status === 0) {
                tampilkanState(
                    'Mode statis',
                    'Halaman anggota membutuhkan server. Jalankan "npm start" lalu buka ' +
                        'http://localhost:3000/anggota.html.',
                    true
                );
                return;
            }

            tampilkanState(
                'Gagal memuat anggota',
                error.message || 'Terjadi kesalahan pada server.',
                true
            );
        }
    }

    document.addEventListener('DOMContentLoaded', mulai);
})();
