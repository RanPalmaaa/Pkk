# ClasSpace — Backend & Database

Dokumen ini menjelaskan backend ClasSpace setelah migrasi ke **MySQL/MariaDB**:
cara menjalankan, struktur file, skema database, daftar endpoint, dan alur login.
Tahap ini **sudah memakai database sungguhan** dan password **di-hash**; mode
statis (`file://` / Live Preview) tetap tersedia sebagai cadangan tampilan.

## 1. Prasyarat

- **Node.js 22+** (diuji di v24.20.0)
- **MySQL / MariaDB** — di proyek ini memakai MySQL 8.4.3 dari Laragon.
  Pastikan servisnya berjalan (port `3306` terbuka).
- Database `pkk_classspace` (dibuat otomatis oleh migrasi bila belum ada).

## 2. Menjalankan

```bash
# 1. Salin konfigurasi (sekali saja)
copy .env.example .env

# 2. Buat tabel + isi data awal (sekali saja, atau saat reset)
npm run db:setup

# 3. Jalankan server
npm start        # http://localhost:3000
npm run dev      # sama, auto-restart saat file berubah
```

Kalau database sudah pernah di-seed, cukup `npm start`.

Buka aplikasi lewat `http://localhost:3000` agar data diambil dari API. Kalau
dibuka lewat `file://` atau Live Preview, frontend otomatis memakai data
cadangan (mode statis) — tampilan tetap sama, hanya tanpa data server.

## 3. Konfigurasi `.env`

```env
PORT=3000
SESSION_SECRET=ganti-dengan-string-acak

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=pkk_classspace

SEED_USER=Random41
SEED_PASSWORD=claspace
SEED_PERAN=ketua
```

| Variabel | Keterangan |
|---|---|
| `PORT` | port server Express |
| `SESSION_SECRET` | kunci tanda tangan cookie sesi; wajib diganti di produksi |
| `DB_*` | koneksi MySQL (dipakai `src/db.js`, `db/migrate.js`, `db/seed.js`) |
| `SEED_USER` / `SEED_PASSWORD` | akun awal yang dibuat `npm run db:seed` |
| `SEED_PERAN` | peran akun awal: `ketua`, `wakil`, `penanggung_jawab`, `bendahara`, atau `siswa` (default `ketua`) |

`.env` tidak ikut di-commit (sudah ada di `.gitignore`).

## 4. Struktur file backend

```
pkk/
├── server.js                  # Express: static, sesi MySQL, /api, guard halaman
├── src/
│   ├── config.js              # konfigurasi non-rahasia (nama app, versi, jadwal)
│   ├── db.js                  # pool mysql2 + semua query
│   ├── peran.js               # hierarki kelas: peran, label, izin
│   ├── seed.js                # data awal (dipakai db/seed.js)
│   ├── session-store.js       # penyimpanan sesi login di tabel `sessions`
│   └── routes/api.js          # semua endpoint /api
├── db/
│   ├── migrate.js             # menjalankan file migrasi berurutan
│   ├── seed.js                # mengisi database (password di-hash bcrypt)
│   └── migrations/
│       ├── 001_init.sql       # tabel utama
│       ├── 002_session_collation.sql
│       ├── 003_hierarki_kelas.sql  # kolom users.peran (dihapus di 005)
│       ├── 004_kategori_mapel.sql  # tabel mapel_kategori + kategori_id
│       └── 005_kelas.sql       # tabel kelas + kelas_anggota, kolom kelas_id
└── public/
    ├── index.html             # markup (id untuk data dinamis + modal profil + panel Kelas)
    ├── konfigurasi.html       # halaman konfigurasi (ketua/wakil)
    ├── anggota.html           # daftar anggota + ganti jabatan (ketua/wakil)
    ├── login.html             # halaman login / daftar
    ├── uploads/avatars/       # foto profil hasil unggahan (tidak di-commit)
    └── js/
        ├── api.js             # client fetch + timeout + error
        ├── session.js         # cek sesi sebelum index.html tampil
        ├── konfigurasi.js     # CRUD mapel/kategori/jadwal/notifikasi
        ├── anggota.js         # render daftar anggota kelas
        ├── kelas.js           # daftar/aktifkan/buat/gabung/keluar/hapus kelas
        └── main.js            # render dinamis + fallback statis + modal profil
```

## 5. Skema database

| Tabel | Isi |
|---|---|
| `users` | akun + profil (username, `password_hash`, nama, **kelas sekolah** sebagai teks, bio, foto) - tanpa peran; `bio` tidak tampil di UI |
| `kelas` | kelas/server: `nama`, `kode` undangan unik 6 karakter, `pemilik_id` |
| `kelas_anggota` | keanggotaan + **peran per kelas** (`ketua`, `wakil`, `penanggung_jawab`, `bendahara`, `siswa`) |
| `pengaturan` | preferensi per user (tema, bahasa) — disiapkan untuk menu Settings |
| `mapel` | mata pelajaran per kelas (`kelas_id`, slug, nama, guru, jam, hari, `kategori_id`, urutan) |
| `mapel_kategori` | kategori mata pelajaran per kelas (`kelas_id`, nama, slug, urutan) → dropdown di halaman Tugas |
| `jadwal` | blok jadwal per kelas (`kelas_id`, nama, hari, jam mulai, panjang) |
| `tugas` | tugas per mapel (kelas mengikuti mapelnya) |
| `tugas_status` | status tugas per user (`belum` / `selesai`) |
| `notifikasi` | daftar notifikasi per kelas (`kelas_id`) |
| `notifikasi_dibaca` | status "sudah dibaca" **per user** |
| `notifikasi_komentar` | komentar per notifikasi (`notifikasi_id`, `user_id`, `isi`) |
| `sessions` | sesi login (`express-session`), bertahan setelah restart |
| `schema_migrations` | catatan migrasi yang sudah dijalankan |

Relasi penting:

- `kelas.pemilik_id` → `users.id` (pemilik tidak bisa keluar; hanya bisa menghapus kelas)
- `kelas_anggota.(kelas_id, user_id)` → primary key gabungan, `ON DELETE CASCADE`
  ke `kelas` dan `users`; satu user bisa punya peran berbeda di kelas berbeda
- `mapel.kelas_id`, `mapel_kategori.kelas_id`, `jadwal.kelas_id`,
  `notifikasi.kelas_id` → `kelas.id` (`ON DELETE CASCADE`; hapus kelas =
  seluruh isinya ikut terhapus)
- `mapel.slug` unik **per kelas**, bukan global
- `tugas.mapel_id` → `mapel.id` (hapus mapel = hapus tugasnya)
- `mapel.kategori_id` → `mapel_kategori.id` (`ON DELETE SET NULL`; hapus
  kategori **tidak** menghapus mapel, hanya menjadikannya tanpa kategori)
- `tugas_status.(tugas_id, user_id)` → primary key gabungan
- `notifikasi_dibaca.(notifikasi_id, user_id)` → primary key gabungan
- `notifikasi_komentar.notifikasi_id` → `notifikasi.id` dan
  `notifikasi_komentar.user_id` → `users.id`, keduanya `ON DELETE CASCADE`
  (hapus notifikasi/akun = komentarnya ikut terhapus)
- semua tabel per-user memakai `ON DELETE CASCADE` ke `users`

Status "sudah dibaca" dan "tugas selesai" disimpan **per pengguna**, jadi akun
lain tidak ikut terpengaruh.

## 6. Perintah npm

| Perintah | Fungsi |
|---|---|
| `npm start` | jalankan server (`.env` dibaca otomatis) |
| `npm run dev` | server dengan auto-restart |
| `npm run db:migrate` | jalankan migrasi yang belum tercatat |
| `npm run db:seed` | isi data awal kalau database masih kosong |
| `npm run db:seed -- --reset` | hapus semua data lalu isi ulang dari seed |
| `npm run db:setup` | `db:migrate` lalu `db:seed` |

Migrasi aman dijalankan berulang kali: file yang sudah tercatat di
`schema_migrations` akan dilewati.

## 7. Akun, hierarki kelas & keamanan login

- Password disimpan sebagai **hash bcrypt** (`bcryptjs`, cost 10), bukan teks biasa.
- Akun awal: `Random41` / `claspace` (dari `SEED_USER` / `SEED_PASSWORD`).
  **Ganti password ini sebelum dipakai orang lain.**
- Login membuat sesi di tabel `sessions`; cookie `claspace.sid` berlaku 8 jam.
- Restart server **tidak** menghapus sesi karena sesi ada di MySQL.
- `POST /api/auth/logout` menghapus sesi dari database dan cookie browser.
- Login belum punya rate limit / captcha; lihat bagian 11.

### Hierarki kelas

Sumber kebenaran ada di `src/peran.js`; peran disimpan **per kelas** di kolom
`kelas_anggota.peran`. Sesi hanya menyimpan identitas global (`id`, `username`,
`nama`, `namaLengkap`); `peran`, `jabatan`, `izin`, dan `kelasId` dihitung ulang
dari keanggotaan kelas aktif pada setiap request.

| Peran (`peran`) | Label jabatan | Izin saat ini |
|---|---|---|
| `ketua` | Ketua Kelas | `mapel`, `jadwal`, `notifikasi`, `jabatan`, `tugas` |
| `wakil` | Wakil Ketua Kelas | `mapel`, `jadwal`, `notifikasi`, `jabatan` |
| `penanggung_jawab` | Penanggung Jawab | `tugas` (tambah tugas) |
| `bendahara` | Bendahara | belum ada (placeholder) |
| `siswa` | Siswa | belum ada |

- Label jabatan **diturunkan dari peran**, bukan disimpan terpisah. Karena itu
  `users.jabatan` dihapus pada migrasi `003` dan `users.peran` dipindahkan ke
  `kelas_anggota.peran` pada migrasi `005`.
- Setiap akun bisa berada di banyak kelas dengan peran berbeda. Peran yang
  berlaku adalah peran di **kelas aktif**; ganti kelas aktif lewat halaman
  **Kelas** atau `POST /api/kelas/:id/aktif`.
- `GET /api/profil` dan sesi login mengembalikan `peran`, `jabatan`, `izin`,
  `kelasId`, dan `kelasNama` sesuai kelas aktif. Tanpa kelas aktif, `peran`
  kosong dan `jabatan` = "Belum gabung kelas".
- `PATCH /api/profil` menolak `id`, `username`, `peran`, dan `jabatan` dengan
  `400 field_terkunci`. Jabatan diganti lewat `PATCH /api/anggota/:id/peran`
  oleh **Ketua Kelas** atau **Wakil Ketua Kelas** (izin `jabatan`) **di kelas
  yang sama**. Aturannya: tidak bisa mengubah jabatan sendiri, tidak bisa
  mengubah anggota yang jabatannya lebih tinggi, dan tidak bisa memberi jabatan
  yang lebih tinggi dari jabatan sendiri. Perubahan langsung berlaku karena
  peran dibaca dari database setiap request.
- Endpoint pengelolaan (tambah/edit/hapus) memakai middleware
  `butuhIzin('mapel' | 'jadwal' | 'notifikasi' | 'tugas' | 'jabatan')` di
  `src/routes/api.js`. `ketua` dan `wakil` lolos untuk konfigurasi dan
  penggantian jabatan; `ketua` dan `penanggung_jawab` lolos untuk
  `POST /api/tugas`; `bendahara` dan `siswa` mendapat `403`. Endpoint yang
  butuh kelas aktif memakai `butuhKelas` dan mengembalikan `403
  belum_gabung_kelas` bila kosong.
- Halaman konfigurasi hanya untuk peran yang punya izin tersebut; lihat
  bagian 8. Tombol **Tambah** di halaman Tugas hanya untuk `ketua` dan
  `penanggung_jawab` (izin `tugas`).
- **Membuat kelas** terbuka untuk semua akun login; pembuat otomatis menjadi
  `ketua`. **Gabung** memakai kode undangan 6 karakter
  (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`), anggota baru menjadi `siswa`.
  Pemilik kelas tidak bisa keluar, tetapi bisa menghapus kelasnya.

## 8. Proteksi halaman

Dua lapis:

1. **Server** — `GET /`, `/index`, `/index.html` diarahkan `302` ke
   `/login.html` bila `req.session.user` kosong.
2. **Server (konfigurasi)** — `GET /konfigurasi`, `/konfigurasi.html`:
   belum login → `302 /login.html`; peran tanpa izin `mapel` (mis. `siswa`,
   `bendahara`, atau belum punya kelas aktif) → `302 /index.html`.
   `GET /anggota`, `/anggota.html` cukup mewajibkan login; semua anggota kelas
   aktif boleh melihat daftar anggota. Middleware kelas di `server.js`
   menyegarkan `peran`/`izin` sesi dari keanggotaan kelas aktif sebelum halaman
   dan API diproses.
3. **Browser** — `public/js/session.js` memanggil `GET /api/auth/me`; kalau
   server menjawab `401`, halaman dialihkan ke `login.html`. Halaman
   konfigurasi juga memeriksa `sesi.izin` dari `/api/bootstrap` sebelum
   menampilkan form.

Mode statis (`file://` / Live Preview) tidak dialihkan ke login karena
pengecekan hanya menolak saat server menjawab `401`.

## 9. Endpoint

Semua respons memakai bentuk:

```json
{ "ok": true, "data": ... }
```

```json
{ "ok": false, "error": { "code": "...", "message": "..." } }
```

| Method | Path | Login? | Keterangan |
|---|---|---|---|
| GET | `/api/health` | tidak | status server + koneksi database |
| GET | `/api/bootstrap` | ya | semua data kelas aktif + sesi (dipakai frontend) |
| GET | `/api/beranda` | ya | ringkasan kelas aktif: jumlah mapel/tugas, notifikasi belum dibaca |
| GET | `/api/kelas` | ya | daftar kelas yang diikuti + peran/jumlah anggota |
| POST | `/api/kelas` | ya | buat kelas (`nama`); pembuat menjadi `ketua` dan kelas langsung aktif |
| POST | `/api/kelas/gabung` | ya | gabung kelas dengan `kode` undangan; anggota baru `siswa` |
| POST | `/api/kelas/:id/aktif` | ya | jadikan kelas aktif (harus anggota) |
| POST | `/api/kelas/:id/keluar` | ya | keluar dari kelas; pemilik ditolak `400 pemilik_tidak_bisa_keluar` |
| DELETE | `/api/kelas/:id` | ya | hapus kelas (khusus pemilik); seluruh isi kelas ikut terhapus |
| GET | `/api/anggota` | ya | daftar anggota **kelas aktif** + jabatan, plus `bisaDiubah`/`peranTersedia` untuk pengguna berizin `jabatan` |
| PATCH | `/api/anggota/:id/peran` | ya* | ganti jabatan anggota lain **di kelas aktif** (`peran`); khusus izin `jabatan` |
| GET | `/api/jadwal` | tidak | `{ hari, jumlahJam, items }` |
| POST | `/api/jadwal` | ya* | tambah jadwal (`nama`, `hari`, `mulai`, `panjang`); `409` bila bentrok |
| PATCH | `/api/jadwal/:id` | ya* | ubah jadwal; `409` bila bentrok (kecuali dirinya sendiri) |
| DELETE | `/api/jadwal/:id` | ya* | hapus jadwal |
| GET | `/api/mapel` | tidak | daftar mapel + tugas + kategori |
| GET | `/api/mapel/:slug` | tidak | detail satu mapel |
| GET | `/api/kategori` | tidak | daftar kategori + jumlah mapel |
| POST | `/api/kategori` | ya* | tambah kategori (`nama`) |
| PATCH | `/api/kategori/:id` | ya* | ubah nama kategori |
| DELETE | `/api/kategori/:id` | ya* | hapus kategori (mapel jadi tanpa kategori) |
| POST | `/api/mapel` | ya* | tambah mapel (`nama`, `guru`, `jam`, `hari`, `kategoriId`); slug otomatis |
| PATCH | `/api/mapel/:id` | ya* | ubah mapel (slug ikut diperbarui; `kategoriId: null` = tanpa kategori) |
| DELETE | `/api/mapel/:id` | ya* | hapus mapel beserta tugasnya (cascade) |
| GET | `/api/tugas` | tidak | semua tugas + nama mapel |
| POST | `/api/tugas` | ya* | tambah tugas (`mapelId`, `judul`, `deskripsi`, `status`, `deadline`); hanya izin `tugas` |
| PATCH | `/api/tugas/:id/status` | ya | ubah status tugas milik sesi (`belum`/`selesai`) |
| GET | `/api/notifikasi` | tidak | daftar notifikasi + status dibaca milik sesi |
| GET | `/api/notifikasi/:id` | tidak | detail notifikasi |
| POST | `/api/notifikasi` | ya* | tambah notifikasi (`kategori`, `judul`, `isi`, `pengirim`) |
| PATCH | `/api/notifikasi/:id` | ya* | ubah notifikasi |
| DELETE | `/api/notifikasi/:id` | ya* | hapus notifikasi |
| PATCH | `/api/notifikasi/:id/read` | ya | tandai dibaca (persisten per user) |
| GET | `/api/notifikasi/:id/komentar` | ya | daftar komentar + username/foto penulis |
| POST | `/api/notifikasi/:id/komentar` | ya | kirim komentar (`isi`, maks 1000 karakter) |
| DELETE | `/api/notifikasi/:id/komentar/:komentarId` | ya | hapus komentar (penulis sendiri, Ketua Kelas, atau Wakil Ketua Kelas) |
| GET | `/api/profil` | ya | data profil |
| PATCH | `/api/profil` | ya | ubah profil (whitelist field; `peran`/`jabatan` ditolak) |
| POST | `/api/profil/foto` | ya | unggah/ganti foto (multipart `foto`, maks 2 MB) |
| GET | `/api/auth/me` | — | sesi saat ini (`401` kalau belum login) |
| POST | `/api/auth/login` | — | `{ username, password }` |
| POST | `/api/auth/register` | — | `{ username, password, nama, kodeKelas? }` (daftar akun baru & sesi langsung aktif; kode undangan opsional, kode tidak valid → `400 kode_kelas_tidak_valid`) |
| POST | `/api/auth/logout` | — | akhiri sesi |

`ya*` = wajib login **dan** punya izin terkait (`mapel`, `jadwal`,
`notifikasi`, `tugas`, atau `jabatan`) di kelas aktif. Tanpa login → `401
belum_login`; peran tanpa izin (mis. `siswa`, `bendahara`) → `403
akses_ditolak`; belum punya kelas aktif → `403 belum_gabung_kelas`. Validasi
mengembalikan `400 invalid_body`/`invalid_peran`, ID/data yang tidak ada
mengembalikan `404`.

Semua endpoint konten (`mapel`, `mapel_kategori`, `jadwal`, `tugas`,
`notifikasi`, `anggota`) hanya membaca/menulis data **kelas aktif**. Data kelas
lain tidak terlihat dan tidak bisa diubah lewat kelas yang sedang aktif.
Komentar notifikasi dapat dibaca dan ditulis oleh **semua anggota kelas aktif**
(tidak butuh izin khusus); notifikasi kelas lain menghasilkan `404`.
Komentar dapat dihapus oleh **penulis komentar sendiri**, **Ketua Kelas**, atau
**Wakil Ketua Kelas** di kelas aktif. Anggota lain mendapat `403 akses_ditolak`.

Khusus jadwal, tambah/ubah yang beririsan dengan jadwal lain pada hari yang
sama ditolak `409 jadwal_bentrok` beserta nama jadwal yang bentrok
(mis. `"Agama" (Senin, jam 1 - 4)`). Saat mengubah, jadwal itu sendiri tidak
dihitung sebagai bentrok. Rentang jam bersifat inklusif (jam 1-2 memakai
jam 1 dan jam 2).

Contoh:

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/jadwal

curl -c cookie.txt -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"Random41\",\"password\":\"claspace\"}"

curl -b cookie.txt http://localhost:3000/api/bootstrap
```

## 10. Yang sudah aktif di frontend

- **Navigasi hash** — `#berandaId`, `#kelasId`, `#tugasId`, `#jadwalId`,
  `#notifId`, `#accId`; halaman default **Beranda**. Bila belum punya kelas
  aktif, `main.js` membuka panel **Kelas** agar pengguna membuat atau bergabung
  terlebih dahulu.
- **Kelas Saya** (`#kelasId` + `public/js/kelas.js`) — dibuka dengan banner
  **Ruang Kelas** (`.kelasHero`) berisi judul, penjelasan singkat, dan angka
  **Kelas diikuti** yang diisi `renderDaftar()` dari jumlah kelas. Di bawahnya
  layout dua kolom: daftar kelas yang diikuti di kiri (kelas aktif ditandai
  garis putih + latar lebih terang dan badge **Aktif**), detail kelas di kanan:
  jabatan berbentuk pill, kotak info berisi kode undangan (chip berlatar
  putih, teks hitam, dan border **royalblue** solid), jumlah anggota, pemilik,
  dan aksi **Salin Kode**, **Salin Link Undangan**
  (`login.html?kode=...#daftar`), **Lihat Anggota**, serta **Keluar Kelas**
  (anggota) atau **Hapus Kelas** (pemilik). Tombol **Buat Kelas** dan
  **Gabung** membuka **dua modal terpisah**; setelah kelas aktif berubah
  halaman dimuat ulang agar semua data mengikuti kelas baru. Dekorasi lain
  memakai `var(--primary)` + `color-mix` sehingga ikut berubah pada tema
  Green; khusus chip kode undangan memakai `royalblue`/putih/hitam tetap
  sesuai permintaan. Tidak ada perubahan API maupun perilaku aksi.
- **Jadwal** dirender dari `GET /api/jadwal`.
- **Notifikasi** dari `GET /api/notifikasi`; item yang dibuka mengirim
  `PATCH .../read` sehingga status gelap bertahan setelah refresh. Di panel
  detail terdapat **bagian komentar**: daftar komentar menampilkan foto profil
  dan `@username` penulis, plus form untuk mengirim komentar baru
  (`GET`/`POST /api/notifikasi/:id/komentar`). Tombol **Hapus** tampil pada
  komentar milik sendiri, dan pada semua komentar bila pengguna **Ketua Kelas**
  atau **Wakil Ketua Kelas**; penghapusan memakai
  `DELETE /api/notifikasi/:id/komentar/:komentarId` setelah konfirmasi. Saat
  mode statis, bagian komentar tetap tampil dengan keterangan bahwa komentar
  butuh server.
- **Detail mapel** dari `GET /api/mapel` (kategori, guru, jam, hari, tugas).
  **Jam Pelajaran** dan **Hari** dihitung dari data `GET /api/jadwal` untuk
  mapel dengan nama yang sama, bukan dari kolom `mapel.jam`/`mapel.hari`.
  Satu mapel boleh punya beberapa blok jadwal (mis. 2 jam Selasa dan 2 jam
  Rabu); tiap hari ditampilkan berurutan sesuai urutan hari jadwal, dan blok
  yang bersambung pada hari yang sama digabung, mis.
  `Senin 1 - 2, Selasa 3 - 6, Rabu 7 - 8` dengan Hari
  `Senin, Selasa, Rabu`. Bila mapel belum punya jadwal, teks kembali memakai
  data `mapel.jam`/`mapel.hari` (fallback `-`).
  Tiap tugas di panel `.tugaslistCont` menjadi **dropdown**: judul tugas adalah
  tombol pembuka (`aria-expanded`), isinya informasi tugas. **Deskripsi selalu
  punya ruang sendiri di atas baris status** (teks "Belum ada deskripsi." bila
  kosong), lalu baris **Status** dengan **tombol centang di sisi kiri** untuk
  menandai tugas selesai/belum (mengirim `PATCH /api/tugas/:id/status`), dan
  **Deadline** dalam format Indonesia. Status bersifat per pengguna
  (`tugas_status`), jadi centang satu akun tidak mengubah status akun lain.
  Di atas daftar tugas ada **ringkasan per pengguna** untuk mapel yang sedang
  dibuka: `"X dari Y tugas selesai"` atau `"Semua N tugas selesai"` bila tuntas;
  ringkasan ikut diperbarui saat centang diubah dan disembunyikan pada mode
  statis/tanpa tugas. Daftar tugas berasal dari API; bila mapel belum punya
  tugas, panel menampilkan **"Belum ada tugas untuk mata pelajaran ini."**
  (tidak ada tugas placeholder). Kotak ringkasan ini tampil **bersudut tegas
  (tanpa radius)**, sama seperti kotak-kotak di halaman Konfigurasi.
- **Tambah tugas** — tombol **Tambah** di samping judul "Tugas" hanya tampil
  untuk peran **Ketua Kelas** dan **Penanggung Jawab** (izin `tugas`). Modal
  berisi mata pelajaran
  (otomatis memilih mapel yang sedang dibuka), judul, deskripsi, status
  (Belum selesai / Sudah selesai), dan deadline; data dikirim ke
  `POST /api/tugas`. Form dinonaktifkan dengan pesan saat mode statis.
- **Daftar mapel** di halaman Tugas dirender dari API: mapel tanpa kategori
  tampil langsung, sedangkan tiap kategori (`mapel_kategori`) menjadi dropdown
  (`list__item-drop`) berisi mapel anggotanya. Klik judul kategori membuka
  dropdown, klik mapel menampilkan detail di panel kanan. Markup statis
  ("Bahasa" / "Kejurusan") tetap dipakai saat server tidak tersedia.
- **Profil** (nama, kelas, foto, jabatan) dari `GET /api/profil`.
  Field **Bio** tidak lagi ditampilkan di halaman profil maupun modal Ubah
  Profil; kolom `users.bio` tetap disimpan agar data lama tidak hilang.
- **Media sosial** (Instagram/GitHub/Email) dihapus dari halaman profil,
  modal, dan API. Tabel `user_sosial_media` dihapus lewat migrasi `007`.
- **Kelas & Sekolah** di profil adalah teks bebas yang terpisah dari kelas aktif.
  Akun baru dibuat dengan kedua field **kosong**; nilainya baru tampil setelah
  pengguna mengisinya lewat modal Ubah Profil (`PATCH /api/profil`).
- **Jabatan** tampil di profil dan modal Ubah Profil sebagai teks read-only
  (tidak ada input), karena berasal dari hierarki kelas.
- **Ubah Profil** — tombol membuka modal; menyimpan lewat `PATCH /api/profil`
  dan menampilkan status "Profil berhasil disimpan." Form dinonaktifkan dengan
  pesan saat mode statis.
- **Foto profil** — modal menyediakan pratinjau + unggah ke
  `POST /api/profil/foto` (JPG/PNG/WEBP/GIF, maks 2 MB). File lama otomatis
  dihapus saat diganti; path disimpan di `users.foto_path`.
- **Log Out** memanggil `POST /api/auth/logout` lalu memuat ulang halaman.
- **Login** di `/login.html` → `POST /api/auth/login` → `index.html`.
- Judul kartu login berubah **Login**/**Daftar** mengikuti tab aktif
  (termasuk `#daftar`); logo dan subtitle kartu sudah dihapus.
- Peralihan tab **Masuk**/**Daftar** hanya mengatur atribut `hidden` pada form;
  `display` tetap dari CSS sehingga jarak antar elemen (`.loginForm`) tidak
  hilang saat bolak-balik tab.
- **Dropdown Pengaturan** (`#settingsDropdown`) hanya mengaktifkan
  **Pengaturan Akun**, **Anggota Kelas**, dan **Preferensi Tampilan**; item
  **Bahasa**, **Bantuan**, dan **Tentang ClasSpace** tetap ada di HTML tetapi
  diberi atribut `disabled`. **Pengaturan Akun** membuka panel Akun
  (`#accId`), bukan halaman terpisah.
- **Preferensi Tampilan** membuka modal dengan pilihan **Biru** (default) dan
  **Green**. Pilihan disimpan di `localStorage` dengan kunci `claspace.tema`
  lalu diterapkan sebagai atribut `data-tema` pada `<html>`; halaman lain
  (anggota, konfigurasi, login) ikut membaca preferensi ini lewat `js/api.js`.
  Tema Green hanya mengganti nilai `--primary` menjadi `seagreen`, sehingga
  elemen yang memakai `var(--primary)`/`color-mix` ikut berubah; warna biru
  yang ditulis langsung (mis. gradien hero) sengaja belum diubah. Khusus tema
  Green, bingkai foto profil (`.profilePic`) memakai biru tua
  `rgb(23, 49, 120)` agar tidak menyatu dengan latar hijau; tema Biru tetap
  memakai bingkai hijau `rgb(13, 151, 0)`.
- **Placeholder** tidak dipakai lagi pada elemen `<input>` di seluruh halaman;
  atribut `placeholder` dihapus dari HTML dan `konfigurasi.js` tidak memasang
  placeholder untuk field input. Placeholder `<textarea>` (deskripsi tugas,
  isi notifikasi, komentar) tetap dipertahankan.
- **Warna teks** di seluruh antarmuka dibuat putih (`color: white`) lewat CSS.
  Status sukses/gagal tidak lagi dibedakan dari warna teks, melainkan dari
  warna latar: hijau transparan untuk sukses dan merah transparan untuk gagal
  (mis. status profil, komentar, dan tugas). Tidak ada perubahan JavaScript
  untuk warna.
- **Beranda** memakai `GET /api/beranda` untuk ringkasan.
- **Tombol Konfigurasi** di header `index.html` (`#btnKonfigurasi`) hanya
  ditampilkan `main.js` bila `sesi.izin` berisi salah satu dari `mapel`,
  `jadwal`, `notifikasi` (saat ini Ketua & Wakil Ketua Kelas).
- **Halaman Konfigurasi** (`public/konfigurasi.html` +
  `public/js/konfigurasi.js`) — daftar kategori di kiri (Mata Pelajaran,
  Jadwal, Notifikasi) dan panel data di kanan:
  - tambah/edit lewat modal, hapus lewat konfirmasi;
  - **Kelola Kategori** (khusus panel Mata Pelajaran) membuka modal untuk
    tambah/edit/hapus kategori, dan form mapel punya pilihan **Kategori**
    (termasuk "Tanpa kategori");
  - kartu mata pelajaran menampilkan kategori, guru, hari, dan jumlah tugas;
    keterangan **jam** tidak lagi ditampilkan di daftar Konfigurasi;
  - form jadwal memilih **mata pelajaran** dari daftar mapel (dropdown);
    bila daftar mapel masih kosong, kolom itu kembali menjadi input teks.
    Saat mengedit jadwal lama yang namanya tidak ada di daftar mapel, nama
    lama tetap ditambahkan sebagai pilihan agar tidak hilang;
  - pada **Tambah Jadwal**, kolom **Hari** otomatis mengikuti hari mata
    pelajaran yang dipilih (mis. mapel hari Selasa -> Hari = Selasa), dan
    ikut berubah saat pilihan mata pelajaran diganti; saat mengedit, hari
    lama tetap dipakai sampai mata pelajaran diganti;
  - jadwal yang bentrok dengan jadwal lain di hari yang sama langsung
    ditolak: form menampilkan nama jadwal yang bertabrakan, dan server juga
    memeriksa ulang (`409 jadwal_bentrok`);
  - setiap perubahan langsung mengirim `POST`/`PATCH`/`DELETE` ke endpoint
    di atas, lalu memuat ulang data dari `/api/bootstrap`;
  - tombol **Buka halaman** menuju `index.html#tugasId`, `#jadwalId`, atau
    `#notifId` sesuai kategori;
  - tanpa server, halaman menampilkan pesan mode statis (tidak error).
  - kotak-kotak halaman ini (panel kiri, panel kanan, kartu data, pesan status,
    dialog modal, baris kategori) tampil **bersudut tegas tanpa `border-radius`**;
    tombol dan badge tetap seperti semula.
- **Halaman Anggota Kelas** (`public/anggota.html` + `public/js/anggota.js`) —
  dibuka dari menu **Pengaturan** di header (`Anggota Kelas`). Menampilkan
  daftar akun kelas beserta **foto profil** dan jabatan (badge), diurutkan dari
  Ketua Kelas → Wakil → Penanggung Jawab → Bendahara → Siswa, lalu nama. Foto
  memakai `users.foto_path`; bila kosong atau gagal dimuat, dipakai
  `assets/img/ex2.png`. Semua peran yang
  sudah login boleh melihat; tanpa login diarahkan ke `login.html`. Untuk
  **Ketua Kelas** dan **Wakil Ketua Kelas**, setiap baris anggota lain yang
  boleh diubah menampilkan pilihan **Jabatan** + tombol **Simpan**; perubahan
  dikirim ke `PATCH /api/anggota/:id/peran`, badge dan urutan langsung
  diperbarui, dan pesan mengingatkan bahwa anggota perlu login ulang. Baris
  sendiri dan baris dengan jabatan lebih tinggi tidak menampilkan kontrol.
  Tanpa server, halaman menampilkan pesan mode statis.
- Semua tetap punya fallback statis, jadi prototipe tidak pernah "blank".

## 11. Yang belum dikerjakan

1. **Urutan mapel/jadwal/kategori** — kolom `urutan` dipakai untuk pengurutan
   dan data baru otomatis masuk paling akhir, tetapi belum ada UI untuk
   menggeser urutan (drag/naik-turun).
2. **Kategori notifikasi** — masih teks bebas (datalist saran), belum tabel
   kategori tersendiri.
3. **Penggantian jabatan** — sudah aktif untuk **Ketua Kelas** dan **Wakil
   Ketua Kelas** lewat halaman Anggota. Belum ada riwayat perubahan jabatan
   (siapa mengubah siapa dan kapan).
4. **Bendahara** — peran dan label sudah ada, fitur khusus belum ada
   (placeholder).
5. **Status tugas** — tombol centang dan endpoint
   `PATCH /api/tugas/:id/status` sudah aktif; belum ada fitur edit/hapus tugas
   dari UI (tugas hanya bisa ditambah dan statusnya dicentang).
6. **Rate limit login** — cegah tebak password berulang.
7. **Keamanan produksi** — CSRF token, `helmet`, cookie `secure` (sudah aktif
   bila `NODE_ENV=production`), dan `SESSION_SECRET` acak yang panjang.
8. **Settings** — dropdown sebagian masih statis (baru **Anggota Kelas** yang
   berfungsi); tabel `pengaturan` sudah disiapkan.
9. **Ganti password / manajemen akun** — pendaftaran akun baru (Sign Up) sudah
   aktif di `/login.html` dan `POST /api/auth/register`; fitur ganti password mandiri
   masih disiapkan.
10. **Multi-kelas lanjutan** — belum ada transfer kepemilikan kelas, keluarkan
    anggota lain, kedaluwarsa/ganti kode undangan, atau batas jumlah kelas per
    akun. Kode undangan saat ini tetap selama kelas ada.
11. **Profil per kelas** — nama panggilan/foto masih global; belum ada
    identitas atau panggilan khusus per kelas.

## 12. Catatan operasional

- Backup database: `mysqldump -u root pkk_classspace > backup.sql`.
- Backup foto profil: salin folder `public/uploads/avatars/`.
- Reset data demo: `npm run db:seed -- --reset` (semua tabel, termasuk `kelas`
  dan `kelas_anggota`, dikosongkan lalu diisi ulang; sesi login ikut terhapus).
  Seed membuat satu kelas awal bernama `profil.kelas` dengan kode `XIRPL2`;
  peran akun awal di kelas itu mengikuti `SEED_PERAN`. File foto di
  `public/uploads/avatars/` tidak ikut terhapus otomatis — bersihkan manual
  bila perlu.
- Kalau `npm start` menampilkan **"Database TIDAK terhubung"**, jalankan MySQL
  dari Laragon dan periksa `DB_*` di `.env`. Server tetap hidup dan akan
  otomatis terhubung lagi setelah MySQL menyala; endpoint API mengembalikan
  `503 database_down` selama database belum siap.
- Frontend boleh dibuka dari `http://localhost:3000`, Live Server (port 5500),
  Live Preview, atau Laragon (`*.test`). `public/js/api.js` otomatis mengarah
  ke `http://localhost:3000/api` bila halaman bukan dari port 3000, dan
  `server.js` mengirim header CORS + menerima preflight `OPTIONS`. Cara
  paling aman tetap membuka lewat `http://localhost:3000`.
- File `data/db.json` dari tahap prototipe **sudah dihapus**; semua data kini
  ada di MySQL.
