/* ==========================================================================
   KELAS SAYA
   --------------------------------------------------------------------------
   Menampilkan daftar kelas yang diikuti, kelas aktif, serta form buat/gabung
   kelas lewat kode undangan. Setelah kelas aktif berubah, halaman dimuat ulang
   supaya seluruh data (mapel, tugas, jadwal, notifikasi, anggota) mengikuti
   kelas yang baru.
   ========================================================================== */

(function () {
    'use strict';

    const listEl = document.getElementById('kelasList');
    const detailEl = document.getElementById('kelasDetail');
    const statusEl = document.getElementById('kelasStatus');

    if (!listEl || !detailEl) return;

    const modalBuat = document.getElementById('modalBuatKelas');
    const modalGabung = document.getElementById('modalGabungKelas');
    const formBuat = document.getElementById('formBuatKelas');
    const formGabung = document.getElementById('formGabungKelas');
    const inputNama = document.getElementById('kelasNama');
    const inputKode = document.getElementById('kelasKode');
    const errorBuat = document.getElementById('kelasBuatError');
    const errorGabung = document.getElementById('kelasGabungError');

    let daftarKelas = [];
    let sesi = null;
    let sibuk = false;

    function api() {
        return window.ClasSpaceAPI || null;
    }

    function tampilkanStatus(pesan, jenis) {
        if (!statusEl) return;

        statusEl.textContent = pesan || '';
        statusEl.hidden = !pesan;
        statusEl.classList.toggle('kelasStatus--sukses', jenis === 'sukses');
        statusEl.classList.toggle('kelasStatus--gagal', jenis === 'gagal');
    }

    function tampilkanError(el, pesan) {
        if (!el) return;
        el.textContent = pesan || '';
        el.hidden = !pesan;
    }

    function kosongkan(el) {
        if (el) el.replaceChildren();
    }

    function buatEl(tag, kelas, teks) {
        const el = document.createElement(tag);
        if (kelas) el.className = kelas;
        if (teks !== undefined && teks !== null) el.textContent = teks;
        return el;
    }

    function kodeAktif() {
        return sesi && sesi.kelasId ? Number(sesi.kelasId) : 0;
    }

    function kelasAktif() {
        const id = kodeAktif();
        return daftarKelas.find(function (item) {
            return Number(item.id) === id;
        }) || null;
    }

    /* Angka pada banner "Ruang Kelas" mengikuti jumlah kelas yang diikuti. */
    function perbaruiHero() {
        const jumlah = document.getElementById('kelasHeroJumlah');
        if (jumlah) jumlah.textContent = String(daftarKelas.length);
    }

    /* ----------------------------------------------------------------------
       Daftar kelas
       ---------------------------------------------------------------------- */
    function renderDaftar() {
        kosongkan(listEl);
        perbaruiHero();

        if (!daftarKelas.length) {
            listEl.append(buatEl(
                'li',
                'list__item bordersmall',
                'Belum ada kelas. Buat kelas baru atau gabung dengan kode undangan.'
            ));
            return;
        }

        daftarKelas.forEach(function (kelas) {
            const li = buatEl('li', 'list__item kelasItem');
            const aktif = Number(kelas.id) === kodeAktif();

            if (aktif) li.classList.add('kelasItem--aktif');

            const tombol = buatEl('button', 'btn kelasItem__btn');
            tombol.type = 'button';
            tombol.dataset.kelasId = String(kelas.id);
            tombol.setAttribute('aria-current', aktif ? 'true' : 'false');

            const judul = buatEl('span', 'kelasItem__nama', kelas.nama);
            const meta = buatEl(
                'span',
                'kelasItem__meta',
                kelas.jabatan + ' \u00b7 ' + kelas.jumlahAnggota + ' anggota'
            );

            tombol.append(judul, meta);

            if (aktif) {
                tombol.append(buatEl('span', 'kelasItem__badge', 'Aktif'));
            }

            li.append(tombol);
            listEl.append(li);
        });
    }

    /* ----------------------------------------------------------------------
       Detail kelas aktif
       ---------------------------------------------------------------------- */
    function tombolAksi(label, kelas, aksi) {
        const tombol = buatEl('button', 'btn ' + kelas, label);
        tombol.type = 'button';
        tombol.dataset.aksi = aksi;
        return tombol;
    }

    function renderDetail() {
        kosongkan(detailEl);

        const kelas = kelasAktif();

        if (!kelas) {
            detailEl.append(buatEl(
                'p',
                'kelasKosong',
                'Belum ada kelas aktif. Buat kelas baru atau gabung memakai kode dari ketua kelas.'
            ));
            return;
        }

        const head = buatEl('div', 'kelasDetail__head');
        head.append(
            buatEl('h1', 'listTitle', kelas.nama),
            buatEl('p', 'kelasDetail__peran', 'Jabatan Anda: ' + kelas.jabatan)
        );

        const info = buatEl('dl', 'kelasInfo');
        const baris = [
            ['Kode undangan', kelas.kode],
            ['Jumlah anggota', String(kelas.jumlahAnggota) + ' orang'],
            ['Pemilik kelas', kelas.pemilikId === Number(sesi && sesi.id) ? 'Anda' : 'Anggota lain']
        ];

        baris.forEach(function (item) {
            info.append(buatEl('dt', null, item[0]), buatEl('dd', null, item[1]));
        });

        const aksi = buatEl('div', 'kelasDetail__aksi');
        aksi.append(tombolAksi('Salin Kode', 'btnAcc', 'salin-kode'));
        aksi.append(tombolAksi('Salin Link Undangan', 'btnKelasSekunder', 'salin-link'));
        aksi.append(tombolAksi('Lihat Anggota', 'btnKelasSekunder', 'anggota'));

        if (kelas.pemilikId === Number(sesi && sesi.id)) {
            aksi.append(tombolAksi('Hapus Kelas', 'btnKelasSekunder kelasBtn--bahaya', 'hapus'));
        } else {
            aksi.append(tombolAksi('Keluar Kelas', 'btnKelasSekunder kelasBtn--bahaya', 'keluar'));
        }

        detailEl.append(head, info, aksi);
    }

    function linkUndangan(kode) {
        return window.location.origin + '/login.html?kode=' +
            encodeURIComponent(kode) + '#daftar';
    }

    async function salinTeks(teks, pesanSukses) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(teks);
            } else {
                const area = document.createElement('textarea');
                area.value = teks;
                area.setAttribute('readonly', '');
                area.style.position = 'fixed';
                area.style.opacity = '0';
                document.body.append(area);
                area.select();
                document.execCommand('copy');
                area.remove();
            }

            tampilkanStatus(pesanSukses, 'sukses');
        } catch (error) {
            tampilkanStatus('Gagal menyalin. Salin manual: ' + teks, 'gagal');
        }
    }

    async function aktifkanKelas(id) {
        const client = api();

        if (!client || sibuk) return;

        sibuk = true;
        tampilkanStatus('Mengaktifkan kelas...', '');

        try {
            await client.post('/kelas/' + id + '/aktif', {});
            window.location.reload();
        } catch (error) {
            tampilkanStatus(error.message || 'Gagal mengaktifkan kelas.', 'gagal');
            sibuk = false;
        }
    }

    async function keluarKelas(id) {
        const client = api();

        if (!client || sibuk) return;

        if (!window.confirm('Keluar dari kelas ini? Anda bisa bergabung lagi dengan kode undangan.')) {
            return;
        }

        sibuk = true;
        tampilkanStatus('Keluar dari kelas...', '');

        try {
            await client.post('/kelas/' + id + '/keluar', {});
            window.location.reload();
        } catch (error) {
            tampilkanStatus(error.message || 'Gagal keluar dari kelas.', 'gagal');
            sibuk = false;
        }
    }

    async function hapusKelas(id, nama) {
        const client = api();

        if (!client || sibuk) return;

        if (!window.confirm('Hapus kelas "' + nama + '"? Semua mapel, tugas, jadwal, dan notifikasi kelas ini ikut terhapus.')) {
            return;
        }

        sibuk = true;
        tampilkanStatus('Menghapus kelas...', '');

        try {
            await client.del('/kelas/' + id);
            window.location.reload();
        } catch (error) {
            tampilkanStatus(error.message || 'Gagal menghapus kelas.', 'gagal');
            sibuk = false;
        }
    }

    /* ----------------------------------------------------------------------
       Modal buat / gabung (dua dialog terpisah)
       ---------------------------------------------------------------------- */
    function modalTerbuka() {
        return (modalBuat && !modalBuat.hidden) || (modalGabung && !modalGabung.hidden);
    }

    function bukaModal(modalEl, input) {
        if (!modalEl) return;

        modalEl.hidden = false;
        document.body.classList.add('modalTerbuka');

        if (input) input.focus();
    }

    function tutupModal(modalEl) {
        if (!modalEl) return;

        modalEl.hidden = true;

        if (!modalTerbuka()) {
            document.body.classList.remove('modalTerbuka');
        }
    }

    function bukaModalBuat() {
        tampilkanError(errorBuat, '');
        bukaModal(modalBuat, inputNama);
    }

    function bukaModalGabung() {
        tampilkanError(errorGabung, '');
        bukaModal(modalGabung, inputKode);
    }

    function tutupModalBuat() {
        tutupModal(modalBuat);
        if (formBuat) formBuat.reset();
        tampilkanError(errorBuat, '');
    }

    function tutupModalGabung() {
        tutupModal(modalGabung);
        if (formGabung) formGabung.reset();
        tampilkanError(errorGabung, '');
    }

    if (formBuat) {
        formBuat.addEventListener('submit', async function (event) {
            event.preventDefault();

            const client = api();
            const nama = inputNama ? inputNama.value.trim() : '';

            tampilkanError(errorBuat, '');

            if (!client) {
                tampilkanError(errorBuat, 'Server tidak tersedia. Jalankan npm start.');
                return;
            }

            if (nama.length < 3) {
                tampilkanError(errorBuat, 'Nama kelas minimal 3 karakter.');
                return;
            }

            const tombol = document.getElementById('kelasBuatSimpan');
            if (tombol) tombol.disabled = true;

            try {
                await client.post('/kelas', { nama: nama });
                window.location.reload();
            } catch (error) {
                tampilkanError(errorBuat, error.message || 'Gagal membuat kelas.');
            } finally {
                if (tombol) tombol.disabled = false;
            }
        });
    }

    if (formGabung) {
        formGabung.addEventListener('submit', async function (event) {
            event.preventDefault();

            const client = api();
            const kode = inputKode ? inputKode.value.trim() : '';

            tampilkanError(errorGabung, '');

            if (!client) {
                tampilkanError(errorGabung, 'Server tidak tersedia. Jalankan npm start.');
                return;
            }

            if (!kode) {
                tampilkanError(errorGabung, 'Kode kelas wajib diisi.');
                return;
            }

            const tombol = document.getElementById('kelasGabungSimpan');
            if (tombol) tombol.disabled = true;

            try {
                await client.post('/kelas/gabung', { kode: kode });
                window.location.reload();
            } catch (error) {
                tampilkanError(errorGabung, error.message || 'Gagal bergabung ke kelas.');
            } finally {
                if (tombol) tombol.disabled = false;
            }
        });
    }

    /* ----------------------------------------------------------------------
       Event listener
       ---------------------------------------------------------------------- */
    listEl.addEventListener('click', function (event) {
        const tombol = event.target.closest('[data-kelas-id]');

        if (!tombol) return;

        const id = Number(tombol.dataset.kelasId);

        if (!id || id === kodeAktif()) return;

        aktifkanKelas(id);
    });

    detailEl.addEventListener('click', function (event) {
        const tombol = event.target.closest('[data-aksi]');
        const kelas = kelasAktif();

        if (!tombol || !kelas) return;

        const aksi = tombol.dataset.aksi;

        if (aksi === 'salin-kode') {
            salinTeks(kelas.kode, 'Kode kelas disalin.');
        } else if (aksi === 'salin-link') {
            salinTeks(linkUndangan(kelas.kode), 'Link undangan disalin.');
        } else if (aksi === 'anggota') {
            window.location.href = 'anggota.html';
        } else if (aksi === 'keluar') {
            keluarKelas(kelas.id);
        } else if (aksi === 'hapus') {
            hapusKelas(kelas.id, kelas.nama);
        }
    });

    const btnBuat = document.getElementById('btnBuatKelas');
    const btnGabung = document.getElementById('btnGabungKelas');

    if (btnBuat) btnBuat.addEventListener('click', bukaModalBuat);
    if (btnGabung) btnGabung.addEventListener('click', bukaModalGabung);

    if (modalBuat) {
        modalBuat.addEventListener('click', function (event) {
            if (event.target.closest('[data-tutup-kelas]')) tutupModalBuat();
        });
    }

    if (modalGabung) {
        modalGabung.addEventListener('click', function (event) {
            if (event.target.closest('[data-tutup-kelas]')) tutupModalGabung();
        });
    }

    document.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape') return;

        if (modalBuat && !modalBuat.hidden) {
            tutupModalBuat();
        } else if (modalGabung && !modalGabung.hidden) {
            tutupModalGabung();
        }
    });

    /* ----------------------------------------------------------------------
       Muat data
       ---------------------------------------------------------------------- */
    async function muat() {
        const client = api();

        if (!client) {
            tampilkanStatus('Server tidak tersedia. Jalankan npm start.', 'gagal');
            return;
        }

        try {
            const hasil = await Promise.all([
                client.get('/kelas'),
                client.get('/auth/me')
            ]);

            daftarKelas = Array.isArray(hasil[0]) ? hasil[0] : [];
            sesi = hasil[1] || null;

            renderDaftar();
            renderDetail();
        } catch (error) {
            tampilkanStatus(error.message || 'Gagal memuat daftar kelas.', 'gagal');
        }
    }

    muat();
})();
