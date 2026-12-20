/* ==========================================================================
   HALAMAN KONFIGURASI
   --------------------------------------------------------------------------
   Hanya bisa dipakai oleh peran yang punya izin `mapel`, `jadwal`, atau
   `notifikasi` (saat ini Ketua Kelas dan Wakil Ketua Kelas).

   Halaman ini memakai data dari GET /api/bootstrap lalu mengirim perubahan ke:
     POST/PATCH/DELETE /api/mapel
     POST/PATCH/DELETE /api/jadwal
     POST/PATCH/DELETE /api/notifikasi
   ========================================================================== */

(function () {
    'use strict';

    const api = window.ClasSpaceAPI;
    const HARI_CADANGAN = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

    const KATEGORI = {
        mapel: {
            judul: 'Mata Pelajaran',
            deskripsi: '',
            label: 'Mata pelajaran',
            tambah: 'Tambah Mata Pelajaran',
            lihat: 'index.html#tugasId',
            lihatLabel: 'Buka halaman Tugas',
            path: '/mapel'
        },
        jadwal: {
            judul: 'Jadwal KBM',
            deskripsi: '',
            label: 'Jadwal',
            tambah: 'Tambah Jadwal',
            lihat: 'index.html#jadwalId',
            lihatLabel: 'Buka halaman Jadwal',
            path: '/jadwal'
        },
        notifikasi: {
            judul: 'Notifikasi',
            deskripsi: '',
            label: 'Notifikasi',
            tambah: 'Tambah Notifikasi',
            lihat: 'index.html#notifId',
            lihatLabel: 'Buka halaman Notifikasi',
            path: '/notifikasi'
        }
    };

    let dataAwal = null;
    let daftarHari = HARI_CADANGAN.slice();
    let jumlahJam = 10;
    let kategoriAktif = 'mapel';
    let mode = 'tambah';
    let idEdit = null;
    let idKategoriEdit = null;
    let timerStatus = null;
    let timerKategoriStatus = null;

    const el = {};

    /* ----------------------------------------------------------------------
       Utilitas kecil
       ---------------------------------------------------------------------- */
    function buat(tag, kelas, teks) {
        const node = document.createElement(tag);

        if (kelas) node.className = kelas;
        if (teks !== undefined) node.textContent = teks;

        return node;
    }

    function nilai(id) {
        const input = document.getElementById(id);
        if (!input) return '';
        if (typeof input.value === 'string') return input.value.trim();
        return '';
    }

    function ringkas(teks, maks) {
        const isi = String(teks || '').trim();

        if (isi.length <= maks) return isi;
        return isi.slice(0, maks - 1).trimEnd() + '…';
    }

    function siapkanElemen() {
        el.layout = document.getElementById('konfigurasiLayout');
        el.state = document.getElementById('konfigurasiState');
        el.stateJudul = document.getElementById('konfigurasiStateJudul');
        el.stateTeks = document.getElementById('konfigurasiStateTeks');
        el.user = document.getElementById('konfigurasiUser');

        el.judul = document.getElementById('konfigurasiPanelJudul') ||
            document.getElementById('konfigurasiJudul');
        el.deskripsi = document.getElementById('konfigurasiDeskripsi');
        el.lihat = document.getElementById('konfigurasiLihat');
        el.tambah = document.getElementById('konfigurasiTambah');
        el.kelolaKategori = document.getElementById('konfigurasiKelolaKategori');
        el.daftar = document.getElementById('konfigurasiDaftar');
        el.status = document.getElementById('konfigurasiStatus');

        el.jumlah = {
            mapel: document.getElementById('jumlahMapel'),
            jadwal: document.getElementById('jumlahJadwal'),
            notifikasi: document.getElementById('jumlahNotifikasi')
        };

        el.modal = document.getElementById('modalKonfigurasi');
        el.modalJudul = document.getElementById('modalKonfigurasiJudul');
        el.form = document.getElementById('formKonfigurasi');
        el.fields = document.getElementById('konfigurasiFields');
        el.formError = document.getElementById('konfigurasiFormError');
        el.simpan = document.getElementById('konfigurasiSimpan');

        el.modalKategori = document.getElementById('modalKategori');
        el.formKategori = document.getElementById('formKategori');
        el.kategoriDaftar = document.getElementById('kategoriDaftar');
        el.kategoriNama = document.getElementById('kategoriNama');
        el.kategoriError = document.getElementById('kategoriError');
        el.kategoriStatus = document.getElementById('kategoriStatus');
        el.kategoriSimpan = document.getElementById('kategoriSimpan');
        el.kategoriBatal = document.getElementById('kategoriBatal');

        document.querySelectorAll('[data-kategori]').forEach(function (tombol) {
            tombol.addEventListener('click', function () {
                pilihKategori(tombol.dataset.kategori);
            });
        });

        el.tambah.addEventListener('click', function () {
            bukaModal('tambah');
        });

        el.kelolaKategori.addEventListener('click', bukaModalKategori);

        el.formKategori.addEventListener('submit', simpanKategori);

        el.kategoriBatal.addEventListener('click', function () {
            aturFormKategori(null);
        });

        el.kategoriDaftar.addEventListener('click', function (event) {
            const tombol = event.target.closest('button[data-kategori-aksi]');

            if (!tombol) return;

            if (tombol.dataset.kategoriAksi === 'edit') {
                aturFormKategori(tombol.dataset.id);
            } else {
                hapusKategori(tombol.dataset.id);
            }
        });

        el.daftar.addEventListener('click', function (event) {
            const tombol = event.target.closest('button[data-aksi]');
            if (!tombol) return;

            if (tombol.dataset.aksi === 'edit') {
                bukaModal('edit', tombol.dataset.id);
            } else {
                hapusItem(tombol.dataset.id);
            }
        });

        el.form.addEventListener('submit', simpan);

        document.querySelectorAll('[data-tutup-konfigurasi]').forEach(function (node) {
            node.addEventListener('click', tutupModal);
        });

        document.querySelectorAll('[data-tutup-kategori]').forEach(function (node) {
            node.addEventListener('click', tutupModalKategori);
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                tutupModal();
                tutupModalKategori();
            }
        });
    }

    function tampilkanState(judul, teks, gagal) {
        el.layout.hidden = true;
        el.state.hidden = false;
        el.state.classList.toggle('konfigurasiState--error', Boolean(gagal));
        el.stateJudul.textContent = judul;
        el.stateTeks.textContent = teks;
    }

    /* ----------------------------------------------------------------------
       Data & render
       ---------------------------------------------------------------------- */
    function ambilDaftar(kategori) {
        const jenis = kategori || kategoriAktif;

        if (!dataAwal) return [];
        if (jenis === 'mapel') return dataAwal.mapel || [];
        if (jenis === 'jadwal') return (dataAwal.jadwal && dataAwal.jadwal.items) || [];
        return dataAwal.notifikasi || [];
    }

    function daftarKategori() {
        return dataAwal && Array.isArray(dataAwal.kategori) ? dataAwal.kategori : [];
    }

    function cariKategori(id) {
        return daftarKategori().find(function (kat) {
            return String(kat.id) === String(id);
        }) || null;
    }

    function cariItem(id) {
        return ambilDaftar().find(function (item) {
            return String(item.id) === String(id);
        }) || null;
    }

    function renderNav() {
        el.jumlah.mapel.textContent = ambilDaftar('mapel').length;
        el.jumlah.jadwal.textContent = ambilDaftar('jadwal').length;
        el.jumlah.notifikasi.textContent = ambilDaftar('notifikasi').length;

        document.querySelectorAll('[data-kategori]').forEach(function (tombol) {
            tombol.setAttribute(
                'aria-pressed',
                tombol.dataset.kategori === kategoriAktif ? 'true' : 'false'
            );
        });
    }

    function pilihKategori(kategori) {
        if (!KATEGORI[kategori]) return;

        kategoriAktif = kategori;
        renderNav();
        renderPanel();
    }

    function renderPanel() {
        const info = KATEGORI[kategoriAktif];

        el.judul.textContent = info.judul;
        el.deskripsi.textContent = info.deskripsi;
        el.lihat.href = info.lihat;
        el.lihat.textContent = info.lihatLabel;
        el.tambah.textContent = info.tambah;
        el.kelolaKategori.hidden = kategoriAktif !== 'mapel';
        el.status.hidden = true;
        el.daftar.replaceChildren();

        const daftar = ambilDaftar();

        if (!daftar.length) {
            el.daftar.append(buat(
                'p',
                'konfigurasiKosong',
                'Belum ada ' + info.judul
            ));
            return;
        }

        daftar.forEach(function (item) {
            el.daftar.append(buatItem(item));
        });
    }

    function buatItem(item) {
        const artikel = buat('article', 'konfigurasiItem');
        const utama = buat('div', 'konfigurasiItem__utama');
        let judul = item.nama || item.judul || '(tanpa judul)';
        let meta = '';

        if (kategoriAktif === 'mapel') {
            const jumlahTugas = Array.isArray(item.tugas) ? item.tugas.length : 0;

            meta = 'Kategori: ' + (item.kategori || 'Tanpa kategori') +
                ' · Guru: ' + (item.guru || '-') +
                ' · Hari: ' + (item.hari || '-') +
                ' · ' + jumlahTugas + ' tugas';
        } else if (kategoriAktif === 'jadwal') {
            const akhir = Number(item.mulai) + Number(item.panjang) - 1;

            meta = (item.hari || '-') + ' · Jam ke-' + item.mulai +
                (Number(item.panjang) > 1 ? ' s.d. ' + akhir : '');
        } else {
            utama.append(buat(
                'span',
                'konfigurasiItem__badge',
                item.kategori || 'Pengumuman'
            ));

            meta = (item.pengirim || 'Tanpa pengirim') +
                (item.waktu ? ' · ' + item.waktu : '');
        }

        utama.append(buat('h2', 'konfigurasiItem__judul', judul));
        utama.append(buat('p', 'konfigurasiItem__meta', meta));

        if (kategoriAktif === 'notifikasi' && item.isi) {
            utama.append(buat('p', 'konfigurasiItem__isi', ringkas(item.isi, 260)));
        }

        const aksi = buat('div', 'konfigurasiItem__aksi');

        const edit = buat('button', 'btn konfigurasiBtn konfigurasiBtn--ghost', 'Edit');
        edit.type = 'button';
        edit.dataset.aksi = 'edit';
        edit.dataset.id = item.id;

        const hapus = buat('button', 'btn konfigurasiBtn konfigurasiBtn--danger', 'Hapus');
        hapus.type = 'button';
        hapus.dataset.aksi = 'hapus';
        hapus.dataset.id = item.id;

        aksi.append(edit, hapus);
        artikel.append(utama, aksi);

        return artikel;
    }

    function tampilkanStatus(pesan, gagal) {
        el.status.textContent = pesan;
        el.status.hidden = false;
        el.status.classList.toggle('konfigurasiStatus--error', Boolean(gagal));

        clearTimeout(timerStatus);
        timerStatus = setTimeout(function () {
            el.status.hidden = true;
        }, 5000);
    }

    function perbaruiDatalistKategoriNotif() {
        const datalist = document.getElementById('konfigurasiKategoriList');
        if (!datalist) return;

        const defaultKategori = ['Pengumuman', 'Tugas', 'Jadwal', 'Nilai'];
        const semuaKategori = new Set(defaultKategori);

        const notifList = (dataAwal && dataAwal.notifikasi) || [];
        notifList.forEach(function (n) {
            if (n && n.kategori && typeof n.kategori === 'string') {
                const kat = n.kategori.trim();
                if (kat) semuaKategori.add(kat);
            }
        });

        datalist.replaceChildren();
        semuaKategori.forEach(function (kat) {
            const opt = document.createElement('option');
            opt.value = kat;
            datalist.append(opt);
        });
    }

    async function muatUlangData() {
        try {
            dataAwal = await api.get('/bootstrap');
            daftarHari = (dataAwal && dataAwal.jadwal && dataAwal.jadwal.hari) || HARI_CADANGAN;
            jumlahJam = Number(dataAwal && dataAwal.jadwal && dataAwal.jadwal.jumlahJam) || 10;
            perbaruiDatalistKategoriNotif();
            renderNav();
            renderPanel();
            /* Data kosong bukan error: tampilkan pesan informatif. */
            if (!dataAwal || (!dataAwal.mapel && !dataAwal.jadwal && !dataAwal.notifikasi)) {
                tampilkanState('Tidak ada data konfigurasi', 'Server merespon tetapi tidak ada data. Silakan tambahkan via panel.', false);
            }
            if (el.modalKategori && !el.modalKategori.hidden) renderKategori();
        } catch (error) {
            const errMsg = (error && error.message) ? error.message : 'Tidak dapat terhubung ke server.';
            tampilkanState('Gagal memuat konfigurasi', errMsg, true);
            console.error('muatUlangData error:', error);
        }
    }

    /* ----------------------------------------------------------------------
       Modal & form
       ---------------------------------------------------------------------- */
    function buatField(opsi) {
        const label = buat(
            'label',
            'profilForm__field' + (opsi.full ? ' profilForm__field--full' : '')
        );
        label.setAttribute('for', opsi.id);
        label.append(document.createTextNode(opsi.label));

        let input;

        if (opsi.tag === 'textarea') {
            input = document.createElement('textarea');
            input.rows = opsi.rows || 5;
        } else if (opsi.tag === 'select') {
            input = document.createElement('select');

            (opsi.options || []).forEach(function (nilaiOpsi) {
                const option = document.createElement('option');

                if (nilaiOpsi && typeof nilaiOpsi === 'object') {
                    option.value = nilaiOpsi.value;
                    option.textContent = nilaiOpsi.label;
                } else {
                    option.value = nilaiOpsi;
                    option.textContent = nilaiOpsi;
                }

                input.append(option);
            });
        } else {
            input = document.createElement('input');
            input.type = opsi.type || 'text';
        }

        input.id = opsi.id;

        if (opsi.name) input.name = opsi.name;
        if (opsi.maxlength) input.maxLength = opsi.maxlength;
        if (opsi.min !== undefined) input.min = opsi.min;
        if (opsi.max !== undefined) input.max = opsi.max;
        if (opsi.placeholder && input.tagName !== 'INPUT') input.placeholder = opsi.placeholder;
        if (opsi.list) input.setAttribute('list', opsi.list);
        if (opsi.required) input.required = true;
        if (opsi.value !== undefined && opsi.value !== null) input.value = opsi.value;

        label.append(input);

        if (opsi.hint) {
            label.append(buat('span', 'profilForm__hint', opsi.hint));
        }

        el.fields.append(label);
        return input;
    }

    function isiFieldMapel(item) {
        buatField({
            id: 'konfigurasiNama',
            label: 'Nama mata pelajaran',
            maxlength: 120,
            required: true,
            list: 'mapelTemplateList',
            value: item ? item.nama : ''
        });
        buatField({
            id: 'konfigurasiGuru',
            label: 'Nama guru',
            maxlength: 120,
            value: item ? item.guru : ''
        });

        buatField({
            id: 'konfigurasiHari',
            label: 'Hari',
            tag: 'select',
            options: daftarHari,
            required: true,
            value: item && item.hari ? item.hari : daftarHari[0]
        });

        const opsiKategori = [{ value: '', label: '— Tanpa kategori —' }].concat(
            daftarKategori().map(function (kat) {
                return { value: String(kat.id), label: kat.nama };
            })
        );

        buatField({
            id: 'konfigurasiKategoriMapel',
            label: 'Kategori',
            tag: 'select',
            options: opsiKategori,
            hint: 'Kategori tampil sebagai dropdown di halaman Tugas.',
            value: item && item.kategoriId ? String(item.kategoriId) : ''
        });
    }

    /* Hari mata pelajaran dipakai sebagai nilai awal "Hari" saat menambah
       jadwal, supaya jadwal baru mengikuti hari mapel yang dipilih. */
    function hariMapel(nama) {
        const daftar = (dataAwal && Array.isArray(dataAwal.mapel)) ? dataAwal.mapel : [];
        const mapel = daftar.find(function (item) {
            return item && item.nama === nama;
        });

        return mapel && mapel.hari ? mapel.hari : '';
    }

    function isiFieldJadwal(item) {
        /* Nama jadwal dipilih dari daftar mata pelajaran. Kalau mapel belum
           ada, kembali ke input teks supaya jadwal tetap bisa dibuat. */
        const daftarNamaMapel = (dataAwal && Array.isArray(dataAwal.mapel) ? dataAwal.mapel : [])
            .map(function (mapel) { return mapel && mapel.nama ? mapel.nama : ''; })
            .filter(function (nama) { return nama; });

        /* Saat mengedit jadwal lama yang namanya tidak ada di daftar mapel,
           namanya tetap dimasukkan agar tidak hilang saat disimpan. */
        if (item && item.nama && daftarNamaMapel.indexOf(item.nama) === -1) {
            daftarNamaMapel.unshift(item.nama);
        }

        let namaJadwal = null;

        if (daftarNamaMapel.length) {
            namaJadwal = buatField({
                id: 'konfigurasiNama',
                label: 'Mata pelajaran',
                tag: 'select',
                options: daftarNamaMapel,
                required: true,
                value: item && item.nama ? item.nama : daftarNamaMapel[0]
            });
        } else {
            namaJadwal = buatField({
                id: 'konfigurasiNama',
                label: 'Nama kegiatan / mata pelajaran',
                maxlength: 120,
                required: true,
                value: item ? item.nama : ''
            });
        }

        const namaAwal = item && item.nama ? item.nama : (daftarNamaMapel[0] || '');
        const hariAwal = item && item.hari
            ? item.hari
            : (hariMapel(namaAwal) || daftarHari[0]);

        const hariJadwal = buatField({
            id: 'konfigurasiHari',
            label: 'Hari',
            tag: 'select',
            options: daftarHari,
            required: true,
            value: hariAwal
        });

        /* Saat mata pelajaran diganti, Hari ikut menyesuaikan. */
        if (namaJadwal && hariJadwal) {
            namaJadwal.addEventListener('change', function () {
                const hari = hariMapel(namaJadwal.value);
                if (hari) hariJadwal.value = hari;
            });
        }
        buatField({
            id: 'konfigurasiMulai',
            label: 'Jam mulai',
            type: 'number',
            min: 1,
            max: jumlahJam,
            required: true,
            value: item ? item.mulai : 1
        });
        buatField({
            id: 'konfigurasiPanjang',
            label: 'Panjang (jumlah jam)',
            type: 'number',
            min: 1,
            max: jumlahJam,
            required: true,
            hint: 'Jam terakhir yang diizinkan: jam ke-' + jumlahJam + '.',
            value: item ? item.panjang : 1
        });
    }

    function isiFieldNotifikasi(item) {
        buatField({
            id: 'konfigurasiKategori',
            name: 'kategori',
            label: 'Kategori',
            maxlength: 40,
            list: 'konfigurasiKategoriList',
            value: item && item.kategori ? item.kategori : 'Pengumuman'
        });
        buatField({
            id: 'konfigurasiPengirim',
            name: 'pengirim',
            label: 'Pengirim',
            maxlength: 120,
            value: item
                ? item.pengirim
                : ((dataAwal && dataAwal.sesi && (dataAwal.sesi.jabatan || dataAwal.sesi.nama)) || '')
        });
        buatField({
            id: 'konfigurasiNotifJudul',
            name: 'judul',
            label: 'Judul',
            full: true,
            maxlength: 200,
            required: true,
            value: item ? item.judul : ''
        });
        buatField({
            id: 'konfigurasiIsi',
            name: 'isi',
            label: 'Isi notifikasi',
            tag: 'textarea',
            full: true,
            rows: 6,
            required: true,
            placeholder: 'Tulis isi pengumuman atau pemberitahuan di sini...',
            value: item ? item.isi : ''
        });
    }

    function bukaModal(modeBaru, id) {
        const info = KATEGORI[kategoriAktif];
        const item = modeBaru === 'edit' ? cariItem(id) : null;

        if (modeBaru === 'edit' && !item) {
            tampilkanStatus('Data yang ingin diedit tidak ditemukan.', true);
            return;
        }

        mode = modeBaru;
        idEdit = item ? item.id : null;

        el.modalJudul.textContent = (mode === 'edit' ? 'Edit ' : 'Tambah ') + info.judul;
        el.formError.textContent = '';
        el.formError.hidden = true;
        el.fields.replaceChildren();

        if (kategoriAktif === 'mapel') {
            isiFieldMapel(item);
        } else if (kategoriAktif === 'jadwal') {
            isiFieldJadwal(item);
        } else {
            isiFieldNotifikasi(item);
        }

        aturSimpan(false);
        el.modal.hidden = false;
        aturBodyModal();

        const pertama = el.fields.querySelector('input, textarea, select');
        if (pertama) pertama.focus();
    }

    function tutupModal() {
        if (!el.modal || el.modal.hidden) return;

        el.modal.hidden = true;
        aturBodyModal();
        el.fields.replaceChildren();
        el.formError.hidden = true;
        idEdit = null;
    }

    /* Body hanya dikunci scroll selama salah satu modal masih terbuka. */
    function aturBodyModal() {
        const terbuka = (el.modal && !el.modal.hidden) ||
            (el.modalKategori && !el.modalKategori.hidden);

        document.body.classList.toggle('modalTerbuka', Boolean(terbuka));
    }

    function tampilkanFormError(pesan) {
        el.formError.textContent = pesan;
        el.formError.hidden = false;
    }

    function aturSimpan(sibuk) {
        if (!el.simpan) return;

        el.simpan.disabled = sibuk;
        el.simpan.textContent = sibuk ? 'Menyimpan...' : 'Simpan';
    }

    /* Pemeriksaan bentrok di sisi klien supaya error muncul lebih cepat.
       Server tetap memeriksa ulang sebagai sumber kebenaran. */
    function cariJadwalBentrokLokal(hari, mulai, panjang, kecualiId) {
        const items = (dataAwal && dataAwal.jadwal && dataAwal.jadwal.items) || [];
        const akhir = mulai + panjang - 1;

        return items.filter(function (item) {
            if (kecualiId && String(item.id) === String(kecualiId)) return false;
            if (item.hari !== hari) return false;

            const itemAkhir = Number(item.mulai) + Number(item.panjang) - 1;
            return Number(item.mulai) <= akhir && itemAkhir >= mulai;
        });
    }

    function pesanJadwalBentrok(daftar) {
        const rincian = daftar.map(function (item) {
            const akhir = Number(item.mulai) + Number(item.panjang) - 1;
            const jam = akhir > Number(item.mulai)
                ? 'jam ' + item.mulai + ' - ' + akhir
                : 'jam ' + item.mulai;

            return '"' + item.nama + '" (' + item.hari + ', ' + jam + ')';
        }).join(', ');

        return 'Jadwal bentrok dengan ' + rincian + '. Pilih jam lain.';
    }

    function kumpulkanData() {
        if (kategoriAktif === 'mapel') {
            const nama = nilai('konfigurasiNama');

            if (!nama) {
                tampilkanFormError('Nama mata pelajaran wajib diisi.');
                document.getElementById('konfigurasiNama').focus();
                return null;
            }

            return {
                nama: nama,
                guru: nilai('konfigurasiGuru'),
                jam: nilai('konfigurasiJam'),
                hari: nilai('konfigurasiHari'),
                kategoriId: nilai('konfigurasiKategoriMapel')
                    ? Number(nilai('konfigurasiKategoriMapel'))
                    : null
            };
        }

        if (kategoriAktif === 'jadwal') {
            const nama = nilai('konfigurasiNama');
            const mulai = Number(nilai('konfigurasiMulai'));
            const panjang = Number(nilai('konfigurasiPanjang'));

            if (!nama) {
                tampilkanFormError('Nama kegiatan/jadwal wajib diisi.');
                document.getElementById('konfigurasiNama').focus();
                return null;
            }

            if (!Number.isInteger(mulai) || mulai < 1 || mulai > jumlahJam) {
                tampilkanFormError('Jam mulai harus antara 1 dan ' + jumlahJam + '.');
                document.getElementById('konfigurasiMulai').focus();
                return null;
            }

            if (!Number.isInteger(panjang) || panjang < 1) {
                tampilkanFormError('Panjang jam minimal 1.');
                document.getElementById('konfigurasiPanjang').focus();
                return null;
            }

            if (mulai + panjang - 1 > jumlahJam) {
                tampilkanFormError(
                    'Jadwal melewati jam terakhir (maksimal jam ' + jumlahJam + ').'
                );
                document.getElementById('konfigurasiPanjang').focus();
                return null;
            }

            const hari = nilai('konfigurasiHari');
            const bentrok = cariJadwalBentrokLokal(hari, mulai, panjang, idEdit);

            if (bentrok.length) {
                tampilkanFormError(pesanJadwalBentrok(bentrok));
                document.getElementById('konfigurasiMulai').focus();
                return null;
            }

            return {
                nama: nama,
                hari: hari,
                mulai: mulai,
                panjang: panjang
            };
        }

        const judul = nilai('konfigurasiNotifJudul') || nilai('konfigurasiJudul');
        const isi = nilai('konfigurasiIsi');

        if (!judul) {
            tampilkanFormError('Judul notifikasi wajib diisi.');
            const inputJudul = document.getElementById('konfigurasiNotifJudul') ||
                document.getElementById('konfigurasiJudul');
            if (inputJudul && typeof inputJudul.focus === 'function') inputJudul.focus();
            return null;
        }

        if (!isi) {
            tampilkanFormError('Isi notifikasi wajib diisi.');
            const inputIsi = document.getElementById('konfigurasiIsi');
            if (inputIsi && typeof inputIsi.focus === 'function') inputIsi.focus();
            return null;
        }

        return {
            kategori: nilai('konfigurasiKategori') || 'Pengumuman',
            pengirim: nilai('konfigurasiPengirim'),
            judul: judul,
            isi: isi
        };
    }

    async function simpan(event) {
        event.preventDefault();
        el.formError.hidden = true;
        el.formError.textContent = '';

        const data = kumpulkanData();
        if (!data) return;

        const info = KATEGORI[kategoriAktif];
        const sedangEdit = mode === 'edit';

        aturSimpan(true);

        try {
            if (sedangEdit) {
                await api.patch(info.path + '/' + encodeURIComponent(idEdit), data);
            } else {
                await api.post(info.path, data);
            }

            await muatUlangData();
            tutupModal();
            tampilkanStatus(
                info.label + (sedangEdit ? ' berhasil diperbarui.' : ' berhasil ditambahkan.')
            );
        } catch (error) {
            tampilkanFormError(error.message || 'Gagal menyimpan data.');
        } finally {
            aturSimpan(false);
        }
    }

    async function hapusItem(id) {
        const info = KATEGORI[kategoriAktif];
        const item = cariItem(id);
        const nama = item ? (item.nama || item.judul || 'item ini') : 'item ini';

        let pesan = 'Hapus ' + info.label.toLowerCase() + ' "' + nama + '"?';

        if (kategoriAktif === 'mapel') {
            pesan = 'Hapus mata pelajaran "' + nama +
                '"? Semua tugas di dalamnya juga akan terhapus.';
        }

        if (!window.confirm(pesan)) return;

        try {
            await api.del(info.path + '/' + encodeURIComponent(id));
            await muatUlangData();
            tampilkanStatus(info.label + ' berhasil dihapus.');
        } catch (error) {
            tampilkanStatus('Gagal menghapus: ' + (error.message || 'kesalahan server'), true);
        }
    }

    /* ----------------------------------------------------------------------
       Kategori mata pelajaran
       ---------------------------------------------------------------------- */
    function renderKategori() {
        el.kategoriDaftar.replaceChildren();

        const daftar = daftarKategori();

        if (!daftar.length) {
            el.kategoriDaftar.append(buat(
                'p',
                'konfigurasiKosong',
                'Belum ada kategori.'
            ));
            return;
        }

        daftar.forEach(function (kat) {
            const baris = buat('div', 'konfigurasiKategori__item');
            const utama = buat('div', 'konfigurasiKategori__utama');

            utama.append(buat('span', 'konfigurasiKategori__nama', kat.nama));
            utama.append(buat(
                'span',
                'konfigurasiKategori__jumlah',
                (kat.jumlah || 0) + ' mata pelajaran'
            ));

            const aksi = buat('div', 'konfigurasiItem__aksi');

            const edit = buat('button', 'btn konfigurasiBtn konfigurasiBtn--ghost', 'Edit');
            edit.type = 'button';
            edit.dataset.kategoriAksi = 'edit';
            edit.dataset.id = kat.id;

            const hapus = buat('button', 'btn konfigurasiBtn konfigurasiBtn--danger', 'Hapus');
            hapus.type = 'button';
            hapus.dataset.kategoriAksi = 'hapus';
            hapus.dataset.id = kat.id;

            aksi.append(edit, hapus);
            baris.append(utama, aksi);
            el.kategoriDaftar.append(baris);
        });
    }

    function tampilkanStatusKategori(pesan, gagal) {
        el.kategoriStatus.textContent = pesan;
        el.kategoriStatus.hidden = false;
        el.kategoriStatus.classList.toggle('konfigurasiStatus--error', Boolean(gagal));

        clearTimeout(timerKategoriStatus);
        timerKategoriStatus = setTimeout(function () {
            el.kategoriStatus.hidden = true;
        }, 5000);
    }

    /* id = null -> mode tambah; id lain -> mode edit. */
    function aturFormKategori(id) {
        const kategori = id ? cariKategori(id) : null;

        idKategoriEdit = kategori ? kategori.id : null;
        el.kategoriError.hidden = true;
        el.kategoriNama.value = kategori ? kategori.nama : '';
        el.kategoriSimpan.textContent = kategori ? 'Simpan' : 'Tambah';
        el.kategoriBatal.hidden = !kategori;

        if (!el.modalKategori.hidden) el.kategoriNama.focus();
    }

    function bukaModalKategori() {
        idKategoriEdit = null;
        el.kategoriError.hidden = true;
        el.kategoriStatus.hidden = true;
        el.kategoriNama.value = '';
        el.kategoriSimpan.textContent = 'Tambah';
        el.kategoriBatal.hidden = true;

        renderKategori();

        el.modalKategori.hidden = false;
        aturBodyModal();
        el.kategoriNama.focus();
    }

    function tutupModalKategori() {
        if (!el.modalKategori || el.modalKategori.hidden) return;

        el.modalKategori.hidden = true;
        aturBodyModal();
        el.kategoriDaftar.replaceChildren();
        el.kategoriError.hidden = true;
        el.kategoriStatus.hidden = true;
        idKategoriEdit = null;
    }

    async function simpanKategori(event) {
        event.preventDefault();
        el.kategoriError.hidden = true;

        const nama = el.kategoriNama.value.trim();
        const sedangEdit = Boolean(idKategoriEdit);

        if (!nama) {
            el.kategoriError.textContent = 'Nama kategori wajib diisi.';
            el.kategoriError.hidden = false;
            el.kategoriNama.focus();
            return;
        }

        el.kategoriSimpan.disabled = true;

        try {
            if (sedangEdit) {
                await api.patch('/kategori/' + encodeURIComponent(idKategoriEdit), { nama: nama });
            } else {
                await api.post('/kategori', { nama: nama });
            }

            await muatUlangData();
            renderKategori();
            aturFormKategori(null);
            tampilkanStatusKategori(
                'Kategori berhasil ' + (sedangEdit ? 'diperbarui.' : 'ditambahkan.')
            );
        } catch (error) {
            el.kategoriError.textContent = error.message || 'Gagal menyimpan kategori.';
            el.kategoriError.hidden = false;
        } finally {
            el.kategoriSimpan.disabled = false;
        }
    }

    async function hapusKategori(id) {
        const kategori = cariKategori(id);

        if (!kategori) {
            tampilkanStatusKategori('Kategori tidak ditemukan.', true);
            return;
        }

        const jumlah = Number(kategori.jumlah) || 0;
        const pesan = 'Hapus kategori "' + kategori.nama + '"?' +
            (jumlah
                ? ' ' + jumlah + ' mata pelajaran di dalamnya tetap ada dan menjadi tanpa kategori.'
                : '');

        if (!window.confirm(pesan)) return;

        try {
            await api.del('/kategori/' + encodeURIComponent(id));
            await muatUlangData();

            if (idKategoriEdit && String(idKategoriEdit) === String(id)) {
                aturFormKategori(null);
            }

            renderKategori();
            tampilkanStatusKategori('Kategori berhasil dihapus.');
        } catch (error) {
            tampilkanStatusKategori(
                'Gagal menghapus kategori: ' + (error.message || 'kesalahan server'),
                true
            );
        }
    }

    /* ----------------------------------------------------------------------
       Mulai
       ---------------------------------------------------------------------- */
    async function mulai() {
        siapkanElemen();

        if (!api) {
            tampilkanState(
                'Mode statis',
                'Halaman konfigurasi membutuhkan server. Jalankan "npm start" lalu buka ' +
                    'http://localhost:3000/konfigurasi.html.',
                true
            );
            return;
        }

        try {
            const data = await api.get('/bootstrap');
            const sesi = data.sesi || {};
            const izin = Array.isArray(sesi.izin) ? sesi.izin : [];
            const boleh = ['mapel', 'jadwal', 'notifikasi'].some(function (aksi) {
                return izin.indexOf(aksi) !== -1;
            });

            if (!boleh) {
                tampilkanState(
                    'Akses ditolak',
                    'Halaman konfigurasi hanya untuk Ketua Kelas dan Wakil Ketua Kelas.',
                    true
                );

                setTimeout(function () {
                    window.location.replace('index.html');
                }, 1800);
                return;
            }

            dataAwal = data;
            daftarHari = (data.jadwal && data.jadwal.hari) || HARI_CADANGAN;
            jumlahJam = Number(data.jadwal && data.jadwal.jumlahJam) || 10;
            perbaruiDatalistKategoriNotif();

            el.user.textContent = 'Login: ' + (sesi.nama || sesi.username || '-') +
                ' — ' + (sesi.jabatan || '');
            el.state.hidden = true;
            el.layout.hidden = false;

            renderNav();

            const hashAwal = window.location.hash.replace(/^#/, '');
            const kategoriAwal = Object.prototype.hasOwnProperty.call(KATEGORI, hashAwal)
                ? hashAwal
                : 'mapel';
            pilihKategori(kategoriAwal);
        } catch (error) {
            if (error.status === 401) {
                window.location.replace('login.html');
                return;
            }

            if (!error.status && error.code === 'network_error') {
                tampilkanState(
                    'Mode statis',
                    'Halaman konfigurasi membutuhkan server. Jalankan "npm start", ' +
                        'lalu buka http://localhost:3000/konfigurasi.html.',
                    true
                );
                return;
            }

            tampilkanState(
                'Tidak dapat memuat konfigurasi',
                (error.message || 'Server tidak merespons.') +
                    ' Pastikan server berjalan (npm start) dan coba muat ulang.',
                true
            );
        }
    }

    mulai();
})();
