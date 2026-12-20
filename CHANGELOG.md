# Catatan Perubahan — ClasSpace (`pkk`)

Dokumen ini mencatat **setiap permintaan perubahan** pada proyek ini beserta **apa yang diubah**.
Mulai sekarang, setiap kali Anda meminta perubahan, entri baru ditambahkan ke bagian
[Riwayat Permintaan & Perubahan](#riwayat-permintaan--perubahan).

- **Terakhir diperbarui:** 19 Des 2026
- **Tahap proyek:** backend MySQL + hierarki kelas + halaman konfigurasi + kategori mapel + anggota kelas + validasi jadwal + dropdown tugas + tambah notifikasi konfigurasi + sign up account + CORS & auto-origin backend + tambah tugas Penanggung Jawab + status centang + penggantian jabatan oleh ketua/wakil + ringkasan status tugas per pengguna + kotak tanpa sudut membulat + multi-kelas (buat/gabung kelas, peran per kelas, kelas aktif) + pemisahan modal Buat/Gabung Kelas + perapian spasi halaman login + margin label login & daftar kelas lebih rapat + header Kelas konsisten saat layar mengecil + ketua kelas dapat menambah tugas + komentar notifikasi & foto profil anggota + hapus placeholder tugas & keterangan jam mapel + default kelas & sekolah profil kosong + hapus bio dari profil & modal + hapus media sosial dari profil & backend + hapus komentar notifikasi + judul login dinamis & hapus logo/subtitle + perbaikan jarak form login + item dropdown dinonaktifkan & preferensi warna + border foto profil biru tua di tema Green + hapus placeholder pada semua input + semua warna teks putih + Hari Tambah Jadwal mengikuti hari mapel + Jam Pelajaran Tugas mengikuti jadwal (termasuk jadwal terpecah) + dekorasi halaman Kelas (banner Ruang Kelas, monogram, kartu info) + hapus hint & monogram Kelas, kode undangan putih ber-border royalblue
- **Entri terbaru:** #55

## Cara dokumen ini dirawat

1. Entri disusun **kronologis** (paling lama di atas, entri baru ditambahkan di paling bawah).
2. Setiap entri berisi: tanggal, permintaan Anda, perubahan yang dilakukan, file terdampak, dan catatan.
3. Perubahan yang **Anda kerjakan sendiri** dicatat terpisah di bagian
   [Perubahan oleh Anda](#perubahan-oleh-anda-sendiri), bukan dihitung sebagai perubahan dari saya.
4. Jika permintaan hanya berupa analisis/pengecekan, tetap dicatat dengan keterangan
   "tanpa perubahan file".

---

## Struktur proyek saat ini

```
pkk/
├── .vscode/settings.json      # Live Preview -> /public/index.html
├── .env.example               # contoh konfigurasi (PORT, SESSION_SECRET, DB_*, akun & peran seed)
├── .gitignore                 # node_modules, .env
├── CHANGELOG.md               # dokumen ini
├── docs/BACKEND.md            # arsitektur backend, skema, endpoint, langkah lanjutan
├── package.json               # main: server.js; start, dev, db:migrate, db:seed
├── package-lock.json
├── server.js                  # Express: static, sesi MySQL, /api, fallback halaman
├── src/
│   ├── config.js              # konfigurasi non-rahasia (nama app, versi, jadwal)
│   ├── seed.js                # data awal / acuan untuk db/seed.js
│   ├── db.js                  # pool mysql2 + seluruh query database
│   ├── peran.js               # hierarki kelas: peran, label jabatan, izin
│   ├── session-store.js       # sesi express-session disimpan di tabel `sessions`
│   └── routes/api.js          # seluruh endpoint /api
├── db/
│   ├── migrate.js             # menjalankan file migrasi berurutan
│   ├── seed.js                # isi database + hash password (bcryptjs)
│   └── migrations/            # 001_init ... 006_notif_komentar
├── node_modules/              # express, express-session, mysql2, bcryptjs, multer
└── public/                    # root web statis
    ├── index.html             # 5 panel: beranda, tugas, jadwal, notifikasi, akun
    ├── login.html             # halaman login (satu kartu di tengah)
    ├── konfigurasi.html       # halaman konfigurasi (mapel/kategori, jadwal, notifikasi)
    ├── anggota.html           # daftar anggota kelas + jabatan
    ├── css/style.css          # 14 bagian berkomentar
    ├── js/api.js              # client API (fetch + timeout + error + upload)
    ├── js/session.js          # cek sesi sebelum index.html ditampilkan
    ├── js/main.js             # navigasi, dropdown, render dinamis + modal profil
    ├── js/login.js            # submit form login ke POST /api/auth/login
    ├── js/konfigurasi.js      # CRUD mapel/kategori/jadwal/notifikasi (halaman konfigurasi)
    ├── js/anggota.js          # render daftar anggota kelas
    ├── assets/img/            # ex1.png, ex2.png, ex3.jpg, hero1.jpg, hero2.jpg, profbg1.jpg
    └── uploads/avatars/       # foto profil hasil unggahan (tidak di-commit)
```

### Tanggung jawab file

| File | Isi |
|---|---|
| `public/index.html` | Markup semua panel + `<template id="notif-template">` + id untuk data dinamis |
| `public/login.html` | Halaman login: satu kartu terpusat, form username/password |
| `public/css/style.css` | Seluruh styling; bagian 1–13 dengan komentar pembatas |
| `public/js/main.js` | `openTab()` + hash, dropdown, render jadwal/notifikasi/mapel/profil, modal Ubah Profil, fallback statis |
| `public/js/session.js` | Cek `GET /api/auth/me` sebelum halaman utama ditampilkan; 401 -> login |
| `public/js/login.js` | Validasi form + `POST /api/auth/login` + pesan error |
| `public/js/api.js` | Pembungkus `fetch` ke `/api` (timeout, error, upload FormData, unwrap `{ ok, data }`) |
| `server.js` | Server Express: file statis, sesi MySQL, `/api`, fallback `index.html` |
| `src/routes/api.js` | Endpoint health, bootstrap, jadwal, mapel, tugas, notifikasi, profil, auth + middleware izin peran |
| `src/peran.js` | Sumber hierarki kelas: peran `ketua`/`wakil`/`bendahara`/`siswa`, label jabatan, daftar izin, `boleh()` |
| `src/db.js` | Pool `mysql2` + fungsi query (mapel, jadwal, notifikasi, profil, beranda) |
| `src/session-store.js` | Store sesi `express-session` di tabel `sessions` (bertahan saat restart) |
| `src/seed.js` | Data awal: jadwal, 16 mapel, 4 notifikasi, profil |
| `src/config.js` | Nama/versi aplikasi + struktur jadwal (hari, jumlah jam) |
| `db/migrate.js` | Menjalankan migrasi SQL yang belum tercatat |
| `db/seed.js` | Mengisi tabel + hash password akun awal (bcryptjs) |
| `db/migrations/*.sql` | Skema tabel `users`, `mapel`, `tugas`, `notifikasi`, `sessions`, dll. |
| `public/uploads/avatars/` | Foto profil hasil unggahan; path disimpan di `users.foto_path` |
| `docs/BACKEND.md` | Penjelasan backend + skema + endpoint + rencana lanjutan |
| `package.json` | Metadata + dependency + script start/dev/db:* |

### Perilaku saat ini

- Halaman yang terbuka pertama kali: **Beranda** (`HALAMAN_AWAL = 'berandaId'` di `main.js`).
- Navigasi header berfungsi (`openTab`), tombol aktif memakai class `.tabbed`.
- Halaman aktif disimpan di URL (`#berandaId`, `#tugasId`, ...) dan dipulihkan saat refresh.
- **Mode dinamis:** saat dibuka lewat `http://localhost:3000`, data diambil dari `/api`
  dan MySQL (jadwal, notifikasi, mapel, profil). `document.body.dataset.mode === 'dinamis'`.
- **Mode statis:** saat dibuka lewat `file://`/Live Preview, frontend memakai data
  cadangan di `main.js` tanpa error (`data-mode="statis"`).
- Notifikasi yang sudah dibuka tampil lebih gelap; status "sudah dibaca" disimpan
  per pengguna di MySQL dan bertahan setelah refresh.
- Tombol **Ubah Profil** membuka modal berisi field profil; simpan lewat
  `PATCH /api/profil`. Foto profil bisa diganti dari modal yang sama
  (`POST /api/profil/foto`, maks 2 MB, JPG/PNG/WEBP/GIF) dan file lama dihapus.
- **Jabatan tidak bisa diubah** dari form mana pun. Nilainya diturunkan dari
  `users.peran` (hierarki kelas) dan ditampilkan sebagai teks read-only di
  profil maupun modal.
- Peran `ketua` dan `wakil` memiliki izin `mapel`, `jadwal`, `notifikasi`;
  `bendahara` masih placeholder; `siswa` tanpa izin khusus.
- Mode statis: modal tetap bisa dibuka, tetapi field dinonaktifkan dan muncul
  pesan agar menjalankan server.
- Tombol Log Out memanggil `POST /api/auth/logout` dan menghapus sesi di database.
- Halaman login tersedia di `/login.html`: satu kartu di tengah, memanggil
  `POST /api/auth/login`, lalu diarahkan ke `index.html` saat berhasil.
- **Halaman utama diproteksi:** server mengalihkan `/`, `/index`, dan
  `/index.html` ke `login.html` bila belum ada sesi; `js/session.js` juga
  memeriksa `/api/auth/me` dan mengalihkan halaman kalau sesi habis.
- Mode statis (`file://`/Live Preview) tetap bisa dibuka tanpa login karena
  pengecekan sesi hanya menolak saat server menjawab 401.
- Data disimpan di **MySQL** (`pkk_classspace`); password di-hash **bcrypt**.
  Sesi login ada di tabel `sessions`, jadi tidak hilang saat server restart.
- Aset memakai path relatif, jadi tampilan tetap bisa dibuka langsung via `file://`.

---

## Riwayat Permintaan & Perubahan

### 1. 18 Nov 2026 — Membuka dan memeriksa folder proyek
**Permintaan:** Membuka `C:\laragon\www\pkk` dan memeriksa isinya.

**Hasil:** Pemeriksaan struktur dan isi folder.
- **Tanpa perubahan file.**

**Catatan:** Ditemukan `main/server.js` kosong, `node_modules` terpasang (express, express-session),
serta `.vscode/settings.json` mengarah ke `main5.html` yang tidak ada.

---

### 2. 18 Nov 2026 — Analisis isi file & hipotesis proyek
**Permintaan:** Memeriksa isi tiap file dan membuat hipotesis proyek tersebut untuk apa.

**Hasil:** Membaca `AAAAA.html`, `a.css`, `aaaa.js`, dan aset gambar.
- **Tanpa perubahan file.**

**Kesimpulan:** Prototipe aplikasi pendamping kelas **"ClasSpace"** (tugas mapel, jadwal,
notifikasi, profil), kemungkinan proyek sekolah (mapel PKK), rencana backend Express.

---

### 3. 18 Nov 2026 — Rombak ulang & reorganisasi file
**Permintaan:** Merombak dan mereorganisasi file, lalu memberikan daftar perubahan,
**tanpa menambahkan fungsi baru**.

**Perubahan:**
- **Pindah / ganti nama file:**
  - `main/public/AAAAA.html` → `public/index.html`
  - `main/public/a.css` → `public/css/style.css`
  - `main/public/aaaa.js` → `public/js/main.js`
  - `main/things/*` → `public/assets/img/*` (6 gambar, nama tetap)
  - `main/server.js` → `server.js` (isi tetap kosong)
  - Folder `main/` dihapus
- **`public/index.html`:**
  - Path CSS/JS/gambar disesuaikan ke struktur baru (relatif)
  - `lang="en"` → `lang="id"`, judul `Document` → `ClasSpace`
  - `<span class="listTempl ...">` → `<div>` (markup valid)
  - Atribut usang `language="JavaScript"` dihapus
  - Indentasi dirapikan + komentar penanda panel
- **`public/css/style.css`:**
  - Diurutkan ulang menjadi 10 bagian berkomentar
  - Path background hero: `/main/things/hero1.jpg` → `../assets/img/hero1.jpg`
  - Menghapus aturan mati: `#jadwalTable`, `th,td`, `.flexend`, `header h1::before`
  - `padding` ganda pada `.btn` dirapikan; `gap`/`;;` ganda dirapikan
- **`public/js/main.js`:** hanya komentar & indentasi; logika tidak diubah
- **`package.json`:** `main` → `server.js`, `description` diisi, script `start` ditambahkan
- **`.vscode/settings.json`:** `livePreview.defaultPreviewPath` → `/public/index.html`

**Verifikasi:** `node --check` lolos, `package.json` valid, tidak ada referensi path lama.

**Catatan:** Tidak menambah fitur; bug lama (navigasi belum berfungsi, section notifikasi
belum ada) sengaja dibiarkan.

---

### 4. 18 Nov 2026 — Halaman Notifikasi (list kiri, detail kanan)
**Permintaan:** Menambahkan fungsi pada halaman Notifikasi dengan tampilan selaras warna CSS:
list notifikasi di kiri dan detail isi notifikasi di kanan.

**Perubahan:**
- **`public/index.html`:**
  - Section baru `#notifId` (setelah Jadwal, sebelum Akun) berisi dua panel:
    `.notifPanel` (list kiri) dan `.notifDetail` (detail kanan)
  - `<template id="notif-template">` diubah menjadi `li.notif__item > button.notif__btn`
    (item bisa diklik dan diakses lewat keyboard)
- **`public/css/style.css`:**
  - Bagian baru **10. NOTIFIKASI**: lebar panel kiri, scroll list, hover, item aktif,
    badge kategori, judul, waktu, dan isi detail
  - `.btn__header.is-active` → `.btn__header.tabbed` (menyesuaikan navigasi `openTab`)
  - `.active` → `section.active` agar class `.active` pada item notifikasi tidak
    ikut terkena `display:flex`
  - Bagian utilitas dinomori ulang menjadi **11**
- **`public/js/main.js`:**
  - `notifData` (4 notifikasi contoh: Tugas, Jadwal, Nilai, Pengumuman) dengan
    `kategori`, `judul`, `waktu`, `pengirim`, `isi`
  - `renderNotif()` → mengisi `#notifList` dari template, klik item memanggil detail
  - `selectNotif()` → menandai item aktif + membangun panel detail
  - Menghapus blok navigasi duplikat yang sempat ditambahkan, karena `main.js` sudah
    memiliki `openTab()` dari sisi Anda

**Verifikasi:** `node --check` lolos; render diuji dengan Chrome headless
(`notif-preview.png`, file uji sementara dihapus).

**Catatan:** `server.js` tetap kosong; seluruh data notifikasi masih statis di `main.js`.

---

### 5. 18 Nov 2026 — Notifikasi yang sudah dilihat menjadi lebih gelap
**Permintaan:** Menambahkan fungsi agar notifikasi yang sudah dilihat tampil lebih gelap
(tetap fokus ke tampilan statis).

**Perubahan:**
- **`public/js/main.js`:** pada `selectNotif()`, item yang dipilih mendapat class `viewed`
- **`public/css/style.css`:**
  - `.notif__item.viewed .notif__btn` → latar lebih gelap (`--primary` + hitam 65%)
  - Teks judul/waktu item viewed diredupkan (`#b9c6ea`)
  - Hover khusus item viewed (`black 50%`)
  - Item aktif diberi garis putih di kiri (`inset 4px 0 0 white`)
  - Kombinasi aktif + viewed memakai latar `black 45%` agar tetap terlihat dipilih
- Notifikasi pertama otomatis berstatus viewed karena detailnya langsung ditampilkan
- Skala tampilan global **75%** (≈25% lebih kecil), diatur lewat `html { font-size }` di `style.css`
- Dropdown Settings bisa dibuka/ditutup (klik gear, klik di luar, atau Escape); item menunya belum berfungsi
- Halaman Tugas: klik mata pelajaran (termasuk item dropdown) mengganti isi panel detail di kanan dengan data placeholder

**Verifikasi:** Chrome headless dengan simulasi klik item ke-2
(`notif-viewed.png`, file uji sementara dihapus).

**Catatan:** Status viewed hanya di memori halaman — **reset saat refresh**.

---

### 6. 18 Nov 2026 — Mengecilkan tampilan keseluruhan (~25%)
**Permintaan:** Mengecilkan seluruh penampilan proyek karena terasa terlalu besar di browser,
sekitar 20–30%.

**Perubahan:**
- **`public/css/style.css`:**
  - Menambahkan `html { font-size: 75%; }` → semua ukuran berbasis `rem` mengecil ±25%
  - Mengonversi **65 nilai `px` menjadi `rem`** (dibagi 16), sehingga padding, border,
    border-radius, lebar panel, gap, margin, dan box-shadow ikut mengecil — bukan hanya teks
  - Perbaikan encoding: panah dropdown `content: "▾"` diganti `content: "\25BE"`
    karena sempat tampil rusak (`â–¾`) setelah konversi; BOM UTF-8 dihapus
- **Tidak ada** perubahan pada HTML, JS, data, atau logika

**Verifikasi:** render Chrome headless 1440×900 untuk halaman Notifikasi, Tugas,
Jadwal, dan Akun — layout tetap rapi, tidak ada overflow, panah dropdown normal.

**Catatan:** Skala global kini cukup diatur lewat satu nilai:
`75%` = 25% lebih kecil, `80%` = 20% lebih kecil, `70%` = 30% lebih kecil.
Jangan menambahkan ukuran `px` baru di CSS agar skala tetap konsisten.

---

### 7. 18 Nov 2026 — Memperbaiki halaman Profil + box Bio
**Permintaan:** Memperbaiki halaman Profil, dengan catatan:
- layout `UserDescBox` dibiarkan (tidak diubah),
- warna tetap mengikuti tema keseluruhan website,
- menambahkan box **Bio** berisi link media sosial (statis) di bawah profil.

**Perubahan:**
- **`public/index.html`:**
  - Menambahkan `.bioCard` di bawah profil (setelah tombol "Ubah Profil") berisi
    judul "Bio", paragraf bio, dan tiga link media sosial statis:
    Instagram, GitHub, dan Email (`mailto:`)
  - URL media sosial masih **placeholder** dan diberi komentar untuk diganti
- **`public/css/style.css`** (bagian 9. AKUN / PROFIL):
  - `.cardTempl__grid-acc` diberi `width: min(100%, 56rem)` agar kartu tidak
    terlalu kecil dan tidak melebar berlebihan
  - `.contTempl-acc` diberi `align-items: center` → kartu, tombol, dan bio
    rata tengah halaman
  - `.profileBtns` ditambahkan: selebar kartu, tombol "Ubah Profil" rata kanan
  - `.btnAcc` dirapikan: latar & border sesuai tema, radius, dan efek hover
  - Style baru `.bioCard`, `.bioText`, `.socialLinks`, `.socialLink`
    (pill link, warna `--primary` + `color-mix`, hover terang)
  - **`.userDescBox` dan `.userDesc` tidak diubah** sesuai permintaan

**Verifikasi:** render Chrome headless pada 1440×900 dan 1024×768 — kartu profil
terpusat, data 2 kolom tetap rapi, tombol terlihat jelas, box Bio dan link
media sosial tampil di bawah profil tanpa overflow.

**Catatan:** Link media sosial masih statis/mengarah ke halaman utama platform.
Ganti `href` di `index.html` dengan akun asli saat sudah tersedia.

---

### 8. 18 Nov 2026 — Menyamakan border & shadow, merapikan profileDesc
**Permintaan:** Memberi border dan box-shadow yang sama seperti halaman lain,
serta merapikan bagian `profileDesc` agar lebih ke tengah.

**Perubahan:**
- **`public/css/style.css`:**
  - `.cardTempl__grid-acc` (kartu profil) dan `.bioCard` kini memakai border &
    box-shadow yang sama dengan panel `.listTempl` di halaman lain:
    - border `0.13125rem` (hasil skala dari 2.1px)
    - warna border `color-mix(--primary, rgb(112,125,131) 80%)`
    - `box-shadow: 0 0.125rem 0.375rem rgba(0, 0, 0, 1)`
  - Radius kartu tetap `1.5rem` (hanya border & shadow yang disamakan)
  - `.profileDesc`: menambahkan `align-items: center` dan `gap: 1.5rem` agar nama
    dan foto sejajar di tengah secara vertikal
  - `.profileDesc_Name`: padding atas `2rem` dihapus (`padding: 0`) supaya blok
    nama tidak terdorong ke bawah
  - `.userDescBox` / `.userDesc` tetap tidak diubah

**Verifikasi:** render Chrome headless 1440×900 — kartu profil & Bio sekarang
memiliki border berwarna dan bayangan seperti panel lain; nama dan foto profil
sejajar tengah.

**Catatan:** Jika ingin sudut kartu ikut menyerupai panel lain (radius `0.25rem`),
tinggal bilang — saat ini hanya border dan shadow yang disamakan.

---

### 9. 18 Nov 2026 — Tombol aksi di bawah profil + tombol Settings di header
**Permintaan:**
- Di halaman Akun: tombol edit dipindah ke paling bawah, dan ditambahkan tombol **Log Out**.
- Di header pojok kanan: tombol **Settings** dengan ikon gear/gigi (boleh `<button>`/`<a>`),
  yang nantinya akan menjadi dropdown.

**Perubahan:**
- **`public/index.html`:**
  - Header dibungkus `.headerTop`; di pojok kanan ditambahkan
    `<button class="btn btnSettings" data-btn="settings">` berisi ikon gear (SVG inline)
    dengan `aria-label="Pengaturan"`, `aria-haspopup="true"`, `aria-expanded="false"`
    sebagai persiapan dropdown
  - Halaman Akun: `.profileBtns` dipindah ke **paling bawah** (setelah box Bio)
  - Menambahkan tombol **Log Out** (`class="btn btnLogout"`) di samping "Ubah Profil"
- **`public/css/style.css`:**
  - Bagian header: style baru `.headerTop` (flex, rata kanan) dan `.btnSettings`
    (kotak ikon, border & hover sesuai tema), termasuk ukuran SVG `1.5rem`
  - `.profileBtns` diberi `gap: 0.75rem`
  - Style baru `.btnLogout`: gaya sekunder (latar transparan, border terang, hover)
    agar berbeda dari tombol utama "Ubah Profil"

**Verifikasi:** render Chrome headless 1440×900 — ikon gear tampil di pojok kanan
header pada semua halaman; tombol "Ubah Profil" dan "Log Out" berada di bawah box Bio,
rata kanan.

**Catatan:** Settings, Log Out, dan Ubah Profil masih **tanpa fungsi/handler**
(tahap statis). Dropdown Settings belum dibuat, tinggal ditambahkan nanti.

---

### 10. 18 Nov 2026 — Ikon gear Settings dibuat putih
**Permintaan:** Mengubah warna ikon gear pada tombol Settings menjadi putih.

**Perubahan:**
- **`public/css/style.css`:** `.btnSettings svg` diberi `color: #fff` dan `stroke: #fff`
- Penyebab ikon tidak putih: aturan `.btn` berada **setelah** `.btnSettings` di CSS,
  sehingga `color` tombol tertimpa warna gelap (`--primary` + hitam 65%) dan ikon
  (`stroke="currentColor"`) ikut gelap. Stroke eksplisit mengatasi urutan cascade tersebut.

**Verifikasi:** screenshot header 1440×300 dengan skala 2× — ikon gear tampil putih bersih.

**Catatan:** Hanya warna ikon yang diubah; latar dan border tombol tetap.

---

### 11. 18 Nov 2026 — Dropdown statis pada tombol Settings (testing)
**Permintaan:** Menambahkan fungsi dropdown statis pada tombol gear sebagai testing.

**Perubahan:**
- **`public/index.html`:**
  - Tombol gear dibungkus `.settingsMenu`
  - Menambahkan panel `.settingsDropdown` di bawah tombol berisi judul "Pengaturan"
    dan item statis: Pengaturan Akun, Preferensi Tampilan, Bahasa, Bantuan,
    Tentang ClasSpace (dipisah garis)
- **`public/css/style.css`:**
  - `.settingsMenu` (position relative + z-index) dan `.settingsDropdown`
    (absolute di bawah tombol, border + shadow sama seperti panel lain,
    animasi opacity/translate)
  - `.settingsDropdown.open` untuk keadaan terbuka
  - Style `.settingsDropdown__title`, `.settingsDropdown__item` (hover/focus),
    dan `.settingsDropdown__divider`
- **`public/js/main.js`:**
  - `setSettingsOpen()` mengatur class `.open` + `aria-expanded`
  - Klik gear membuka/menutup; klik item menutup menu
  - Klik di luar dropdown menutup menu
  - Tombol `Escape` menutup menu dan mengembalikan fokus ke tombol gear

**Verifikasi:** `node --check` lolos; render Chrome headless 1440×600 dengan klik
gear — panel menu tampil di bawah tombol, warna sesuai tema.

**Catatan:** Item menu masih **statis** (belum ada aksi/logika). Dropdown ini hanya
untuk testing tampilan, belum tersambung ke halaman atau fitur apa pun.

---

### 12. 18 Nov 2026 — Panel detail Tugas berubah sesuai mata pelajaran
**Permintaan:** Di halaman Tugas, saat sebuah `<li>` diklik (kecuali
`<li class="list__item-drop">`), panel informasi di kanan berubah sesuai mata
pelajaran dengan konten placeholder.

**Perubahan:**
- **`public/index.html`:**
  - Memberi id pada judul & nilai panel detail: `matPelTitle`, `matPelGuru`,
    `matPelJam`, `matPelHari`
  - Menambahkan `<span>` untuk nilai Guru/Jam/Hari (default `-`)
  - Tugas awal diganti menjadi "Pilih mata pelajaran di sebelah kiri."
- **`public/js/main.js`:**
  - Menambahkan objek `matPelInfo` berisi 16 mata pelajaran dengan data placeholder
    (`guru`, `jam`, `hari`) — guru ditandai "(contoh)"
  - Fungsi `tampilkanMatPel(nama)` memperbarui judul, guru, jam, hari, dan
    mengisi dua tugas placeholder (`Tugas 1/2 - <mapel> (placeholder)`)
  - Pasang listener klik pada `.list__item` di `#matPelList`, **kecuali**
    `.list__item-drop`, sehingga item di dalam dropdown (Bahasa/Kejurusan) juga berfungsi
- **CSS:** tidak ada perubahan

**Verifikasi:** render Chrome headless 1440×900:
- klik "Matematika" → panel menampilkan MATEMATIKA / Bu Sari (contoh) / 7 - 8 / Selasa
- buka "Kejurusan" lalu klik "PKK" → panel menampilkan PKK / Pak Rudi (contoh) / 3 - 4 / Jumat

**Catatan:** Semua isi panel masih placeholder statis. Dropdown tidak otomatis
tertutup setelah item dipilih, dan belum ada penanda item yang sedang aktif.

---

### 13. 18 Nov 2026 — Penampilan halaman Jadwal diselaraskan dengan tema
**Permintaan:** Memperbaiki penampilan halaman Jadwal (terutama warna border)
agar lebih selaras dengan tema website secara menyeluruh.

**Perubahan (`public/css/style.css`, bagian 8. JADWAL):**
- **Warna border:** semua `border: 0.125rem solid black` dihapus dan diganti border
  berwarna tema:
  - header hari/jam → `color-mix(--primary, white 30%)`
  - sel jam → `color-mix(--primary, white 20%)`
  - sel mata pelajaran → `color-mix(--primary, white 35%)`
- **Sel header hari:** dari putih + teks hitam menjadi biru tema
  (`color-mix(--primary, black 20%)`) dengan teks putih dan garis aksen bawah.
- **Kolom jam:** biru lebih gelap (`black 45%`) dengan teks putih lembut.
- **Sel mata pelajaran:** dari abu-abu terang `rgb(236,236,238)` menjadi gradien
  biru tema (`white 18%` → `black 30%`), teks putih, sudut membulat, dan bayangan
  halus; ada efek hover yang membuatnya sedikit lebih terang.
- **Area kosong tabel:** latar `color-mix(--primary, black 55%)` + garis atas tipis,
  sehingga slot jadwal yang belum terisi tetap terbaca sebagai grid.
- Lebar kolom, tinggi baris, dan struktur grid tidak diubah.
- Tidak ada nilai `px` baru (semua `rem`).

**Verifikasi:** render Chrome headless 1440×900 dan 1024×768 — baik border maupun
isi tabel kini memakai palet biru yang sama dengan halaman Tugas/Notifikasi/Akun,
tanpa teks atau elemen yang terpotong.

**Catatan:** Data mata pelajaran masih contoh (termasuk entri uji `aaa`).
Penanda jam pelajaran aktif dan legenda warna belum ditambahkan.

---

### 14. 19 Nov 2026 — Persiapan backend & transisi ke data dinamis
**Permintaan:** Menyesuaikan agar **Beranda** menjadi halaman pertama, lalu
mempersiapkan seluruh file dan kode untuk backend serta transisi ke dinamis
(belum masuk penuh, baru tahap persiapan).

**Perubahan — backend (baru):**
- **`server.js`** (sebelumnya kosong) — server Express 5:
  - menyajikan folder `public/`,
  - memasang `express-session` (cookie `claspace.sid`),
  - memasang seluruh route `/api`,
  - fallback GET non-API ke `index.html`,
  - handler 404 & error (JSON untuk `/api`, teks untuk halaman),
  - port dari `PORT` (default 3000), tutup rapi saat Ctrl+C.
- **`src/routes/api.js`** — endpoint dengan bentuk seragam `{ ok, data }` /
  `{ ok, error }`:
  - `GET /api/health`
  - `GET /api/bootstrap` (semua data awal sekaligus + sesi)
  - `GET /api/beranda`
  - `GET /api/jadwal`
  - `GET /api/mapel`, `GET /api/mapel/:slug`
  - `GET /api/tugas`
  - `GET /api/notifikasi`, `GET /api/notifikasi/:id`,
    `PATCH /api/notifikasi/:id/read`
  - `GET /api/profil`, `PATCH /api/profil` (whitelist field)
  - `GET /api/auth/me`, `POST /api/auth/login`, `POST /api/auth/logout`
  - fallback 404 JSON untuk endpoint yang tidak ada
- **`src/db.js`** — penyimpanan sementara `data/db.json`: muat ke memori,
  tulis ulang setiap ada perubahan (atomic write via file `.tmp`), fungsi
  `all/get/save/reset` agar nanti tinggal diganti query database.
- **`src/seed.js`** — data awal: jadwal (3 item), 16 mata pelajaran + tugas,
  4 notifikasi, profil, dan ringkasan beranda. Isinya disamakan dengan data
  statis sebelumnya supaya tampilan tidak berubah.
- **`data/db.json`** — dibuat dari seed.
- **`.env.example`** — `PORT`, `SESSION_SECRET`, `DEMO_USER`, `DEMO_PASS`.
- **`.gitignore`** — `node_modules/`, `.env`, `data/db.json`.
- **`package.json`** — `start` dan `dev` memakai `--env-file-if-exists=.env`;
  `engines.node >= 22`.
- **`docs/BACKEND.md`** — struktur, alur data, daftar endpoint, contoh `curl`,
  dan rencana lanjutan (database asli, hash password, form profil, upload foto,
  validasi/CSRF, dll).

**Perubahan — frontend:**
- **`public/js/api.js`** (baru) — client `fetch` kecil: base URL dari
  `data-api-base` (default `/api`), timeout 5 detik, unwrap `{ ok, data }`,
  class `ApiError`.
- **`public/js/main.js`**:
  - `openTab()` menyimpan halaman aktif ke URL (`history.replaceState`) dan
    menerima opsi `{ diam }`;
  - `HALAMAN_AWAL = 'berandaId'` + `bukaTabAwal()` membaca hash, jadi **Beranda**
    selalu jadi halaman pertama saat URL tidak punya hash;
  - `hashchange` membuat tombol back/forward browser berfungsi;
  - jadwal, notifikasi, dan detail mapel kini dirender dari data API;
  - item notifikasi menyimpan `id` dan mengirim `PATCH .../read` saat dibuka;
  - render profil dinamis (nama, kelas, bio, foto, tautan sosial);
  - tombol Log Out memanggil `POST /api/auth/logout`;
  - `mulai()` memuat `/api/bootstrap`; kalau gagal, memakai data cadangan dan
    menandai `body[data-mode="statis"]` (tidak ada error di console);
  - memperbaiki karakter pemisah notifikasi yang sebelumnya rusak (`•`).
- **`public/index.html`**:
  - `<html data-api-base="/api">`;
  - id untuk elemen profil (`profileNama`, `profileField*`, `bioText`,
    `socialLinks`) tanpa mengubah layout;
  - memuat `js/api.js` sebelum `js/main.js`;
  - tautan sosial statis tetap dipertahankan sebagai cadangan mode statis.

**Verifikasi:**
- `node --check` lolos untuk `server.js`, `src/routes/api.js`, `public/js/api.js`,
  `public/js/main.js`.
- `GET /api/health`, `/api/bootstrap`, `/api/jadwal` mengembalikan data benar.
- `PATCH /api/notifikasi/:id/read` dan `PATCH /api/profil` tersimpan ke `db.json`.
- Login demo: kredensial salah → 401; benar → sesi aktif; `logout` → `me` 401.
- Render Chrome headless lewat `http://localhost:3000`:
  - Beranda terbuka pertama kali;
  - Notifikasi, Jadwal, Akun, dan Tugas tampil sama seperti sebelumnya,
    tetapi datanya berasal dari API (`data-mode="dinamis"`);
  - `file://` tetap berfungsi dengan data cadangan (`data-mode="statis"`).

**Catatan:**
- Ini **belum** backend final: belum ada database asli, password masih demo
  (belum di-hash), belum ada form Ubah Profil, dan `data/db.json` belum aman
  untuk banyak pengguna bersamaan.
- Untuk mode dinamis, buka lewat `http://localhost:3000` (bukan Live Preview).
- Rincian lengkap ada di `docs/BACKEND.md`.

---

### 15. 19 Nov 2026 — Halaman login baru (`login.html`)
**Permintaan:** Membuat file HTML baru untuk halaman login bernama `login.html`,
warnanya disesuaikan dengan tema, tampilan sederhana dengan satu kotak di tengah
yang ber-border-radius.

**Perubahan:**
- **`public/login.html`** (baru):
  - Satu kartu (`.loginCard`) di tengah layar berisi logo "C", judul ClasSpace,
    subjudul, input Username & Password, checkbox "Ingat saya", tombol Masuk,
    dan tautan "Kembali ke Beranda";
  - tidak memakai header/navigasi agar tetap sederhana;
  - memuat `js/api.js` + `js/login.js`.
- **`public/css/style.css`** — bagian **12. HALAMAN LOGIN** (semua `rem`):
  - `.loginPage`: latar gradien dari `--primary` (senada dengan tema);
  - `.loginMain`: grid `place-items: center` agar kartu tepat di tengah;
  - `.loginCard`: lebar `min(100% - 2rem, 26rem)`, `border-radius: 1.5rem`,
    border & box-shadow sama seperti panel `.listTempl`;
  - `.loginLogo`, `.loginField`, `.loginRow`, `.loginCheck`, `.loginError`,
    `.loginBtn`, `.loginBack` — warna memakai `color-mix(--primary, ...)`,
    input gelap dengan focus ring, tombol hover, dan state `:disabled`.
- **`public/js/login.js`** (baru):
  - validasi kosong di sisi klien;
  - `POST /api/auth/login` lewat `ClasSpaceAPI`;
  - pesan error khusus untuk kredensial salah, server mati, dan timeout;
  - tombol berubah "Memproses..." saat menunggu;
  - login berhasil -> `window.location.href = 'index.html'`.

**Verifikasi:**
- Render Chrome headless 1440×900 dan 1024×768: kartu terpusat, warna dan
  shadow selaras dengan panel lain, tidak ada overflow.
- Uji kredensial salah (`salah`/`salah`): pesan "Username atau password salah."
  tampil di dalam kartu.
- Uji kredensial benar (`Random41`/`claspace`): diarahkan ke `index.html`
  (`data-mode="dinamis"`, panel Beranda aktif).
- `node --check public/js/login.js` lolos; tanpa `px` baru dan tanpa karakter rusak.

**Catatan:**
- `login.html` masih halaman terpisah; `index.html` **belum** otomatis
  memeriksa sesi dan belum menolak akses tanpa login. Proteksi halaman bisa
  ditambahkan sebagai langkah berikutnya.
- Akun demo tetap dari `.env` (`DEMO_USER`/`DEMO_PASS`).

---

### 16. 19 Nov 2026 — Proteksi halaman utama dengan pengecekan sesi
**Permintaan:** Menerapkan pengecekan sesi seperti catatan kedua pada entri #15:
`index.html` yang belum diproteksi.

**Perubahan:**
- **`server.js`** — proteksi sisi server sebelum file statis disajikan:
  - route `GET /`, `/index`, dan `/index.html` mengecek `req.session.user`;
  - belum login -> `302` ke `/login.html`;
  - halaman login dan aset (CSS/JS/gambar) tetap bisa diakses.
- **`public/js/session.js`** (baru) — lapisan kedua di browser:
  - dipanggil sebelum `main.js`;
  - memanggil `GET /api/auth/me`;
  - `401` -> `window.location.replace('login.html')` (menangani sesi yang
    habis saat halaman masih terbuka);
  - error jaringan / server mati / mode statis -> halaman tetap ditampilkan;
  - failsafe 4 detik agar halaman tidak pernah tertutup permanen.
- **`public/index.html`**:
  - `<html ... class="authChecking">`;
  - memuat `js/session.js` setelah `api.js`.
- **`public/css/style.css`**:
  - `html.authChecking body { visibility: hidden; }` mencegah isi halaman
    berkedip sebelum sesi dipastikan.
- **`docs/BACKEND.md`** — alur proteksi halaman ditambahkan.

**Verifikasi:**
- Tanpa login: `/`, `/index`, `/index.html` -> `302 /login.html`; `/login.html`
  dan `css/style.css` -> `200`.
- Setelah `POST /api/auth/login` (cookie sesi): ketiga route -> `200`.
- Setelah `POST /api/auth/logout`: `/` kembali `302 /login.html`.
- Render headless: login benar -> halaman Beranda tampil dengan class
  `authChecking` sudah dilepas; `file://` tetap menampilkan aplikasi
  (`data-mode="statis"`) tanpa diarahkan ke login.
- `node --check` lolos; tanpa `px` baru dan tanpa karakter rusak.

**Catatan:**
- Sesi masih disimpan di memori Express (`MemoryStore`), jadi **restart server
  = semua pengguna logout**. Ini akan hilang saat sesi dipindah ke store
  database/Redis.
- Endpoint API masih bisa dipanggil tanpa login; yang diproteksi saat ini baru
  halaman utamanya.

---

### 17. 19 Nov 2026 — Diskusi pilihan penyimpanan data (tanpa perubahan kode)
**Permintaan:** Meminta rekomendasi penyimpanan untuk data pengguna dan data
website.

**Hasil diskusi (rekomendasi):**
- **Pilihan utama:** **MariaDB/MySQL** (sudah tersedia di Laragon, ada
  phpMyAdmin & HeidiSQL) dengan driver `mysql2`. Cocok karena data bersifat
  relasional dan akan dipakai banyak pengguna.
- **Alternatif cepat:** **SQLite** memakai `node:sqlite` bawaan Node 24
  (sudah dicek tersedia, tanpa flag) — satu file, tanpa service, cocok untuk
  pengembangan/demo sebelum pindah ke MySQL.
- **Tidak disarankan:** menyimpan data produksi di `data/db.json` (rawan
  konflik tulis, tanpa transaksi) dan memakai MongoDB untuk data relasional ini.
- Skema yang disarankan: `users`, `sessions`, `mapel`, `jadwal`, `tugas`,
  `tugas_status` (per user), `notifikasi`, `notifikasi_dibaca` (per user),
  `pengaturan`.
- Foto profil: file di `public/uploads/avatars` + simpan path di database
  (nanti bisa pindah ke object storage).
- Sesi: `express-mysql-session` (atau Redis yang juga ada di Laragon) agar
  tidak logout saat server restart.
- Migrasi: ganti isi `src/db.js` dengan pool `mysql2`/SQLite sambil
  mempertahankan fungsi `all/get/save`, lalu tambahkan file migrasi SQL.

**Perubahan file:** hanya entri dokumentasi ini (tidak ada perubahan kode).

### 18. 19 Nov 2026 — Migrasi database ke MySQL + login nyata
**Permintaan:** Melanjutkan langkah 2–4 rencana migrasi: driver MySQL, skema
database, penggantian `src/db.js`, dan login dengan password ter-hash
(database sudah disiapkan).

**Perubahan:**
- **Database:** memakai MySQL 8.4.3 (Laragon) dengan database `pkk_classspace`
  (utf8mb4). Koneksi diatur lewat `DB_HOST`, `DB_PORT`, `DB_USER`,
  `DB_PASSWORD`, `DB_NAME` di `.env`.
- **`db/migrations/001_init.sql`** — 11 tabel: `users`, `user_sosial_media`,
  `pengaturan`, `mapel`, `jadwal`, `tugas`, `tugas_status`,
  `notifikasi`, `notifikasi_dibaca`, `sessions`, plus `schema_migrations`.
  Status dibaca/selesai disimpan per pengguna.
- **`db/migrations/002_session_collation.sql`** — `session_id` dibuat
  case-sensitive (`utf8mb4_bin`).
- **`db/migrate.js`** — menjalankan file migrasi berurutan dan mencatatnya,
  jadi aman dijalankan berulang.
- **`db/seed.js`** — mengisi data awal; password akun di-hash dengan
  `bcryptjs` (cost 10). Mendukung `--reset`.
- **`src/db.js`** — ditulis ulang: pool `mysql2` + seluruh query (mapel,
  jadwal, notifikasi, beranda, profil, bootstrap). Routes tidak berubah bentuk.
- **`src/session-store.js`** — store sesi `express-session` di tabel
  `sessions`, sehingga login bertahan saat server restart.
- **`server.js`** — memakai store sesi MySQL; pesan startup menampilkan status
  koneksi database; penutupan server merapikan pool.
- **`src/routes/api.js`** — login memakai `bcrypt.compare` + user dari tabel
  `users`; `/api/health` mengecek koneksi database; endpoint lain tetap.
- **`src/config.js`** — versi `0.4.0-mysql`, data hero beranda.
- **`package.json`** — menambah `mysql2` dan `bcryptjs`; script `db:migrate`,
  `db:seed`, `db:setup`.
- **`.env.example` / `.env`** — menambah konfigurasi `DB_*` dan `SEED_*`.
- **`docs/BACKEND.md`** — ditulis ulang: prasyarat, skema, endpoint, akun,
  keamanan, dan langkah berikutnya.
- **`data/db.json`** — dihapus; semua data kini di MySQL.
- **`.gitignore`** — entri `data/db.json` dihapus karena folder itu tidak ada lagi.

**Verifikasi:**
- `npm run db:migrate` + `npm run db:seed` berhasil: 1 user, 16 mapel,
  32 tugas, 3 jadwal, 4 notifikasi, 3 tautan sosial.
- `GET /api/health` → `200` dengan `database: "ok"`.
- Login `Random41` / `claspace` → `200`; password salah → `401`; `bootstrap`
  tanpa login → `401`.
- Status notifikasi dibaca tersimpan per pengguna (akun uji tidak mewarisi
  status akun lain), dan `PATCH /api/profil` tersimpan ke database.
- Server di-restart: cookie login lama tetap valid (`/api/auth/me` → `200`).
- Tanpa cookie: `/` → `302 /login.html`; dengan cookie: `200`.
- Screenshot headless Chrome 1440×900 pada Beranda, Notifikasi, Akun, dan
  Jadwal tampil normal dengan data dari MySQL.

**Catatan:**
- Kredensial DB saat ini `root` tanpa password (Laragon lokal). Untuk
  produksi, buat user MySQL khusus dengan password kuat.
- Akun awal `Random41` / `claspace` berasal dari `SEED_USER` / `SEED_PASSWORD`;
  segera ganti bila dipakai orang lain.
- Paket `express-mysql-session` sempat dicoba, tetapi versinya membawa
  `mysql2` 3.10.2 yang terkena advisory keamanan. Sebagai gantinya dibuat
  store sendiri (`src/session-store.js`) memakai pool yang sama; `npm audit`
  kini bersih (0 vulnerability).
- Belum dikerjakan: form Ubah Profil, upload foto, penandaan tugas selesai,
  dan rate limit login.

---

### 19. 19 Nov 2026 — Form Ubah Profil + unggah foto profil
**Permintaan:** Mengerjakan langkah 3 dan 4: form Ubah Profil dan upload foto
profil.

**Perubahan:**
- **`public/index.html`** — modal `#modalUbahProfil` berisi field nama
  panggilan, nama lengkap, kelas, ulang tahun, hobi, sekolah, jabatan, bio,
  serta input foto + pratinjau. Tombol "Ubah Profil" diberi id dan type
  `button`; ditambah elemen status `#profileStatus`.
- **`public/css/style.css`** — bagian **13. Modal Ubah Profil**: overlay,
  dialog, grid dua kolom, gaya input/textarea, pratinjau foto bulat, pesan
  error, tombol aksi, dan penyesuaian layar kecil. Semua ukuran memakai `rem`.
- **`public/js/main.js`** — logika buka/tutup modal (Escape, klik backdrop,
  tombol Batal), isi form dari data profil, pratinjau foto sebelum diunggah,
  validasi tipe/ukuran, kirim `PATCH /api/profil`, unggah foto lebih dulu bila
  dipilih, perbarui tampilan profil, serta pesan status/error. Saat mode statis
  field dinonaktifkan dan muncul pesan agar menjalankan server.
- **`public/js/api.js`** — `request()` mendukung `FormData` (tanpa header JSON);
  tambah metode `upload()` dengan timeout 20 detik.
- **`src/routes/api.js`** — `POST /api/profil/foto` memakai `multer`:
  - simpan ke `public/uploads/avatars/` dengan nama acak
  - hanya JPG/PNG/WEBP/GIF, maksimal 2 MB
  - path relatif disimpan ke `users.foto_path`
  - foto lama otomatis dihapus saat diganti
  - file baru dihapus lagi bila penyimpanan ke database gagal
  - tanpa sesi login → `401`
- **`package.json` / `package-lock.json`** — menambah `multer` 2.5.0.
- **`public/uploads/avatars/.gitkeep`** — folder upload disiapkan.
- **`.gitignore`** — isi `public/uploads/avatars/*` diabaikan, kecuali
  `.gitkeep`.
- **`docs/BACKEND.md`** — endpoint foto, struktur folder upload, fitur profil,
  dan catatan backup ditambahkan; daftar "belum dikerjakan" diperbarui.

**Verifikasi:**
- Unggah `ex1.png` → `200`, path tersimpan, file dapat diakses
  (`200 image/png`). Ganti dengan `ex3.jpg` → file lama terhapus, file baru ada.
- `text/plain` → `400` "Tipe file tidak didukung...".
- File 3 MB → `400` "Ukuran foto maksimal 2 MB."; tanpa file → `400`
  "Pilih foto terlebih dahulu."; tanpa login → `401`.
- Uji end-to-end headless Chrome: modal terisi otomatis, nama/hobi diubah dan
  foto diunggah, profil langsung berubah, modal tertutup, status
  "Profil berhasil disimpan." tampil.
- Screenshot modal pada 1440×900 dan 1024×768 tampil rapi.
- Mode statis (`file://`): modal terbuka, tombol Simpan nonaktif, pesan
  "Mode statis: jalankan server (npm start) untuk mengubah profil."
- `npm audit`: 0 vulnerability.

**Catatan:**
- SVG sengaja tidak diizinkan untuk menghindari skrip di dalam gambar.
- Batas 2 MB dan daftar tipe ada di `src/routes/api.js` (mudah diubah).
- Satu foto per pengguna; file lama di folder upload dihapus otomatis.
- Tautan media sosial belum bisa diubah dari form (endpoint sudah mendukung
  `sosialMedia` bila nanti ditambahkan).

---

### 20. 19 Nov 2026 — Sistem hierarki kelas + jabatan terkunci
**Permintaan:** Menambahkan sistem hierarki kelas: Ketua Kelas, Wakil Ketua
Kelas, dan Bendahara. Ketua dan Wakil berhak mengubah mapel, jadwal, dan
memberi notifikasi (UI + kode menyusul). Bendahara masih placeholder. Jabatan
di profil tidak boleh diubah siapa pun; sistem penggantian jabatan akan dibahas
nanti.

**Perubahan:**
- **`src/peran.js`** (baru) — sumber kebenaran hierarki:
  - `ketua` → **Ketua Kelas**, izin `mapel`, `jadwal`, `notifikasi`
  - `wakil` → **Wakil Ketua Kelas**, izin sama
  - `bendahara` → **Bendahara**, belum ada izin (placeholder)
  - `siswa` → **Siswa**, tanpa izin khusus (fallback untuk nilai tak dikenal)
  - fungsi `normalisasi()`, `label()`, `izin()`, `boleh()`, dan `daftar()`.
- **`db/migrations/003_hierarki_kelas.sql`** (baru) — menambah
  `users.peran VARCHAR(20) DEFAULT 'siswa'`, memindahkan data `jabatan` lama
  ke peran yang sesuai, lalu menghapus kolom `jabatan` (label kini diturunkan
  dari peran).
- **`src/db.js`** — `petakanProfil()` mengembalikan `peran`, `jabatan` (label),
  dan `izin`; kolom `jabatan` dihapus dari whitelist update profil.
- **`src/routes/api.js`**:
  - login menyimpan `peran`, `jabatan`, dan `izin` di sesi;
  - middleware baru `butuhIzin('mapel' | 'jadwal' | 'notifikasi')` siap dipakai
    endpoint pengelolaan nanti (`401` belum login, `403` izin kurang);
  - `PATCH /api/profil` menolak `id`, `username`, `peran`, dan `jabatan`
    dengan `400 field_terkunci`.
- **`db/seed.js`** — `SEED_PERAN` (default `ketua`) menentukan peran akun awal;
  insert user memakai kolom `peran`.
- **`src/seed.js`** — profil awal memakai `peran: 'ketua'` (bukan `jabatan`).
- **`.env` / `.env.example`** — menambah `SEED_PERAN=ketua`.
- **`public/index.html`** — Jabatan di modal Ubah Profil menjadi teks
  read-only `#formJabatan` (bukan input), dengan keterangan "Diatur oleh
  sistem hierarki kelas."
- **`public/js/main.js`** — field `jabatan` dikeluarkan dari daftar field yang
  dikirim; modal hanya menampilkan label jabatan dari profil.
- **`public/css/style.css`** — gaya `.profilForm__readonly` (kotak bergaris
  putus, tetap memakai `var(--primary)` + `color-mix` dan `rem`).
- **`docs/BACKEND.md`** — bagian hierarki kelas, `SEED_PERAN`, skema
  `users.peran`, dan daftar pekerjaan lanjutan diperbarui.

**Verifikasi:**
- Migrasi `003` berjalan, kolom `users.peran` ada, akun `Random41` menjadi
  `ketua`; login mengembalikan `peran`, `jabatan`, dan `izin`.
- `GET /api/profil` dan `/api/bootstrap` menampilkan `jabatan: "Ketua Kelas"`.
- `PATCH /api/profil` dengan `jabatan` atau `peran` → `400 field_terkunci`;
  perubahan field lain (mis. `hobi`) tetap berhasil.
- Uji end-to-end headless Chrome: modal menampilkan "Ketua Kelas" sebagai teks
  read-only, simpan profil berhasil, status "Profil berhasil disimpan."
- Screenshot modal 1440×900 dan 1024×768 serta halaman Akun tampil rapi.
- `node --check` untuk semua file JS terkait lolos.

**Catatan:**
- Endpoint dan UI pengelolaan mapel/jadwal/notifikasi **belum dibuat**;
  `butuhIzin()` sudah disiapkan agar tinggal dipasang saat fiturnya dibahas.
- Penggantian jabatan belum punya UI/endpoint. Sementara peran bisa diubah
  lewat SQL atau `SEED_PERAN` saat seed.
- Bendahara sengaja tanpa izin sampai fiturnya dibahas.
- Label resmi yang dipakai: "Wakil Ketua Kelas" (disingkat WaKet Kelas).

---

### 21. 20 Nov 2026 — Halaman Konfigurasi (mapel, jadwal, notifikasi)
**Permintaan:** Menambahkan tombol **Konfigurasi** di header yang hanya tampil
untuk Ketua Kelas dan Wakil Ketua Kelas. Tombol membuka halaman konfigurasi
dengan daftar kategori di kiri (Mata Pelajaran, Jadwal, Notifikasi) dan panel
data di kanan. Ketiga kategori harus bisa **ditambah, diedit, dan dihapus** oleh
jabatan berwenang, dan perubahannya langsung terhubung ke halaman Tugas,
Jadwal, serta Notifikasi. Bendahara tetap placeholder, dan jabatan tetap tidak
bisa diubah siapa pun.

**Perubahan:**
- **`src/db.js`** — query CRUD baru:
  - mapel: `getMapelById()`, `createMapel()`, `updateMapel()`, `deleteMapel()`,
    plus `slugDasar()` + `slugUnik()` (slug otomatis, mis. "Bahasa Indonesia"
    → `bahasa-indonesia`, diberi akhiran `-2`, `-3`, ... bila bentrok);
  - jadwal: `getJadwalItem()`, `createJadwal()`, `updateJadwal()`,
    `deleteJadwal()` (urutan baru otomatis di akhir);
  - notifikasi: `createNotifikasi()`, `updateNotifikasi()`, `deleteNotifikasi()`.
- **`src/routes/api.js`** — endpoint baru yang semuanya dijaga
  `butuhIzin(...)`:
  - `POST/PATCH/DELETE /api/mapel[/:id]` (izin `mapel`),
  - `POST/PATCH/DELETE /api/jadwal[/:id]` (izin `jadwal`),
  - `POST/PATCH/DELETE /api/notifikasi[/:id]` (izin `notifikasi`).
  Validasi: nama/judul/isi wajib, hari harus salah satu dari `config.jadwal`,
  jam mulai + panjang tidak boleh melewati jam terakhir, ID tidak valid `400`,
  data tidak ada `404`.
- **`server.js`** — guard `GET /konfigurasi` dan `/konfigurasi.html`: belum
  login → `login.html`, peran tanpa izin → `index.html`. Guard dipasang sebelum
  fallback `index.html` agar tidak tertimpa.
- **`public/index.html`** — tautan `#btnKonfigurasi` (`<a href="konfigurasi.html">`)
  di antara Notifikasi dan Akun, default `hidden` sehingga pengguna lain tidak
  melihatnya (dan tetap tidak punya akses server).
- **`public/js/main.js`** — `aturTombolKonfigurasi(sesi)` menampilkan tombol
  hanya bila `sesi.izin` memuat `mapel`/`jadwal`/`notifikasi`. Tidak menyentuh
  `openTab`, `btnHNav`, `panels`, maupun logika dropdown.
- **`public/konfigurasi.html`** (baru) — header ringkas (brand + info sesi +
  tombol Kembali), daftar kategori dengan penghitung jumlah, panel kanan berisi
  judul, deskripsi, tombol "Buka halaman", tombol tambah, status, dan daftar
  item; modal tambah/edit dipakai ulang untuk ketiga kategori.
- **`public/js/konfigurasi.js`** (baru) — memuat `/api/bootstrap`, memeriksa
  `sesi.izin`, merender panel per kategori, membangun form sesuai kategori
  (mapel: nama/guru/jam/hari; jadwal: nama/hari/mulai/panjang; notifikasi:
  kategori/pengirim/judul/isi), lalu `POST`/`PATCH`/`DELETE` dan memuat ulang
  data. Hapus mapel memberi peringatan bahwa tugasnya ikut terhapus. Mode statis
  menampilkan pesan "butuh server", bukan error.
- **`public/css/style.css`** — bagian **14. Halaman Konfigurasi** (brand,
  header, layout dua kolom, nav kategori dengan indikator aktif, kartu item,
  tombol, status, state kosong/error, modal form, dan responsif ≤52rem/40rem).
  Semua memakai `var(--primary)` + `color-mix` dan `rem`; `select` ditambahkan
  ke gaya `.profilForm__field` agar seragam dengan input lain.
- **`docs/BACKEND.md`** — hierarki + daftar endpoint CRUD, guard halaman
  konfigurasi, struktur file, fitur frontend, dan sisa pekerjaan diperbarui.

**Verifikasi:**
- Login `Random41`/`claspace`: `/konfigurasi.html` → `200`; tombol Konfigurasi
  tampil di header (1440×900 dan 1024×768 tetap rapi, 5 item nav).
- CRUD lewat API: tambah/edit/hapus mapel (slug ikut berubah), jadwal, dan
  notifikasi berhasil; jumlah data kembali seperti semula setelah dibersihkan.
- Validasi: jadwal lewat jam terakhir → `400`, hari tidak dikenal → `400`,
  notifikasi tanpa isi → `400`, hapus ID tak ada → `404`.
- Peran `siswa` (akun uji sementara): halaman → `302 /index.html`, tombol
  Konfigurasi tetap `hidden`, dan ketiga endpoint `POST` → `403 akses_ditolak`.
  Peran `wakil`: halaman `200` dan CRUD berhasil. Tanpa login → `302
  /login.html`.
- Screenshot headless Chrome: panel mapel (1440×900), jadwal (1440×900),
  notifikasi (1024×768), modal tambah, dan modal edit — semua terbaca jelas.
- `node --check` untuk `db.js`, `routes/api.js`, `server.js`, `main.js`, dan
  `konfigurasi.js` lolos; tidak ada `px` baru di CSS bagian 14.

**Catatan:**
- `urutan` mapel/jadwal masih otomatis (data baru di akhir); UI geser urutan
  belum ada.
- Kategori notifikasi masih teks bebas dengan saran (datalist), belum tabel
  kategori.
- Hapus mapel bersifat cascade ke `tugas` sesuai skema, dan UI sudah
  memperingatkannya.
- Penggantian jabatan dan fitur Bendahara tetap menunggu pembahasan.

---

### 22. 21 Nov 2026 — Kategori mata pelajaran + tombol Konfigurasi jadi `<button>`
**Permintaan:** (1) Tombol **Konfigurasi** di header diubah dari `<a>` menjadi
`<button>` seperti tombol header lain, dengan catatan diuji dulu dan boleh
dibatalkan bila tidak efisien. (2) Menambahkan pengelolaan **kategori** mata
pelajaran: kategori bisa ditambah/diedit/dihapus, mapel bisa dipilihkan
kategorinya, dan dropdown kategori di halaman Tugas mengikuti data tersebut
(seperti "Bahasa" / "Kejurusan").

**Perubahan:**
- **`db/migrations/004_kategori_mapel.sql`** (baru) — tabel `mapel_kategori`
  (`nama`, `slug`, `urutan`), kolom `mapel.kategori_id` (`BIGINT UNSIGNED`,
  `NULL`, `ON DELETE SET NULL`), seed kategori **Bahasa** dan **Kejurusan**,
  lalu memetakan 4 mapel bahasa + 5 mapel kejuruan yang sudah ada.
- **`src/db.js`** — `listKategori()`, `getKategoriById()`, `createKategori()`,
  `updateKategori()`, `deleteKategori()`; helper slug dibuat generik
  (`slugDasar()`, `slugUnikTabel()`, `slugKategoriUnik()`); query mapel
  mengembalikan `kategoriId` + `kategori`; `bootstrap()` ikut mengirim
  `kategori`.
- **`src/routes/api.js`** — `GET/POST/PATCH/DELETE /api/kategori` (CRUD dijaga
  `butuhIzin('mapel')`), `validasiMapel()` menerima `kategoriId` opsional, dan
  kategori yang tidak ada → `400 kategori_not_found`. `PATCH` hanya mengubah
  kategori bila field `kategoriId` dikirim (bisa `null`).
- **`public/index.html`** — `#btnKonfigurasi` sekarang
  `<button class="btn btn__header" type="button" hidden>`; tampilan sama
  dengan tombol header lain (diuji lewat DevTools: tag, font, padding, dan
  warna identik).
- **`public/js/main.js`** — `aturTombolKonfigurasi()` memasang klik ke
  `window.location.href` (tombol tidak punya perilaku bawaan `<a>`);
  ditambahkan `renderDaftarMapel()` + satu listener delegasi di `#matPelList`
  untuk dropdown dinamis. Kode pengguna (`openTab`, `btnHNav`, `panels`,
  `matPelItems`) tidak diubah.
- **`public/konfigurasi.html`** — tombol **Kelola Kategori** di panel Mata
  Pelajaran dan modal `#modalKategori` (form nama, daftar kategori + jumlah
  mapel, tombol Edit/Hapus).
- **`public/js/konfigurasi.js`** — logika modal kategori (tambah/edit/hapus,
  status, konfirmasi hapus yang menjelaskan mapel tetap ada), pilihan
  **Kategori** di form mapel (termasuk "Tanpa kategori"), dan `aturBodyModal()`
  agar scroll body tetap terkunci selama salah satu modal terbuka.
- **`public/css/style.css`** — gaya pengelola kategori di bagian **14**
  (`.kategoriForm`, `.konfigurasiKategori*`), daftar bisa di-scroll, responsif
  ≤40rem; tetap `var(--primary)` + `color-mix` dan `rem`.
- **`src/seed.js` / `db/seed.js`** — data contoh kategori + `kategori` per
  mapel, insert `mapel_kategori` sebelum mapel, `kategori_id` saat insert, dan
  `mapel_kategori` masuk daftar tabel yang di-reset.
- **`docs/BACKEND.md`** — skema (`mapel_kategori`, relasi `ON DELETE SET NULL`),
  endpoint kategori, dropdown Tugas, dan struktur migrasi diperbarui.

**Verifikasi:**
- Migrasi `004` dijalankan: 2 kategori, 16 mapel (4 Bahasa, 5 Kejurusan,
  7 tanpa kategori).
- API: tambah/edit/hapus kategori berhasil dan slug unik otomatis
  (`bahasa-asing` → `bahasa-asing-2`); mapel dengan `kategoriId` tersimpan;
  `kategoriId: null` melepas kategori; kategori tidak valid → `400`;
  hapus kategori → mapel terkait tetap ada dengan `kategori_id = NULL`.
- Izin: `siswa` → `POST`/`DELETE /api/kategori` `403 akses_ditolak`; tanpa
  login → `401 belum_login`.
- UI konfigurasi (headless Chrome): tombol Kelola Kategori hanya tampil di
  panel Mapel, modal terbuka, tambah/edit/hapus kategori berhasil, form mapel
  menampilkan pilihan kategori, dan kartu mapel menampilkan
  "Kategori: …" / "Tanpa kategori".
- Halaman Tugas: 8 mapel tanpa kategori tampil langsung, 2 dropdown
  (Bahasa=4, Kejurusan=5); klik judul membuka dropdown (`aria-expanded`), klik
  mapel menampilkan detail. Markup statis tetap menjadi fallback tanpa server.
- Tombol header: tampil untuk ketua, klik berpindah ke `/konfigurasi.html`;
  `hidden` untuk siswa. `node --check` semua JS terdampak lolos; tidak ada
  `px` baru di bagian 14 CSS.

**Catatan:**
- Tombol `<button>` kehilangan perilaku klik-tengah/buka tab baru; diterima
  karena tampilan dan perilaku klik sama dengan tombol header lain.
- Urutan kategori/mapel masih otomatis di akhir; UI geser urutan belum ada.
- Hapus kategori tidak menghapus mapel (sesuai `ON DELETE SET NULL`).

---

### 23. 22 Nov 2026 — Menu "Anggota Kelas" di Pengaturan header
**Permintaan:** Memastikan tombol **Kelola Kategori** hanya muncul di panel
Mata Pelajaran pada halaman Konfigurasi, lalu menambahkan tombol **Anggota
Kelas** di menu **Pengaturan** header. Tombol tersebut membuka halaman berisi
daftar sederhana user-user di kelas beserta jabatan mereka.

**Perubahan:**
- **`src/db.js`** — `listAnggota()`: ambil akun dari tabel `users`, urutkan
  jabatan (ketua → wakil → bendahara → siswa) lalu nama; setiap baris
  dilengkapi `jabatan` dari `peran.js` (label resmi), tanpa `password_hash`.
- **`src/routes/api.js`** — endpoint baru `GET /api/anggota` (wajib login,
  semua peran boleh melihat).
- **`server.js`** — guard `GET /anggota` dan `/anggota.html`: belum login →
  `login.html`.
- **`public/index.html`** — item **Anggota Kelas** (`<a href="anggota.html">`)
  di dropdown Pengaturan, setelah "Pengaturan Akun".
- **`public/anggota.html`** (baru) — header ringkas (brand + sesi + Kembali),
  judul, jumlah anggota, dan daftar kartu anggota.
- **`public/js/anggota.js`** (baru) — memuat `/auth/me` + `/api/anggota`,
  merender nama, `@username`, nama lengkap, kelas, dan badge jabatan; `401`
  diarahkan ke login, tanpa server tampil pesan mode statis.
- **`public/css/style.css`** — bagian **15. Halaman Anggota Kelas**
  (`.anggotaJumlah`, `.anggotaItem`, varian badge jabatan) memakai
  `var(--primary)` + `color-mix` dan `rem`.
- **`docs/BACKEND.md`** — endpoint, struktur file, halaman anggota, dan status
  menu Settings diperbarui.
- **Kelola Kategori** tetap hanya tampil di panel Mata Pelajaran (memang
  kategori tersebut milik mapel); tidak ada perubahan perilaku.

**Verifikasi:**
- `GET /api/anggota` (login ketua) mengembalikan daftar dengan `jabatan`
  yang benar dan tanpa hash password; tanpa login → `401 belum_login`.
- Halaman `/anggota.html`: login ketua → daftar tampil; akun uji tambahan
  (wakil/siswa) muncul terurut sesuai jabatan; badge dan jumlah sesuai.
- Belum login membuka `/anggota.html` → diarahkan ke `login.html`.
- Menu Pengaturan: item **Anggota Kelas** tampil dan mengarah ke halaman
  anggota; item lain tetap seperti sebelumnya.
- `node --check` untuk `db.js`, `routes/api.js`, `server.js`, dan
  `anggota.js` lolos; tidak ada `px` baru di CSS bagian 15.

**Catatan:**
- Halaman anggota hanya menampilkan data akun (bukan data sensitif) dan bisa
  dilihat semua peran yang login.
- Pengurutan memakai `FIELD(peran, ...)`, jadi cocok untuk MySQL yang dipakai
  proyek ini.
- Menu Settings lain (Pengaturan Akun, Preferensi, Bahasa, Bantuan, Tentang)
  masih placeholder.

---

### 24. 22 Nov 2026 — Deteksi bentrok jadwal (error/warning)
**Permintaan:** Menambahkan sistem error/warning pada jadwal ketika jadwal
baru beririsan dengan jadwal yang sudah ada. Contoh: menambahkan "Mat" pada
Senin jam 1-2 padahal jam tersebut sudah dipakai Agama harus ditolak/diberi
peringatan.

**Perubahan:**
- **`src/db.js`** — `cariJadwalBentrok(hari, mulai, panjang, kecualiId)`:
  mencari jadwal lain di hari yang sama yang rentang jamnya beririsan
  (inklusif), dengan opsi mengecualikan jadwal yang sedang diedit.
- **`src/routes/api.js`** — `POST/PATCH /api/jadwal` menolak bentrok dengan
  `409 jadwal_bentrok` dan pesan yang menyebut nama, hari, serta jam jadwal
  yang bertabrakan (mis. `"Agama" (Senin, jam 1 - 4)`). Saat `PATCH`, jadwal
  itu sendiri dikecualikan; ID yang tidak ada tetap `404`.
- **`public/js/konfigurasi.js`** — form jadwal memeriksa bentrok lebih dulu
  memakai data `/api/bootstrap`, lalu menampilkan pesan error di modal tanpa
  mengirim request. Pesan error lama dibersihkan setiap kali submit.
- **`docs/BACKEND.md`** — perilaku `409 jadwal_bentrok`, rentang inklusif, dan
  pengecualian saat edit dicatat.

**Verifikasi:**
- `POST /api/jadwal` "Mat" Senin 2-3 → `409`, pesan menyebut **Agama**
  (Senin, jam 1-4) dan jadwal lain yang juga beririsan.
- `POST` Senin 9-10 (bersebelahan dengan blok 5-8) → `201` (tidak dianggap
  bentrok), lalu data uji dihapus.
- `PATCH` jadwal "aaa" ke Senin 3-4 → `409`; `PATCH` dengan rentang aslinya
  (Selasa 4-6) → `200` karena dirinya sendiri dikecualikan.
- `PATCH /api/jadwal/99999` → `404 jadwal_not_found`.
- UI Konfigurasi (headless Chrome): submit Mat Senin 2-3 menampilkan error
  merah dan modal tetap terbuka; setelah diubah ke Selasa 1-2 data tersimpan,
  modal tertutup, dan status "Jadwal berhasil ditambahkan".
- `node --check` untuk `db.js`, `routes/api.js`, `konfigurasi.js` lolos.

**Catatan:**
- Pemeriksaan hanya berlaku saat tambah/ubah jadwal; data lama yang sudah
  terlanjur beririsan tidak diubah otomatis. Saat pengujian ditemukan jadwal
  lama **"d"** (Senin 1-2) yang sudah beririsan dengan **"Agama"** (1-4);
  data tersebut dibiarkan agar tidak mengubah data milik Anda.
- Bentrok dihitung per hari, bukan lintas hari, dan jam bersifat inklusif
  (jam 1-2 memakai jam 1 dan 2).

---

### 25. 22 Nov 2026 — Panel tugas menjadi dropdown judul + informasi
**Permintaan:** Di halaman Tugas, panel `class="tugaslistCont"` diubah agar
setiap tugas berupa dropdown: judul tugas menjadi judul dropdown, dan
informasi tugas menjadi item-item di dalam dropdown.

**Perubahan:**
- **`public/js/main.js`** — `tampilkanMatPel()` tidak lagi mencetak satu baris
  teks per tugas. Setiap tugas dirender oleh `buatTugasDropdown()`:
  - `<button class="btn btn-listdrop tugasItem__toggle">` memakai judul tugas
    dan `aria-expanded="false"`;
  - isi dropdown memakai pola `.list__item-grid` / `.dropped` yang sudah ada
    (animasi buka-tutup 0.5s), berisi daftar `.tugasInfo__item`:
    **Deskripsi** (bila ada), **Status** (Selesai / Belum selesai), dan
    **Deadline** (format Indonesia, mis. "1 Desember 2026").
  - Satu listener delegasi dipasang sekali pada `#tugasList`, jadi tetap
    bekerja ketika daftar diganti saat memilih mapel lain. Placeholder statis
    ikut memakai dropdown yang sama.
- **`public/css/style.css`** — bagian **16. Dropdown Tugas (Halaman Tugas)**:
  `.tugasItem`, `.tugasItem__toggle`, `.tugasItem__judul`, `.tugasInfo`,
  `.tugasInfo__item`, `.tugasInfo__label`, `.tugasInfo__nilai` — memakai
  `color-mix` dan `rem`, konsisten dengan dropdown kategori mapel.
- **`docs/BACKEND.md`** — perilaku dropdown tugas dicatat di bagian frontend.

**Verifikasi:**
- Halaman Tugas → pilih **Agama - Islam**: 3 tugas tampil sebagai tombol
  dropdown, semuanya tertutup (`aria-expanded="false"`).
- Klik satu tugas: `dropped` aktif, tinggi isi > 0, dan info tampil
  (Deskripsi, Status, Deadline). Klik lagi: menutup kembali (tinggi 0).
- Tugas tanpa deskripsi hanya menampilkan Status + Deadline; deadline kosong
  tampil "Belum ditentukan".
- Data uji dengan deskripsi + deadline `2026-12-01` tampil sebagai
  "1 Desember 2026"; data uji sudah dihapus.
- Tampilan 1440 dan 768 lebar tetap rapi; tidak ada `px` baru di CSS bagian 16;
  `node --check public/js/main.js` lolos.

**Catatan:**
- Perubahan hanya pada tampilan; endpoint `GET /api/mapel` dan struktur data
  tugas tidak berubah.
- Status masih dari `tugas_status`; belum ada aksi menandai selesai di UI.

---

### 26. 22 Nov 2026 — Perbaikan dan implementasi penambahan notifikasi di halaman Konfigurasi
**Permintaan:** Di halaman Konfigurasi, sistem menambahkan notifikasi belum diimplementasikan. Tolong tambahkan sistem/fitur tersebut!

**Perubahan:**
- **`public/konfigurasi.html`** — Mengubah ID judul panel dari `id="konfigurasiJudul"` menjadi `id="konfigurasiPanelJudul"` untuk menghilangkan konflik ID dengan input judul modal form.
- **`public/js/konfigurasi.js`**:
  - Menyelesaikan konflik ID DOM: input judul notifikasi kini memakai `id="konfigurasiNotifJudul"` dan `el.judul` membaca `id="konfigurasiPanelJudul"`, sehingga membaca nilai input tidak lagi menghasilkan `TypeError` akibat terbaca ke elemen `<h1>`.
  - Fungsi utilitas `nilai(id)` diperketat agar mengembalikan string kosong dengan aman bila elemen bukan input atau tidak memiliki atribut `.value`.
  - Form notifikasi (`isiFieldNotifikasi`): nilai default pengirim otomatis terisi dengan jabatan pengguna yang sedang login (`sesi.jabatan`, misal "Ketua Kelas" / "Wakil Ketua Kelas") saat mode tambah baru, serta placeholder yang informatif.
  - Menambahkan fungsi pembaruan dinamis `perbaruiDatalistKategoriNotif()` pada `<datalist id="konfigurasiKategoriList">` agar saran kategori otomatis memuat kategori yang pernah dibuat di notifikasi.
  - Mendukung navigasi langsung via URL hash (misal membuka `konfigurasi.html#notifikasi`).
- **`CHANGELOG.md`** — Entri #26 dicatat dan ringkasan status diperbarui.

**Verifikasi:**
- Sintaks JavaScript diperiksa via `node --check` pada `public/js/konfigurasi.js` dan file backend terkait (lolos tanpa error).
- Logika pengumpulan data form notifikasi (`kumpulkanData`) diverifikasi membaca kategori, pengirim, judul, dan isi dengan benar.

**Catatan:**
- Endpoint backend `POST/PATCH/DELETE /api/notifikasi` dan query database `createNotifikasi` sudah tersedia sebelumnya; kendala utama sebelumnya terjadi karena bentrok ID di DOM frontend yang menghentikan eksekusi pengiriman data.

---

### 27. 22 Nov 2026 — Fitur Sign Up (Pendaftaran Akun Baru) di Halaman Login
**Permintaan:** Di halaman Login, tolong tambahkan fitur/sistem Sign Up Account. Untuk sementara, hanya akan membuat akun berbeda dan tetap mengarahkan ke html yang sama. Dengan rencana masuk ke kelas melalui kode seperti sistem pada Google Classroom.

**Perubahan:**
- **`src/db.js`** — Menambahkan fungsi `createUser(data)`: membuat akun baru di tabel `users` (dengan hash bcrypt, default peran `siswa`, kelas default `XI RPL 2` atau bersama kode kelas) dan inisialisasi entri di tabel `pengaturan`.
- **`src/routes/api.js`** — Menambahkan endpoint `POST /api/auth/register` (beserta alias `/api/auth/signup`):
  - Validasi username (minimal 3, maksimal 50 karakter, pola alfanumerik/titik/strip/garis bawah), password (minimal 6 karakter), serta nama lengkap.
  - Pengecekan keunikan username (menolak duplikasi dengan `409 username_terdaftar`).
  - Hashing password menggunakan `bcryptjs` (cost 10).
  - Pembuatan sesi login otomatis (`req.session.user`) setelah registrasi sukses, sehingga pengguna langsung terautentikasi tanpa harus login ulang manual.
- **`public/login.html`**:
  - Menambahkan tab switcher autentikasi (`.authTabs`) untuk beralih antara "Masuk" dan "Daftar Akun", serta tautan cepat di bawah form.
  - Menambahkan form pendaftaran (`#registerForm`): Nama Lengkap, Username, Password, Ulangi Password, dan field opsional "Kode Kelas" (disiapkan untuk skema bergabung kelas via kode seperti Google Classroom).
- **`public/js/login.js`**:
  - Menangani logika peralihan tab/form Masuk dan Daftar, termasuk sinkronisasi teks judul/subjudul dan autofokus input.
  - Mendukung deteksi URL hash (misal `login.html#daftar` atau `#register` langsung membuka form pendaftaran).
  - Validasi sisi klien (kelengkapan field, minimal panjang password, pencocokan konfirmasi password).
  - Integrasi API `POST /auth/register` dengan penanganan error ramah (termasuk deteksi `endpoint_not_found` bila server belum direstart) dan pengalihan otomatis ke `index.html`.
- **`public/css/style.css`** — Menambahkan gaya bagian 12 untuk `.authTabs`, `.authTab`, `.loginOptional`, `.loginHint`, `.loginSwitch`, dan `.btnLink` menggunakan `var(--primary)`, `color-mix`, dan `rem`.
- **`docs/BACKEND.md`** & **`CHANGELOG.md`** — Dokumentasi endpoint baru dan pembaruan catatan proyek.

**Verifikasi:**
- Sintaks diperiksa via `node --check` untuk `public/js/login.js`, `src/routes/api.js`, dan `src/db.js` (semua lolos tanpa error).
- Struktur form, nama field, validasi password match, dan alur pendaftaran dipastikan berjalan sesuai spesifikasi.

**Catatan:**
- Akun baru otomatis memiliki peran `siswa` dan tetap mengakses halaman yang sama (`index.html`).
- Field kode kelas opsional telah disediakan di antarmuka dan backend sebagai persiapan untuk fitur bergabung kelas ala Google Classroom pada tahap berikutnya.

---

### 28. 22 Nov 2026 — Dukungan CORS, auto-origin backend port 3000, dan penanganan error database
**Permintaan:** Server.js sudah jalan (IDE VS Code) tetapi error server belum dijalankan muncul.

**Perubahan:**
- **`server.js`**:
  - Menambahkan middleware CORS (`Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials: true`, dan respon preflight `OPTIONS`) sehingga request dari VS Code Live Server (port 5500), VS Code Live Preview, atau Laragon Apache/Nginx (port 80) dapat mengakses backend Express port 3000 tanpa terblokir browser.
  - Memperjelas error handler Express: jika koneksi MySQL terputus/belum dijalankan di Laragon (`ECONNREFUSED` / `EACCES`), server mengembalikan status 503 dengan pesan `"Database MySQL belum terhubung. Pastikan MySQL di Laragon sudah berjalan (klik Start All)"`.
- **`public/js/api.js`**:
  - Menambahkan logika penentuan `base` dinamis (`ambilBaseUrl`): jika frontend dibuka bukan dari port 3000 (misal `file://`, VS Code Live Server port 5500, atau Laragon `*.test`), API client otomatis mengarahkan panggilan ke `http://localhost:3000/api`.
  - Mengubah opsi `credentials` menjadi `'include'` agar sesi cookie login tetap terbawa meskipun request bersifat cross-origin.
- **`public/js/login.js`**:
  - Memperinci pesan error koneksi: jika terjadi `network_error`, form memberitahu bahwa backend berada di `http://localhost:3000` dan menyarankan membuka halaman langsung lewat `http://localhost:3000/login.html`.
  - Menangani error `database_down` secara khusus dengan pesan edukatif terkait MySQL Laragon.

**Verifikasi:**
- Logika penentuan URL API diuji di Node.js untuk 5 skenario (localhost:3000, 127.0.0.1:3000, Live Server port 5500, protokol file://, dan Laragon *.test) — seluruhnya lolos (100% pass).
- Sintaks diperiksa via `node --check` untuk `server.js`, `public/js/api.js`, dan `public/js/login.js`.

**Catatan:**
- Akses paling optimal tetap melalui `http://localhost:3000/login.html`, namun dengan pembaruan ini, membuka via Live Server maupun Laragon tetap dapat terhubung ke backend Express port 3000.

---

### 29. 23 Nov 2026 — Analisis perubahan terakhir & perbaikan error Konfigurasi
**Permintaan:** Beberapa perubahan kecil sudah dilakukan dan sepertinya ada
error. Minta analisis perubahan tersebut dan perbaikan bila memang ada error.

**Hasil analisis:**
1. **Server/MySQL mati** — saat diperiksa, MySQL tidak berjalan
   (`ECONNREFUSED 127.0.0.1:3306`) sehingga `npm start` menampilkan
   "Database TIDAK terhubung" dan API membalas `503 Server Unavailable`.
   MySQL dan server dijalankan ulang; koneksi pulih tanpa perlu mengubah kode.
2. **Halaman Konfigurasi tertahan di "Memuat konfigurasi..."** — penyebabnya
   `public/konfigurasi.html` kehilangan `<script src="js/konfigurasi.js">`
   (hanya `js/api.js` yang tersisa). Akibatnya tidak ada satu pun request API
   dan tidak ada error di konsol karena script halaman memang tidak dimuat.
3. **Dropdown "Mata pelajaran" pada form Jadwal kosong** — pilihan sudah
   berisi nama mapel, tetapi `value` diisi string kosong untuk data baru
   sehingga tidak ada opsi terpilih (tampil kosong dan submit ditolak dengan
   "Nama kegiatan/jadwal wajib diisi"). Saat mengedit jadwal lama yang namanya
   tidak ada di daftar mapel (mis. "Agama"), namanya juga bisa hilang.
4. **Tombol `hidden` tetap terlihat** — `.konfigurasiBtn` memakai
   `display: inline-flex`, sehingga atribut `hidden` tidak berpengaruh.
   Akibatnya **Kelola Kategori** tetap muncul di panel Jadwal/Notifikasi dan
   tombol **Batal edit** selalu tampil di modal kategori.

**Perubahan:**
- **`public/konfigurasi.html`** — menambahkan kembali
  `<script src="js/konfigurasi.js"></script>` di akhir `<body>` (setelah
  `api.js` dan datalist), sehingga halaman memuat data dan CRUD kembali aktif.
- **`public/js/konfigurasi.js`**:
  - `isiFieldJadwal()`: pilihan mata pelajaran diambil dari daftar mapel dan
    otomatis memilih opsi pertama untuk jadwal baru; jika sedang mengedit
    jadwal lama yang namanya tidak ada di daftar, nama lama ditambahkan sebagai
    opsi agar tidak hilang; jika daftar mapel kosong, kolom kembali menjadi
    input teks supaya jadwal tetap bisa dibuat.
  - Menghapus `console.log` debug pada `muatUlangData()`.
- **`public/css/style.css`** — menambahkan `.konfigurasiBtn[hidden]` ke aturan
  `display: none`, sehingga **Kelola Kategori** benar-benar hanya tampil di
  panel Mata Pelajaran dan **Batal edit** hanya muncul saat mengedit kategori.
- **`docs/BACKEND.md`** — mencatat dropdown mapel pada form jadwal, perilaku
  server saat database mati (503 + pulih otomatis), dan dukungan CORS.
- **`CHANGELOG.md`** — entri #29 dan ringkasan status diperbarui.

**Verifikasi:**
- `GET /api/health` → `200` dengan `database: ok`; login ketua berhasil.
- Halaman Konfigurasi: berubah dari "Memuat konfigurasi..." menjadi panel
  Mapel (1 item), lalu Jadwal (9 item) dan Notifikasi (5 item) tanpa error
  konsol; jumlah di navigasi `mapel=1, jadwal=9, notifikasi=5`.
- Form Jadwal: dropdown berisi `Test01` dan otomatis terpilih; submit
  Senin jam 2-3 ditolak `409` dengan pesan bentrok **Agama** (jam 1-4);
  submit Kamis jam 1-2 berhasil (lalu data uji dihapus).
- Edit jadwal lama **Agama**: dropdown berisi `Agama` (terpilih) + `Test01`,
  sehingga nama lama tidak hilang.
- **Kelola Kategori**: `display: flex` di panel Mapel, `display: none` di
  Jadwal dan Notifikasi. **Batal edit** di modal kategori juga tersembunyi.
- Perubahan #27 (Sign Up): tab Daftar tampil, pendaftaran lewat UI berhasil
  membuat akun `siswa`, sesi langsung aktif dan diarahkan ke `index.html`;
  API menolak password < 6, username tidak valid (`400`), dan username
  duplikat (`409`). Akun uji sudah dihapus.
- Perubahan #28 (CORS): `Origin: http://localhost:5500` mendapat
  `Access-Control-Allow-Origin` yang sesuai + `Allow-Credentials: true`;
  preflight `OPTIONS` → `204`.
- Perubahan #26 (Notifikasi): buka `konfigurasi.html#notifikasi` langsung
  memilih panel Notifikasi; tambah notifikasi lewat UI berhasil, pengirim
  default "Ketua Kelas", data uji sudah dihapus.
- `node --check` untuk `public/js/konfigurasi.js` lolos; tidak ada error
  konsol/500 pada semua halaman yang diuji.

**Catatan:**
- Data yang ada saat ini (mapel **Test01**, 9 jadwal, 5 notifikasi) adalah
  data dari perubahan Anda dan **tidak diubah**; hanya data uji sementara yang
  dihapus.
- CORS saat ini memantulkan `Origin` yang masuk agar mudah dipakai dari Live
  Server/Laragon. Untuk produksi, batasi origin ke domain yang dikenal.

---

### 30. 25 Nov 2026 — Tambah tugas (khusus Penanggung Jawab) + deskripsi & centang status
**Permintaan:** Di halaman Tugas, tambahkan tombol **Tambah** yang hanya dapat
dilihat oleh **Penanggung Jawab** (jabatan baru). User dapat memasukkan judul
tugas, deskripsi tugas, status, dan deadline. Di atas status, tambahkan ruang
untuk deskripsi tugas. Di bagian kiri status, tambahkan tombol centang yang
dapat dicek user dan mengganti status menjadi **Sudah Selesai**.

**Perubahan:**
- **`src/peran.js`** — menambahkan peran baru `penanggung_jawab`
  (**Penanggung Jawab**) dengan izin `tugas`. Urutan jabatan kini
  `ketua → wakil → penanggung_jawab → bendahara → siswa`.
- **`src/db.js`**:
  - `getTugasById()`, `createTugas()`, dan `setStatusTugas()`.
  - `createTugas()` menyimpan status awal ke `tugas_status` milik pembuat
    (status memang per pengguna), lalu mengembalikan tugas beserta statusnya.
  - `listAnggota()` memakai urutan jabatan baru.
- **`src/routes/api.js`**:
  - `POST /api/tugas` (butuh izin `tugas` / hanya Penanggung Jawab) menerima
    `mapelId`, `judul`, `deskripsi`, `status` (`belum`/`selesai`), dan
    `deadline` (`YYYY-MM-DD`, tanggal tidak valid ditolak `400`;
    mapel tidak ada `404`).
  - `PATCH /api/tugas/:id/status` untuk semua pengguna yang login: mengubah
    status tugas **miliknya sendiri** (`belum`/`selesai`).
  - `GET /api/tugas` kini juga menyertakan `mapelId`.
- **`public/index.html`** — tombol **Tambah** + area pesan status di samping
  judul "Tugas", serta modal `#modalTambahTugas` dengan field mata pelajaran,
  judul, deskripsi, status, dan deadline.
- **`public/js/main.js`**:
  - Tombol **Tambah** hanya ditampilkan bila sesi punya izin `tugas`
    (`aturTombolTambahTugas`).
  - Modal tambah tugas mengisi pilihan mapel dari data API, otomatis memilih
    mapel yang sedang dibuka, mengirim `POST /api/tugas`, lalu menyegarkan
    daftar tugas.
  - Dropdown tugas kini **selalu** menampilkan ruang **Deskripsi** di atas
    status (teks "Belum ada deskripsi." bila kosong), baris **Status** dengan
    **checkbox di kiri**, dan **Deadline**.
  - Perubahan checkbox mengirim `PATCH /api/tugas/:id/status`, memperbarui
    teks status, dan menyimpan status di data lokal agar bertahan saat mapel
    dibuka ulang. Mencabut centang mengembalikan status ke "Belum selesai".
  - Placeholder statis tetap memakai bentuk dropdown yang sama; checkbox
    dinonaktifkan karena tidak ada ID tugas, dan form menampilkan pesan mode
    statis.
- **`public/css/style.css`** — aturan untuk header Tugas + tombol Tambah,
  pesan status, ruang deskripsi, checkbox status, serta form modal tambah
  tugas (bagian 16 dan 17). Semua ukuran tetap memakai `rem` dan warna
  `var(--primary)` + `color-mix`.
- **`db/seed.js`** — komentar `SEED_PERAN` mencantumkan `penanggung_jawab`.
- **`docs/BACKEND.md`** — tabel peran, endpoint baru, izin `tugas`, dan
  perilaku UI tugas diperbarui; catatan "status tugas belum dibuat" diganti.

**Verifikasi:**
- API: login ketua `POST /api/tugas` → `403 akses_ditolak`; login
  Penanggung Jawab → `201` dengan judul/deskripsi/status/deadline yang benar.
  `PATCH .../status` → `200`, status Penanggung Jawab berubah `selesai`
  sementara akun ketua tetap `belum` (status per pengguna).
- Validasi: deadline `2026-02-31` → `400`, judul kosong → `400`, mapel tidak
  ada → `404`, status tidak dikenal → `400`.
- UI (headless Chrome, 1440×900): tombol **Tambah** tampil untuk
  Penanggung Jawab, modal terisi mapel yang dipilih, simpan berhasil, dropdown
  menampilkan Deskripsi → Status (checkbox) → Deadline, centang mengubah teks
  menjadi **Sudah selesai** dan tersimpan di API; mencabut centang kembali ke
  **Belum selesai**. Tidak ada error konsol/HTTP.
- Lebar 768 px: tidak ada overflow horizontal; tombol dan dropdown tetap rapi.
- Akun ketua: tombol **Tambah** tersembunyi (`display: none`).
- Data uji (mapel, akun Penanggung Jawab, tugas, sesi) sudah dihapus; data
  pengguna tidak diubah.

**Catatan:**
- Status tugas bersifat **per pengguna** (`tugas_status`), jadi centang satu
  akun tidak mengubah status akun lain. Tidak ada perubahan skema database.
- Belum ada UI untuk mengganti jabatan menjadi **Penanggung Jawab**; untuk
  sementara atur lewat SQL:
  `UPDATE users SET peran='penanggung_jawab' WHERE username='...';`
  Setelah diubah, pengguna harus **login ulang** agar sesi memuat izin
  `tugas` yang baru.

---

### 31. 25 Nov 2026 — Ketua & Wakil Ketua dapat mengganti jabatan anggota lain
**Permintaan:** Ubah **Ketua Kelas** dan **Wakil Ketua Kelas** supaya dapat
mengganti jabatan anggota lain.

**Perubahan:**
- **`src/peran.js`** — izin baru `jabatan` untuk `ketua` dan `wakil`; helper
  `ada()`, `peringkat()`, `bolehUbahJabatan()`, dan `bolehMemberiJabatan()`.
  Aturan hierarki: tidak bisa mengubah anggota yang jabatannya lebih tinggi,
  dan tidak bisa memberi jabatan yang lebih tinggi dari jabatan sendiri.
- **`src/db.js`** — `getUserById()`, `setPeranUser()`, dan `hapusSesiUser()`.
  `hapusSesiUser()` menghapus semua sesi login akun tersebut dari tabel
  `sessions` supaya jabatan barunya langsung berlaku (wajib login ulang).
- **`src/routes/api.js`**:
  - `GET /api/anggota` kini menambahkan `bisaDiubah` dan `peranTersedia` per
    anggota, dihitung dari izin serta hierarki pengguna yang meminta.
  - `PATCH /api/anggota/:id/peran` (butuh izin `jabatan`) menerima `{ peran }`.
    Menolak jabatan sendiri (`400 tidak_bisa_diri_sendiri`), jabatan asing
    (`400 invalid_peran`), ID/anggota tidak ada (`400`/`404`), dan pelanggaran
    hierarki (`403 akses_ditolak`). Sesi target yang berubah dihapus.
- **`public/anggota.html`** + **`public/js/anggota.js`** — setiap baris anggota
  lain yang boleh diubah menampilkan pilihan **Jabatan** dan tombol
  **Simpan**. Setelah disimpan, daftar dimuat ulang (badge + urutan langsung
  berubah) dan pesan sukses muncul. Baris sendiri dan baris berjabatan lebih
  tinggi tidak menampilkan kontrol. Peran tanpa izin `jabatan` (mis. siswa)
  tidak melihat kontrol apa pun.
- **`public/css/style.css`** — gaya `.anggotaSisi`, `.anggotaAtur`, pilihan
  jabatan, dan tombol simpan (tetap `rem` + `var(--primary)`/`color-mix`),
  plus penyesuaian layar sempit.
- **`docs/BACKEND.md`** — tabel izin, aturan hierarki penggantian jabatan,
  endpoint baru, perilaku halaman Anggota, dan daftar "belum dikerjakan"
  diperbarui.

**Verifikasi:**
- API: `GET /api/anggota` sebagai ketua → baris sendiri `bisaDiubah: false`,
  baris siswa `bisaDiubah: true` dengan 5 pilihan jabatan.
- Ketua mengubah siswa → Penanggung Jawab: `200`, data berubah, dan sesi lama
  akun target langsung `401` (2 sesi dihapus).
- Validasi: ubah jabatan sendiri → `400 tidak_bisa_diri_sendiri`; peran asing
  /tanpa `peran` → `400 invalid_peran`; ID tidak valid → `400 invalid_id`;
  anggota tidak ada → `404`.
- Siswa mencoba `PATCH` → `403 akses_ditolak`.
- Wakil: mengubah ketua → `403` (lebih tinggi), mempromosikan ke ketua →
  `403`, mengubah anggota menjadi bendahara → `200`. Daftar sebagai wakil
  hanya menawarkan `wakil, penanggung_jawab, bendahara, siswa` dan baris ketua
  tidak bisa diubah.
- UI (headless Chrome, 1440×900): ketua melihat pilihan jabatan pada baris
  anggota lain (bukan baris sendiri), memilih Penanggung Jawab → badge dan
  urutan berubah, pesan "… perlu login ulang …" muncul; dikembalikan ke Siswa
  → badge kembali. Siswa tidak melihat satu pun kontrol. Lebar 768 px: tidak
  ada overflow horizontal. Tidak ada error konsol/HTTP.
- Data uji (akun target/wakil/siswa dan sesinya) sudah dihapus; akun
  `Random41` dan `Test01-1` kembali ke jabatan semula.

**Catatan:**
- Tidak ada perubahan skema database.
- Karena sesi target dihapus, anggota yang jabatannya diubah harus **login
  ulang**. Ini mencegah sesi lama tetap memakai izin jabatan sebelumnya.
- Belum ada riwayat perubahan jabatan (siapa mengubah siapa dan kapan).

---

### 32. 25 Nov 2026 — Ringkasan status tugas per pengguna
**Permintaan:** Ubah pengecekan status tugas menjadi per pengguna; setelah
dikonfirmasi, bentuk yang dipilih adalah **ringkasan per pengguna** seperti
"X dari Y tugas selesai" untuk akun yang sedang login.

**Catatan penting:** Status tugas memang **sudah** tersimpan per pengguna
(`tugas_status`, sejak entri #30). Perubahan ini menambahkan tampilan ringkasan
yang membaca status milik pengguna tersebut; tidak ada perubahan pada cara
penyimpanan status.

**Perubahan:**
- **`public/index.html`** — elemen `#tugasRingkasan` di bawah judul "Tugas",
  di atas pesan status dan daftar tugas (`role="status"`, `aria-live="polite"`).
- **`public/js/main.js`**:
  - `perbaruiRingkasanTugas()` menghitung tugas pada mapel yang sedang dibuka:
    `"X dari Y tugas selesai"`, atau `"Semua N tugas selesai"` bila tuntas
    (dengan kelas `.tugasRingkasan--selesai`).
  - Dipanggil saat mapel ditampilkan, setelah checkbox status diubah, dan
    setelah tugas baru ditambahkan (lewat render ulang daftar tugas).
  - Disembunyikan bila mapel belum dipilih, belum punya tugas, atau sedang
    memakai placeholder statis.
- **`public/css/style.css`** — gaya `.tugasRingkasan` (pill kecil) dan varian
  selesai; tetap memakai `rem`, `var(--primary)`, dan `color-mix`.
- **`docs/BACKEND.md`** — perilaku halaman Tugas diperbarui (ringkasan per
  pengguna).

**Verifikasi (headless Chrome, 1440×900, dua akun):**
- Mapel uji dengan 2 tugas: awalnya `0 dari 2 tugas selesai`; centang satu →
  `1 dari 2 tugas selesai`; centang keduanya → `Semua 2 tugas selesai`
  (pill berubah hijau); cabut satu centang → `1 dari 2 tugas selesai`.
- Muat ulang halaman lalu buka mapel yang sama → ringkasan tetap
  `1 dari 2 tugas selesai` (diambil dari `tugas_status` pengguna).
- Akun lain membuka mapel yang sama → `0 dari 2 tugas selesai` (status milik
  akun itu sendiri, bukan milik akun pertama).
- Lebar 768 px: tidak ada overflow horizontal; tidak ada error konsol/HTTP.
- Data uji (mapel, tugas, akun, sesi) sudah dihapus; data pengguna yang ada
  tidak diubah.

**Catatan:** Ringkasan mengikuti **mapel yang sedang dibuka**, bukan total
seluruh mapel. Karena status sudah per pengguna, tidak ada migrasi database.

---

### 33. 26 Nov 2026 — Kotak konfigurasi & ringkasan tugas tanpa sudut membulat
**Permintaan:** Ubah gaya kotak/box pada halaman Konfigurasi dan box ringkasan
status tugas menjadi kotak bersudut tegas (tanpa `border-radius`).

**Perubahan (hanya CSS, `public/css/style.css`):**
- `.tugasRingkasan` — `border-radius` dari `62.4375rem` (pill) menjadi `0`,
  sehingga ringkasan "X dari Y tugas selesai" tampil sebagai kotak.
- `.konfigurasiNav`, `.konfigurasiPanel` — kotak kiri (daftar kategori) dan
  panel kanan tanpa radius.
- `.konfigurasiNav__item` — tombol kategori di panel kiri berbentuk kotak.
- `.konfigurasiItem` — kartu tiap mata pelajaran/jadwal/notifikasi tanpa radius.
- `.konfigurasiKosong` — kotak "belum ada data" tanpa radius.
- `.konfigurasiStatus` — pesan status sukses/gagal tanpa radius.
- `.konfigurasiKategori__item` — baris kategori di modal tanpa radius.
- `.konfigurasiPage .modal__dialog` — dialog tambah/edit pada halaman
  Konfigurasi tanpa radius (khusus halaman ini; dialog di halaman lain tidak
  berubah).

**Dibiarkan tetap seperti semula:** tombol (`.konfigurasiBtn`,
`.konfigurasiBack`), badge/pil jumlah (`.konfigurasiNav__jumlah`,
`.konfigurasiItem__badge`), dan field input form, karena bukan "kotak" yang
dimaksud. Tetap memakai `rem`, `var(--primary)`, dan `color-mix`.

**Verifikasi (headless Chrome, 1440×900):**
- Konfigurasi: nav `0px`, panel `0px`, nav item `0px`, kartu item `0px`,
  dialog `0px`, baris kategori `0px`; tidak ada overflow horizontal.
- Ringkasan tugas: `border-radius: 0px`, teks `0 dari 1 tugas selesai`,
  tidak ada overflow.
- Tidak ada error konsol maupun HTTP.

**Catatan:** Tidak ada perubahan HTML, JavaScript, backend, atau database;
cukup muat ulang halaman (Ctrl+F5) agar CSS baru terpakai.

---

### 34. 26 Nov 2026 — Rencana multi-kelas ringan (seperti Discord/WhatsApp)
**Permintaan:** Menjelaskan arah pengembangan ClasSpace. Setelah diklarifikasi,
targetnya **bukan** Google Classroom penuh, melainkan sistem **banyak kelas**:
setiap pengguna dapat membuat kelas/server sendiri, mengundang teman lewat
kode, dan setiap kelas punya isi sendiri.

**Hasil analisis (tanpa perubahan kode/skema):**
- ClasSpace sekarang hanya satu kelas: `users.kelas` berupa teks, `users.peran`
  global, dan `mapel`/`jadwal`/`tugas`/`notifikasi` tidak punya pemilik kelas.
- Yang dibutuhkan: tabel kelas + keanggotaan, kolom `kelas_id` pada data,
  peran **per kelas**, kode undangan, kelas aktif di sesi, dan UI pemilih kelas.
- Tidak perlu submission, nilai, berkas, email, kuis, atau SSO.

**Rencana minimal:**
1. Tabel `kelas` (nama, kode undangan, pemilik) + `kelas_anggota`
   (kelas_id, user_id, peran).
2. Tambah `kelas_id` pada `mapel`, `mapel_kategori`, `jadwal`, dan `notifikasi`;
   tugas mengikuti mapel. Slug mapel/kategori unik per kelas.
3. Pindahkan peran dari `users.peran` ke `kelas_anggota.peran`, sehingga satu
   pengguna bisa menjadi ketua di kelasnya sendiri dan siswa di kelas teman.
4. API `/api/kelas` (daftar, buat, gabung lewat kode, aktifkan, keluar) dan
   semua endpoint lama dibatasi ke kelas aktif.
5. UI "Kelas Saya" + pemilih kelas aktif; data lama dimigrasikan ke kelas
   "XI RPL 2".
6. Perkiraan 5–8 hari kerja fokus, bisa dicicil.

**Catatan:** Menunggu konfirmasi 3 keputusan sebelum implementasi; belum ada
file aplikasi yang diubah.

---

### 35. 27 Nov 2026 — Multi-kelas aktif: buat/gabung kelas, peran per kelas, UI "Kelas Saya"
**Permintaan:** Melanjutkan rencana #34 menjadi fitur nyata: setiap pengguna
bisa membuat kelas, mengundang teman lewat kode/link, berpindah kelas aktif,
dan seluruh isi (mapel, kategori, jadwal, tugas, notifikasi, anggota) terpisah
per kelas.

**Perubahan:**
- **`db/migrations/005_kelas.sql`** — tabel `kelas` (nama, `kode` unik,
  `pemilik_id`) dan `kelas_anggota` (`kelas_id`, `user_id`, `peran`, primary
  key gabungan). Menambah `kelas_id` ke `mapel`, `mapel_kategori`, `jadwal`,
  `notifikasi`; slug mapel/kategori kini unik per kelas. Data lama dipindahkan
  ke kelas default **XI RPL 2** (kode `XIRPL2`), lalu kolom `users.peran`
  dihapus. Migrasi sudah dijalankan pada database lokal.
- **`src/db.js`** — helper kelas: `listKelasUser`, `getKelasUntukUser`,
  `getKelasById`, `getKelasByKode`, `konteksKelas`, `getAnggotaKelas`,
  `createKelas`, `gabungKelas`, `keluarKelas`, `hapusKelas`,
  `setPeranAnggota`; semua query konten dibatasi `kelas_id`;
  `bootstrap(userId, kelasId)` mengembalikan `kelas` + `kelasAktif`.
- **`src/routes/api.js`** — endpoint `/api/kelas` (daftar, buat, gabung,
  aktifkan, keluar, hapus), middleware `butuhKelas`, helper `kelasId(req)` dan
  `aturKelasSesi`. Endpoint lama (mapel, kategori, jadwal, tugas, notifikasi,
  anggota, bootstrap, beranda) memakai kelas aktif. Registrasi menerima
  `kodeKelas` opsional dan menolak kode tidak valid sebelum akun dibuat;
  login/registrasi langsung mengaktifkan kelas yang sesuai.
- **`server.js`** — middleware per request menyegarkan `peran`/`jabatan`/`izin`
  sesi dari keanggotaan kelas aktif; guard halaman konfigurasi/anggota juga
  mempertimbangkan kelas aktif.
- **`public/index.html`** — tombol nav **Kelas**, panel `#kelasId`, modal
  `#modalKelas` (buat/gabung), dan pemuatan `js/kelas.js`.
- **`public/js/kelas.js`** (baru) — daftar kelas + penanda aktif, detail kelas
  (jabatan, kode, jumlah anggota), aksi salin kode/link undangan, lihat
  anggota, keluar (anggota) atau hapus (pemilik), serta form buat/gabung.
- **`public/css/style.css`** — gaya halaman Kelas (`.contTempl-kelas`,
  `.kelasPanel`, `.kelasItem`, `.kelasDetail`, `.kelasStatus`, dll.) memakai
  `var(--primary)`/`color-mix` dan satuan `rem`; tombol sekunder baru
  `.btnKelasSekunder` agar tidak bentrok dengan handler Log Out.
- **`public/js/main.js`** — menyimpan `data.kelasAktif` ke
  `document.body.dataset.kelasAktif`, membuka panel Kelas bila belum ada kelas
  aktif, dan menampilkan pesan kosong yang sesuai untuk daftar mapel.
- **`public/js/login.js` + `public/login.html`** — link undangan
  `login.html?kode=XXXX#daftar` otomatis membuka mode daftar dan mengisi kolom
  kode kelas; pesan kesalahan `kode_kelas_tidak_valid` ditampilkan.
- **`db/seed.js`** — seed membuat kelas awal + keanggotaan pemilik, serta
  mengisi `kelas_id` pada kategori, mapel, jadwal, dan notifikasi; daftar tabel
  reset mencakup `kelas_anggota` dan `kelas`.
- **`docs/BACKEND.md`** — skema, hierarki per kelas, endpoint `/api/kelas`,
  proteksi halaman, halaman Kelas Saya, dan catatan operasional diperbarui.

**Verifikasi:**
- Migrasi `005` berhasil; database berisi 1 kelas, 3 anggota (ketua +
  2 penanggung jawab), dan seluruh data lama tetap tampil di kelas XI RPL 2.
- Uji API: buat kelas baru (pembuat `ketua`, kelas langsung aktif, isi kosong),
  kembali ke kelas lama, hapus kelas; registrasi dengan kode `XIRPL2` menjadi
  `siswa`; keluar kelas lalu gabung lagi; ketua mengubah anggota menjadi
  `penanggung_jawab` dan izin `tugas` langsung berlaku tanpa login ulang.
- Uji UI (Chrome headless): panel Kelas tampil, modal buat/gabung berfungsi,
  buat kelas lewat modal, hapus kelas, prefill kode undangan dari URL; tidak
  ada error konsol/HTTP.
- Data uji dihapus kembali; database bersih berisi 3 user dan 1 kelas.

**Catatan:** Pemilik kelas tidak bisa keluar (harus menghapus kelas). Kode
undangan belum bisa kedaluwarsa/diganti, dan belum ada transfer kepemilikan
atau pengeluaran anggota lain. `users.kelas` tetap dipakai sebagai label kelas
sekolah di profil, terpisah dari nama kelas/server.

---

### 36. 28 Nov 2026 — Spasi kartu kelas, modal Buat/Gabung terpisah, dan perapian halaman login
**Permintaan:** Tambahkan padding/margin pada tombol `kelasItem`, pisahkan menu
**Buat Kelas** dan **Gabung Kelas** yang sebelumnya berbagi satu modal, lalu
rapikan padding/margin antara teks dan elemen lain di halaman login.

**Perubahan:**
- **`public/css/style.css`** — `#kelasList` diberi `gap: 0.5rem` dan padding
  samping/bawah `1.5rem`; `.kelasItem__btn` memakai padding lebih lega
  (`1.15rem 1.35rem`) dan `border-radius: 0.5rem`; posisi badge **Aktif**
  disesuaikan. Halaman login: jarak antar-field, jarak label–input, jarak
  brand–tab, jarak hint, dan jarak baris "Belum punya akun?" dirapikan; area
  "Kembali ke Beranda" diberi garis pemisah tipis.
- **`public/index.html`** — satu modal `#modalKelas` diganti menjadi dua dialog
  terpisah: `#modalBuatKelas` (judul "Buat Kelas", form nama) dan
  `#modalGabungKelas` (judul "Gabung Kelas", form kode undangan).
- **`public/js/kelas.js`** — `bukaModalBuat()` dan `bukaModalGabung()` membuka
  dialog masing-masing; tombol Batal, backdrop, dan Escape menutup dialog yang
  sedang terbuka saja; form dan pesan error direset per dialog.

**Verifikasi:**
- Uji Chrome headless: tombol **Buat Kelas** hanya membuka modal Buat (modal
  Gabung tetap tertutup) dan sebaliknya; Batal/backdrop/Escape menutup dengan
  benar; kelas berhasil dibuat lewat modal baru lalu dihapus kembali.
- Gaya kartu terukur: padding `1.15rem 1.35rem`, jarak antar-kartu `0.5rem`,
  padding daftar `0 1.5rem 1.5rem`.
- Halaman login (Masuk dan Daftar) diperiksa lewat tangkapan layar; prefill kode
  undangan tetap bekerja. Tidak ada error konsol/HTTP.

**Catatan:** Perubahan hanya tampilan/struktur dialog; alur API kelas tidak
berubah.

---

### 37. 28 Nov 2026 — Margin label login & daftar kelas lebih rapat
**Permintaan:** Beri margin (termasuk `margin-top`) pada label `loginField` di
halaman login, dan kurangi margin kiri `#kelasList` di halaman Kelas.

**Perubahan:**
- **`public/css/style.css`**
  - `.loginField > span:first-child` (label tiap field) diberi
    `margin: 0.3rem 0 0`, sehingga ada jarak tambahan di atas label sebelum
    input berikutnya.
  - `#kelasList` memakai padding kiri `0.75rem` (sebelumnya `1.5rem`);
    padding kanan/bawah tetap `1.5rem`, sehingga kartu kelas lebih rapat ke
    tepi kiri panel dan sejajar dengan tombol **Buat Kelas**/**Gabung**.

**Verifikasi:**
- Tangkapan layar halaman login (Masuk & Daftar) dan panel Kelas diperiksa;
  jarak label lebih lega dan kartu kelas tidak lagi terlalu menjorok ke kanan.
- Uji Chrome headless tetap tanpa error konsol/HTTP; modal Buat/Gabung dan
  pembuatan/penghapusan kelas tetap berfungsi.

**Catatan:** Hanya penyesuaian CSS; markup dan alur data tidak berubah.

---

### 38. 28 Nov 2026 — Header halaman Kelas konsisten saat layar mengecil
**Permintaan:** Halaman Kelas berperilaku aneh saat responsif: pada layar lebar
susunan terlihat seperti kolom, tetapi saat layar mengecil berubah menjadi baris
sehingga elemen di `kelasPanel` tampak tidak teratur.

**Penyebab:** `.kelasHead` memakai `flex-wrap: wrap` + `justify-content:
space-between`. Saat panel kiri sempit (layar lebar), judul dan tombol terpaksa
turun ke baris kedua; saat panel menjadi selebar layar (layar kecil), keduanya
muat dalam satu baris. Selain itu judul memakai `margin: 1.5rem` sementara
tombol dan daftar memakai inset berbeda, sehingga tepi kirinya tidak sejajar.

**Perubahan:**
- **`public/css/style.css`**
  - `.kelasHead` kini selalu `flex-direction: column` dengan
    `align-items: flex-start` dan padding `1.5rem 1.5rem 0.75rem 0.75rem`;
    susunan judul → tombol tidak lagi berubah-ubah mengikuti lebar layar.
  - `.kelasHead .listTitle` margin dihapus (`margin: 0`), sehingga judul,
    tombol **Buat Kelas**/**Gabung**, dan kartu kelas memiliki tepi kiri yang
    sejajar.
  - Tata letak luar tetap responsif: dua panel berdampingan (`row`) pada layar
    lebar dan bertumpuk (`column`) pada `max-width: 56rem`.

**Verifikasi:**
- Uji lebar 1440, 1100, 900, 760, 700, 660, 600, 480, dan 380 px: tinggi
  `.kelasHead` konsisten (108 px) dan posisi judul/tombol/daftar sejajar.
- Tangkapan layar 1440 px dan 700 px diperiksa; tidak ada elemen yang melompat
  posisi. Tidak ada error konsol/HTTP.

**Catatan:** Hanya CSS; tidak ada perubahan markup atau data. Navigasi header
global masih bisa melebar di bawah 480 px (di luar cakupan halaman Kelas).

---

### 39. 29 Nov 2026 — Ketua Kelas dapat menambah tugas
**Permintaan:** Berikan hak menambah tugas juga kepada **Ketua Kelas**, tidak
hanya Penanggung Jawab.

**Perubahan:**
- **`src/peran.js`** — izin peran `ketua` menjadi
  `['mapel', 'jadwal', 'notifikasi', 'jabatan', 'tugas']`; komentar hierarki
  diperbarui.
- **`src/routes/api.js`** — komentar endpoint `POST /api/tugas` diperbarui;
  logika tetap memakai middleware `butuhIzin('tugas')`, jadi Ketua Kelas
  otomatis lolos.
- **`public/js/main.js`** — komentar tombol **Tambah** diperbarui; tombol
  memang sudah membaca `sesi.izin`, sehingga Ketua Kelas langsung melihatnya.
- **`docs/BACKEND.md`** — tabel izin, aturan akses, dan bagian "Tambah tugas"
  diperbarui.

**Verifikasi:**
- Login sebagai `Random41` (Ketua Kelas): `sesi.izin` berisi `tugas`.
- `POST /api/tugas` sebagai Ketua Kelas berhasil (data uji dihapus kembali).
- Tombol **Tambah** tampil di halaman Tugas untuk Ketua Kelas.

**Catatan:** Wakil Ketua Kelas belum diberi izin `tugas` (sesuai permintaan
yang menyebut Ketua Kelas). Penanggung Jawab tetap bisa menambah tugas.

---

### 40. 30 Nov 2026 — Komentar notifikasi & foto profil anggota
**Permintaan:** Tambahkan bagian komentar di dalam `.notifDetail` yang
menampilkan username dan foto profil user, serta tampilkan foto profil user
pada halaman **Anggota Kelas**.

**Perubahan:**
- **`db/migrations/006_notif_komentar.sql`** (baru) — tabel
  `notifikasi_komentar` (`notifikasi_id`, `user_id`, `isi`, `dibuat_pada`);
  komentar ikut terhapus saat notifikasi atau akun dihapus.
- **`src/db.js`** — `listKomentar()` dan `createKomentar()`; hasil menyertakan
  `username`, nama, dan `foto_path` penulis. Notifikasi selalu dicek milik
  kelas aktif.
- **`src/routes/api.js`** — `GET` dan `POST /api/notifikasi/:id/komentar`
  (wajib login + kelas aktif). Komentar kosong atau lebih dari 1000 karakter
  ditolak `400`; notifikasi kelas lain `404`.
- **`public/js/main.js`** — `.notifDetail` kini punya bagian **Komentar**:
  daftar komentar dengan avatar + `@username`, jumlah komentar, form kirim,
  status berhasil/gagal, dan penanganan mode statis. Avatar memakai
  `users.foto_path`, dengan cadangan `assets/img/ex2.png`.
- **`public/js/anggota.js`** — setiap kartu anggota menampilkan foto profil
  (lingkaran) di samping nama; fallback ke `assets/img/ex2.png`.
- **`public/css/style.css`** — gaya bagian komentar (daftar, avatar, form,
  status) dan `.anggotaAvatar`/`.anggotaIdentitas`, semuanya memakai `rem`
  serta warna `var(--primary)`/`color-mix`.
- **`docs/BACKEND.md`** — tabel `notifikasi_komentar`, relasi, endpoint, dan
  catatan UI diperbarui.

**Verifikasi:**
- `npm run db:migrate` menjalankan `006_notif_komentar.sql`.
- API: komentar awal kosong → kirim berhasil (`@Random41`, foto profil
  terisi) → daftar bertambah; komentar kosong ditolak `400`; notifikasi tidak
  ada `404`.
- Chrome headless: bagian komentar tampil di `.notifDetail`, avatar dan
  `@username` benar, form mengirim komentar dan jumlah berubah 1 → 2.
- Halaman Anggota Kelas menampilkan `.anggotaAvatar` (33×33 px pada root
  12 px) dengan `src` foto profil yang benar.
- Tidak ada error konsol; data uji komentar dihapus kembali.

**Catatan:** Semua anggota kelas boleh berkomentar (tanpa izin khusus).
Komentar hanya tersedia saat terhubung ke server; mode statis menampilkan
keterangan.

---

### 41. 30 Nov 2026 — Hapus placeholder tugas & keterangan jam mapel
**Permintaan:** Hapus placeholder tugas di halaman Tugas dan hapus deskripsi
jam pada Konfigurasi Mata Pelajaran.

**Perubahan:**
- **`public/js/main.js`** — fungsi `buatTugasPlaceholder()` dihapus. Bila mapel
  belum punya tugas, daftar menampilkan **"Belum ada tugas untuk mata pelajaran
  ini."**; tugas asli tetap tampil sebagai dropdown seperti biasa.
- **`public/js/konfigurasi.js`** — meta kartu mata pelajaran tidak lagi
  menampilkan `Jam: ...`; urutannya kini Kategori, Guru, Hari, lalu jumlah
  tugas.
- **`docs/BACKEND.md`** — catatan daftar tugas dan kartu mapel diperbarui.
- **`CHANGELOG.md`** — entri #41.

**Verifikasi:**
- Mapel "Tes" (0 tugas): tidak ada item placeholder, muncul pesan kosong, dan
  ringkasan tugas tersembunyi.
- Mapel "Matematika" (1 tugas): tugas asli tetap tampil sebagai dropdown.
- Konfigurasi Mata Pelajaran: meta `Kategori ... · Guru ... · Hari ... ·
  N tugas`; tidak ada `Jam:`.
- Chrome headless: tidak ada error konsol.

**Catatan:** Kolom `jam` di database/API tetap ada dan masih dipakai halaman
detail Tugas; yang dihapus hanya tampilan placeholder dan keterangan jam di
daftar Konfigurasi.

---

### 42. 30 Nov 2026 — Default Kelas & Sekolah profil kosong
**Permintaan:** Ubah default field **Kelas** dan **Sekolah** pada halaman profil
menjadi kosong sampai diisi pengguna.

**Perubahan:**
- **`src/db.js`** — `createUser()` tidak lagi mengisi `kelas` dengan
  `"XI RPL 2"` atau `sekolah` dengan `"SMK Telekomunikasi Telesandi"`;
  keduanya default `''` bila tidak dikirim.
- **`src/routes/api.js`** — pendaftaran (`POST /api/auth/register`) tidak lagi
  mengirim `kelas: "XI RPL 2"`, jadi akun baru benar-benar dimulai kosong.
- **`db/seed.js`** — akun hasil seed juga menyimpan `kelas` dan `sekolah`
  kosong; nama kelas awal tetap memakai `profil.kelas` dari `src/seed.js`.
- **`public/index.html`** — nilai cadangan statis `#profileFieldKelas` dan
  `#profileFieldSekolah` dikosongkan.
- **`docs/BACKEND.md`** — catatan bahwa Kelas & Sekolah adalah teks bebas,
  terpisah dari kelas aktif, dan baru terisi setelah diubah pengguna.
- **`CHANGELOG.md`** — entri #42.

**Data lama:** baris `users` yang masih berisi pasangan default seed
(`XI RPL 2` + `SMK Telekomunikasi Telesandi`) dikosongkan sekali agar halaman
profil langsung tampil kosong. Nilai yang sudah diubah pengguna tidak disentuh.

**Verifikasi:**
- `GET /api/profil` untuk akun utama mengembalikan `kelas: ""` dan
  `sekolah: ""`.
- Pendaftaran akun baru tanpa kode kelas menghasilkan kedua field kosong.
- Halaman profil menampilkan baris Kelas & Sekolah kosong, dan modal Ubah
  Profil membuka input kosong.

---

### 43. 30 Nov 2026 — Hapus Bio dari profil & modal profil
**Permintaan:** Hapus **Bio** dari halaman profil dan modal Ubah Profil karena
fiturnya tidak banyak dipakai.

**Perubahan:**
- **`public/index.html`** — kartu Bio di halaman Akun dihapus (judul dan teks
  bio); tautan media sosial tetap tampil dalam kartu `.socialCard`. Textarea
  `#formBio` juga dihapus dari modal Ubah Profil.
- **`public/js/main.js`** — `renderProfil()` tidak lagi mengisi `#bioText`, dan
  entri `bio` di `FIELD_PROFIL` dihapus sehingga form tidak mencari elemen yang
  sudah tidak ada.
- **`public/css/style.css`** — `.bioCard` diganti `.socialCard`, aturan
  `.bioText` dihapus; gaya media sosial tidak berubah.
- **`docs/BACKEND.md`** — daftar isi profil tidak lagi menyebut Bio; dijelaskan
  bahwa kolom `users.bio` tetap disimpan untuk data lama.
- **`CHANGELOG.md`** — entri #43.

**Catatan:** Kolom `users.bio` dan nilai lama (mis. bio akun uji) **tidak
dihapus** dari database; hanya tampilan dan form-nya yang dihilangkan.

**Verifikasi:**
- Halaman Akun tidak lagi menampilkan kartu/judul Bio; media sosial tetap ada.
- Modal Ubah Profil tidak lagi memiliki textarea Bio.
- Simpan profil tetap berhasil dan tidak ada error konsol.

---

### 44. 30 Nov 2026 — Hapus media sosial dari profil & backend
**Permintaan:** Hapus juga **media sosial** (Instagram/GitHub/Email) dari profil,
sekaligus dari frontend dan backend.

**Perubahan frontend:**
- **`public/index.html`** — kartu `.socialCard` beserta tautan contoh dihapus
  dari halaman Akun.
- **`public/js/main.js`** — `renderProfil()` tidak lagi membuat tautan dari
  `profil.sosialMedia`.
- **`public/css/style.css`** — aturan `.socialCard`, `.socialLinks`,
  `.socialLink`, dan `.socialLink:hover` dihapus.

**Perubahan backend:**
- **`src/db.js`** — `petakanProfil()` tidak lagi menerima/mengembalikan
  `sosialMedia`; `getProfil()` tidak lagi membaca `user_sosial_media`;
  `updateProfil()` tidak lagi menulis tautan sosial.
- **`src/routes/api.js`** — `sosialMedia` dihapus dari `PROFIL_FIELDS` dan dari
  penanganan `PATCH /api/profil`.
- **`db/migrations/007_hapus_sosial_media.sql`** — `DROP TABLE
  user_sosial_media` (data tautan contoh ikut terhapus).
- **`db/seed.js`** & **`src/seed.js`** — data dan proses insert media sosial
  dihapus; `user_sosial_media` juga dihapus dari daftar tabel seed.
- **`docs/BACKEND.md`** — baris tabel, daftar isi profil, dan rencana "Edit
  media sosial" dihapus.

**Catatan:** Kolom `users.bio` tetap ada (lihat #43); yang dihapus penuh di
backend hanya media sosial.

**Verifikasi:**
- Migrasi `007` berhasil; tabel `user_sosial_media` sudah tidak ada.
- `GET /api/profil` tidak lagi mengembalikan `sosialMedia`.
- `PATCH /api/profil` dengan `sosialMedia` ditolak `400 no_field`.
- Halaman Akun tidak menampilkan kartu media sosial; simpan profil tetap
  berhasil tanpa error konsol.

---

### 45. 1 Des 2026 — Hapus komentar notifikasi
**Permintaan:** Tambahkan fitur hapus komentar untuk **penulis komentar
sendiri**, **Ketua Kelas**, dan **Wakil Ketua Kelas**.

**Perubahan backend:**
- **`src/db.js`** — `getKomentar()` memeriksa komentar milik notifikasi di kelas
  aktif; `deleteKomentar()` menghapus dengan syarat yang sama.
- **`src/routes/api.js`** — endpoint baru
  `DELETE /api/notifikasi/:id/komentar/:komentarId`. Hanya penulis komentar
  atau peran `ketua`/`wakil` yang boleh menghapus; anggota lain `403
  akses_ditolak`; komentar/notifikasi kelas lain `404 komentar_not_found`.
- **`docs/BACKEND.md`** — endpoint, aturan hak hapus, dan catatan UI.

**Perubahan frontend:**
- **`public/js/main.js`** — menyimpan sesi aktif; tombol **Hapus** hanya
  dirender untuk komentar sendiri atau bila peran Ketua/Wakil. Penghapusan
  meminta konfirmasi, memanggil endpoint DELETE, lalu memperbarui jumlah
  komentar dan menampilkan status "Komentar dihapus."
- **`public/css/style.css`** — gaya tombol `.notifKomentar__hapus` (rem,
  `color-mix`, tanpa `px`).

**Verifikasi:**
- Ketua menghapus komentar anggota lain: berhasil.
- Wakil (peran diuji sementara) menghapus komentar anggota lain: berhasil.
- Anggota biasa menghapus komentarnya sendiri: berhasil.
- Anggota biasa menghapus komentar orang lain: `403 akses_ditolak`.
- ID komentar tidak valid: `400 invalid_id`.
- UI: Ketua melihat tombol Hapus di semua komentar; anggota biasa hanya di
  komentarnya sendiri; jumlah komentar turun setelah dihapus; tidak ada error
  konsol. Data uji sudah dibersihkan.

**Catatan:** Perubahan kode manual pengguna tidak diubah/dikembalikan.

---

### 46. 1 Des 2026 — Judul login dinamis, logo & subtitle dihapus
**Permintaan:** Hapus `loginLogo` dan `loginSubtitle` di dalam `.loginBrand`,
lalu ganti judul "ClasSpace" menjadi **Login** atau **Daftar** mengikuti status
tab autentikasi.

**Perubahan:**
- **`public/login.html`** — elemen `.loginLogo` dan `.loginSubtitle` dihapus.
  `<h1>` diberi id `authTitle` dengan teks awal **Login**.
- **`public/js/login.js`** — referensi `authSubtitle` dihapus; `setMode()`
  sekarang mengubah `#authTitle` menjadi **Daftar** saat tab daftar aktif dan
  **Login** saat tab masuk aktif. Deteksi hash `#daftar`/`#register`/`#signup`
  ikut memperbarui judul.
- **`public/css/style.css`** — aturan `.loginLogo` dan `.loginSubtitle`
  dihapus; `.loginBrand` kini hanya berisi judul.
- **`docs/BACKEND.md`** — catatan judul login dinamis dan penghapusan
  logo/subtitle.
- **`CHANGELOG.md`** — entri #46.

**Verifikasi:**
- Halaman login awal: judul **Login**, tanpa logo dan subtitle.
- Klik tab **Daftar Akun**: judul berubah menjadi **Daftar**.
- Kembali ke tab **Masuk**: judul kembali **Login**.
- Buka `login.html#daftar` langsung: judul **Daftar** dan form daftar tampil.
- Tidak ada error konsol.

---

### 47. 1 Des 2026 — Jarak `.loginForm` tidak lagi hilang saat ganti tab
**Permintaan:** Elemen di dalam `.loginForm` kehilangan jarak/gap setelah pindah
ke tab **Daftar** lalu kembali ke **Masuk**.

**Penyebab:** `setMode()` menulis `loginForm.style.display = 'block'` dan
`registerForm.style.display = 'block'/'none'` secara inline. Gaya inline
`display: block` mengalahkan aturan CSS `.loginForm { display: flex; }`,
sehingga `gap` tidak lagi berlaku setelah tab diganti.

**Perubahan:**
- **`public/js/login.js`** — `setMode()` hanya mengatur properti `hidden`,
  tanpa menulis `style.display` inline; `display` sepenuhnya ditentukan CSS.
- **`public/login.html`** — form daftar memakai atribut `hidden` (bukan
  `style="display:none"`) agar konsisten dengan `setMode()`.
- **`public/css/style.css`** — tambah `.loginForm[hidden] { display: none; }`
  supaya form tersembunyi tetap tidak tampil meski `.loginForm` memakai flex.
- **`docs/BACKEND.md`** — catatan perilaku jarak form login.

**Verifikasi:** Gap antar elemen tetap `1.35rem` (16.2px pada root 75%) pada
login awal, setelah ke tab Daftar, dan setelah kembali ke Login; tidak ada
error konsol.

---

### 48. 1 Des 2026 — Item dropdown dinonaktifkan, tautan Akun, preferensi warna
**Permintaan:** Nonaktifkan item `settingsDropdown` selain **Pengaturan Akun**,
**Anggota Kelas**, dan **Preferensi Tampilan** (frontend/HTML saja, jangan
dihapus). **Pengaturan Akun** harus membuka halaman Akun, dan **Preferensi
Tampilan** menampilkan modal berisi pilihan **Biru** (default) dan **Green**
yang mengubah warna antarmuka menjadi lebih hijau.

**Perubahan:**
- **`public/index.html`** — tombol **Bahasa**, **Bantuan**, dan **Tentang
  ClasSpace** diberi atribut `disabled` (tetap ada di HTML). **Pengaturan
  Akun** dan **Preferensi Tampilan** diberi id. Modal
  `#modalPreferensi` ditambahkan dengan dua opsi warna.
- **`public/js/main.js`** — **Pengaturan Akun** memanggil `openTab('accId')`;
  **Preferensi Tampilan** membuka modal, menerapkan tema langsung, menandai
  opsi aktif dengan `aria-pressed`, dan menyimpan pilihan di
  `localStorage` (`claspace.tema`). Escape/backdrop/tombol tutup menutup modal.
- **`public/js/api.js`** — membaca `claspace.tema` saat halaman dimuat agar
  tema Green tetap berlaku di halaman anggota, konfigurasi, dan login.
- **`public/css/style.css`** — `:root[data-tema="green"] { --primary:
  seagreen; }`, gaya item dropdown nonaktif, serta gaya modal preferensi
  (rem + `color-mix`, tanpa `px`).
- **`docs/BACKEND.md`** — catatan dropdown, tautan Akun, dan preferensi tema.
- **`CHANGELOG.md`** — entri #48.

**Verifikasi:**
- Dropdown: 3 item aktif, 3 item `disabled` (tetap tampil).
- **Pengaturan Akun** membuka panel `accId` dan menutup dropdown.
- Modal preferensi terbuka; **Biru** aktif secara default.
- Pilih **Green**: `--primary` menjadi `seagreen`, tersimpan di
  `localStorage`, dan tetap berlaku setelah reload serta di `anggota.html`.
- Pilih **Biru**: atribut `data-tema` dihapus dan `--primary` kembali
  `royalblue`.
- Tidak ada error konsol.

---

### 49. 1 Des 2026 — Bingkai foto profil biru tua pada tema Green
**Permintaan:** Border foto profil (`.profilePic` / `#ProfilePicId`) secara
default berwarna hijau; saat **Web Theme** diatur ke **Green**, ubah border
menjadi biru tua agar lebih serasi dengan tema hijau.

**Perubahan:**
- **`public/css/style.css`** — tambah aturan
  `:root[data-tema="green"] .profilePic { border-color: rgb(23, 49, 120); }`.
  Tema Biru tidak berubah (tetap `rgb(13, 151, 0)`).
- **`docs/BACKEND.md`** — catatan warna bingkai foto per tema.
- **`CHANGELOG.md`** — entri #49.

**Verifikasi:**
- Tema Biru: border `rgb(13, 151, 0)` (hijau, seperti sebelumnya).
- Tema Green: border `rgb(23, 49, 120)` (biru tua), `--primary` tetap
  `seagreen`.
- Tidak ada error konsol.

---

### 50. 15 Des 2026 — Placeholder pada semua `<input>` dihapus
**Permintaan:** Hapus placeholder di dalam setiap tag `<input>`.

**Perubahan:**
- **`public/login.html`** — placeholder dihapus dari input username, password,
  nama lengkap, username daftar, password daftar, konfirmasi password, dan
  kode kelas.
- **`public/index.html`** — placeholder dihapus dari input ulang tahun,
  judul tugas, nama kelas, dan kode kelas.
- **`public/konfigurasi.html`** — placeholder dihapus dari input nama
  kategori.
- **`public/js/konfigurasi.js`** — `buatField()` tidak lagi memasang
  placeholder pada elemen `<input>`; opsi placeholder untuk field input
  (mapel, jadwal, notifikasi) dihapus. Placeholder `<textarea>` (isi
  notifikasi) tetap dipertahankan.
- **`CHANGELOG.md`** — entri #50.

**Catatan:** Sesuai permintaan, hanya `<input>` yang dibersihkan. Placeholder
pada `<textarea>` (deskripsi tugas dan isi notifikasi) serta komentar
notifikasi tetap ada.

**Verifikasi:** Semua `<input>` di halaman login, Akun, modal profil, modal
tugas, modal kelas, dan form konfigurasi (mapel/jadwal/notifikasi) memiliki
`placeholder = null`; textarea tetap memiliki placeholder. Tidak ada error
konsol.

---

### 51. 15 Des 2026 — Semua warna teks dibuat putih
**Permintaan:** Ubah semua warna teks menjadi putih (`white`/`#fff`) lewat
CSS/HTML saja. Untuk status error/sukses, gunakan warna latar sebagai penanda.

**Perubahan:**
- **`public/css/style.css`** — seluruh deklarasi `color:` (113 deklarasi,
  termasuk `inherit`, `color-mix`, warna pastel, dan status) diubah menjadi
  `color: white`. Aturan global `* { color: white !important; }` dan
  `*::placeholder` tetap dipertahankan.
- **Status sukses/gagal** kini memakai latar:
  - `.notifKomentar__status`, `.profileStatus`, `.tugasStatus`: latar hijau
    transparan + border hijau; varian `--error` memakai latar merah
    transparan + border merah.
  - Status yang sudah punya latar (`.loginError`, `.formError`,
    `.konfigurasiStatus`, `.kelasStatus--sukses/--gagal`) tidak diubah.
- **`docs/BACKEND.md`** — catatan warna teks putih dan status berbasis latar.
- **`CHANGELOG.md`** — entri #51.

**Catatan:** Tidak ada perubahan JavaScript. Tidak ditemukan warna teks inline
di HTML, jadi perubahan hanya di CSS.

**Verifikasi:** Semua elemen teks di halaman login dan `index.html` memiliki
`color: rgb(255, 255, 255)`; status profil/komentar sukses berlatar hijau dan
varian error berlatar merah; tidak ada error konsol.

---

### 52. 15 Des 2026 — Hari Tambah Jadwal mengikuti hari Mata Pelajaran
**Permintaan:** Di halaman Konfigurasi, kolom **Hari** pada **Tambah Jadwal**
harus mengikuti hari mata pelajaran yang dipilih (mis. mapel hari Selasa ->
Hari otomatis Selasa), bukan selalu default Senin.

**Perubahan:**
- **`public/js/konfigurasi.js`** — tambah helper `hariMapel(nama)` yang
  mencari data mapel di `dataAwal.mapel`. `isiFieldJadwal()` kini:
  - memakai hari mapel terpilih sebagai nilai awal **Hari** saat menambah
    jadwal (fallback ke `daftarHari[0]` bila mapel tidak punya hari);
  - menambahkan listener `change` pada dropdown mata pelajaran sehingga
    **Hari** ikut berubah saat mapel diganti;
  - saat mengedit, hari lama tetap dipakai sampai mata pelajaran diganti.
- **`docs/BACKEND.md`** — catatan perilaku Hari pada form jadwal.
- **`CHANGELOG.md`** — entri #52.

**Verifikasi:** Di kelas uji, mapel **Tes** (Selasa) dan **Matematika** (Senin):
- Tambah Jadwal default mapel Tes -> Hari **Selasa**.
- Ganti ke Matematika -> Hari berubah ke **Senin**.
- Ganti kembali ke Tes -> Hari berubah ke **Selasa**.
- Tidak ada error konsol.

---

### 53. 15 Des 2026 — Jam Pelajaran mengikuti jadwal (termasuk jadwal terpecah)
**Permintaan:** Di halaman Tugas, **Jam Pelajaran** harus sesuai jadwal pada
halaman Jadwal. Perhatikan jadwal yang terpecah (mis. 2 jam hari Selasa dan
2 jam hari Rabu).

**Perubahan:**
- **`public/js/main.js`** — tambah `ringkasJadwalMapel(nama)`:
  - mengumpulkan semua blok `jadwalData.items` yang namanya sama dengan mapel
    yang dibuka;
  - mengelompokkan per hari dan mengurutkannya sesuai urutan hari jadwal;
  - menggabungkan blok yang bersambung pada hari yang sama
    (mis. jam 3-4 dan 5-6 menjadi `3 - 6`);
  - menampilkan nama hari di depan jam bila mapel ada di lebih dari satu hari.
  `tampilkanMatPel()` memakai hasil ini untuk **Jam Pelajaran** dan **Hari**,
  dengan fallback ke kolom `mapel.jam`/`mapel.hari` bila mapel belum punya
  jadwal. Tidak ada perubahan API/database.
- **`docs/BACKEND.md`** — catatan sumber Jam Pelajaran/Hari dari data jadwal.
- **`CHANGELOG.md`** — entri #53.

**Verifikasi:** Data uji mapel **Tes** dengan blok Senin 1-2, Selasa 3-4,
Selasa 5-6, dan Rabu 7-8 menampilkan
`Jam: Senin 1 - 2, Selasa 3 - 6, Rabu 7 - 8` dan
`Hari: Senin, Selasa, Rabu`. Jadwal uji dihapus kembali setelah pengujian;
tidak ada error konsol.

---

### 54. 17 Des 2026 — Halaman Kelas dipercantik (banner + detail kelas)
**Permintaan:** Tambahkan modifikasi/dekorasi pada halaman **Kelas** di
`index.html` karena tampilannya terlalu polos.

**Perubahan:**
- **`public/index.html`** — konten `#kelasId` dibungkus `.kelasWrap` dan
  ditambah banner statis `.kelasHero` (label kecil `ClasSpace`, judul
  **Ruang Kelas**, penjelasan singkat, dan kotak angka **Kelas diikuti**).
  Semua ID dan struktur fungsional (`#kelasList`, `#kelasDetail`,
  `#kelasStatus`, tombol Buat/Gabung, modal) tetap sama.
- **`public/css/style.css`** — dekorasi baru memakai `var(--primary)` +
  `color-mix` (tanpa biru hardcoded, ikut tema Green):
  - `.kelasHero`: latar gradien + radial, lingkaran dekoratif
    (`::before`/`::after`), border dan bayangan; kotak statistik di kanan.
  - Judul **Kelas Saya** diberi garis aksen pendek di bawahnya.
  - Item kelas: border, aksen kiri saat hover/aktif, efek geser halus saat
    hover, latar aktif dan badge **Aktif** dibuat lebih gelap agar teks putih
    tetap terbaca.
  - Panel detail: lingkaran dekoratif latar, monogram inisial kelas,
    jabatan berbentuk pill, kotak info ber-card dengan **Kode undangan**
    sebagai chip putus-putus, dan kotak hint dengan garis aksen kiri.
  - Empty state `.kelasKosong`: ikon lingkaran gradien dan teks rata tengah.
  - Media query `max-width: 56rem`: hero menumpuk vertikal, judul mengecil,
    kotak statistik menjadi satu baris.
- **`public/js/kelas.js`** — `perbaruiHero()` mengisi `#kelasHeroJumlah`
  dengan jumlah kelas yang diikuti; `renderDetail()` menambahkan monogram
  inisial kelas (`inisialKelas()`). Tidak ada perubahan API/data.
- **`docs/BACKEND.md`** — catatan tampilan baru halaman Kelas.
- **`CHANGELOG.md`** — entri #54 dan tanggal header.

**Verifikasi:** Headless Chrome 1440x1000 dan 500x1000 — banner tampil, angka
**Kelas diikuti** = 2 sesuai jumlah kelas, monogram `X` untuk **XI RPL 2**,
tidak ada error konsol. Elemen baru tidak menyebabkan overflow horizontal;
satu-satunya elemen melebihi lebar 500px adalah tombol navigasi header yang
sudah ada sebelumnya.

---

### 55. 19 Des 2026 — Hapus hint & monogram, ubah tampilan kode undangan
**Permintaan:** Di halaman Kelas, hapus `kelasDetail__hint` dan
`kelasDetail__monogram`, lalu ubah border kode undangan menjadi **royalblue
solid** dengan **latar putih** dan **teks hitam**.

**Perubahan:**
- **`public/js/kelas.js`** — `renderDetail()` tidak lagi membuat elemen hint
  ("Bagikan kode atau link undangan...") maupun monogram inisial kelas;
  helper `inisialKelas()` dihapus. Struktur header kembali menjadi judul kelas
  + pill jabatan.
- **`public/css/style.css`**:
  - Blok `.kelasDetail__hint`, `.kelasDetail__hint::before`,
    `.kelasDetail__identitas`, `.kelasDetail__monogram`, dan
    `.kelasDetail__teks` dihapus.
  - `.kelasInfo dd:first-of-type` (chip kode undangan): `background-color:
    white`, `border: 0.0625rem solid royalblue`, `color: black !important`
    (agar menimpa aturan global teks putih), radius tetap.
- **`docs/BACKEND.md`** — deskripsi halaman Kelas disesuaikan.
- **`CHANGELOG.md`** — entri #55 dan tanggal header.

**Verifikasi:** Headless Chrome — `.kelasDetail__hint` dan
`.kelasDetail__monogram` tidak ada di DOM; chip kode `2XLYKL` memiliki teks
`rgb(0, 0, 0)`, latar `rgb(255, 255, 255)`, border `solid` `rgb(65, 105, 225)`
(royalblue). Tidak ada error konsol dan layout tidak overflow.

---

## Perubahan oleh Anda sendiri

Bagian ini mencatat perubahan yang dikerjakan langsung oleh Anda (bukan oleh saya),
supaya riwayat tetap akurat.

- **18 Nov 2026:** Menambahkan navigasi header di `public/js/main.js`
  (`// Deez`, `btnHNav`, `panels`, fungsi `openTab()`, class `.tabbed`).
  Kode ini dipertahankan dan dipakai oleh fitur notifikasi.
- **18 Nov 2026:** Menambahkan `openTab('notifId')` di akhir `main.js`, sehingga
  halaman Notifikasi menjadi halaman yang terbuka pertama kali.
- **18 Nov 2026:** Mengubah panggilan terakhir di `main.js` menjadi
  `openTab('berandaId')`, sehingga halaman Beranda yang terbuka pertama kali.

---

## Kesepakatan / konvensi proyek

- **Warna:** selalu memakai `var(--primary)` + `color-mix(...)` seperti bagian lain di CSS.
- **Panel:** gunakan pola `.contTempl` + `.listTempl` agar selaras dengan halaman Tugas.
- **Navigasi:** pakai `openTab(id)` dan class `.tabbed` untuk tombol header.
- **Jangan pakai class `.active`** untuk elemen selain panel `<section>`; aturan CSS-nya
  sudah dibatasi ke `section.active`.
- **Data contoh:** fallback tampilan tetap ada di `main.js`; sumber utama data
  sekarang MySQL (`src/db.js`).
- **Ukuran:** semua panjang memakai `rem` (bukan `px`); skala global diatur lewat
  `html { font-size }` (saat ini 75%). Untuk memperbesar/mengecilkan halaman,
  cukup ubah satu nilai itu.
- **Aset:** path relatif dari `public/`, jangan memakai `/main/things/...` lagi.
- **Tahap saat ini:** backend MySQL **multi-kelas** — peran disimpan per kelas
  (`kelas_anggota.peran`), konten dibatasi kelas aktif, halaman konfigurasi
  untuk mapel/jadwal/notifikasi, kategori mata pelajaran yang mengatur dropdown
  halaman Tugas, halaman Anggota Kelas, dan halaman Kelas Saya. Setelah
  mengubah skema, buat file migrasi baru di `db/migrations/`; jangan mengedit
  migrasi lama yang sudah dijalankan.

---

## Template entri baru

Salin format ini saat menambahkan catatan berikutnya:

```md
### N. DD Mmm YYYY — <judul singkat>
**Permintaan:** <apa yang Anda minta>

**Perubahan:**
- <file / bagian yang diubah> — <penjelasan>

**Verifikasi:** <cara pengecekan>

**Catatan:** <hal yang perlu diketahui / belum dikerjakan>
```
