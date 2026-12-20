/* ==========================================================================
   HALAMAN AUTENTIKASI (LOGIN & SIGN UP)
   --------------------------------------------------------------------------
   Mengelola peralihan tab antara Masuk (Login) dan Daftar Akun (Sign Up).
   - Login memakai POST /api/auth/login.
   - Sign up memakai POST /api/auth/register.
   Setelah berhasil, kedua form akan mengarahkan pengguna ke index.html.
   ========================================================================== */

(function () {
    'use strict';

    /* Elemen Tab & Header */
    const authTitle = document.getElementById('authTitle');
    const tabLogin = document.getElementById('tabLogin');
    const tabRegister = document.getElementById('tabRegister');
    const btnPindahRegister = document.getElementById('btnPindahRegister');
    const btnPindahLogin = document.getElementById('btnPindahLogin');

    /* Elemen Form Login */
    const loginForm = document.getElementById('loginForm');
    const inputUsername = document.getElementById('username');
    const inputPassword = document.getElementById('password');
    const loginErrorEl = document.getElementById('loginError');
    const loginSubmitBtn = document.getElementById('loginSubmit');

    /* Elemen Form Register */
    const registerForm = document.getElementById('registerForm');
    const inputRegNama = document.getElementById('regNama');
    const inputRegUsername = document.getElementById('regUsername');
    const inputRegPassword = document.getElementById('regPassword');
    const inputRegKonfirmasi = document.getElementById('regKonfirmasi');
    const inputRegKodeKelas = document.getElementById('regKodeKelas');
    const regErrorEl = document.getElementById('regError');
    const regSubmitBtn = document.getElementById('regSubmit');

    /* --------------------------------------------------------------------------
       Peralihan Tab (Masuk vs Daftar)
       -------------------------------------------------------------------------- */
    function setMode(mode) {
        const isRegister = mode === 'register';

        tabLogin.classList.toggle('active', !isRegister);
        tabLogin.setAttribute('aria-selected', !isRegister ? 'true' : 'false');

        tabRegister.classList.toggle('active', isRegister);
        tabRegister.setAttribute('aria-selected', isRegister ? 'true' : 'false');

        loginForm.hidden = isRegister;
        registerForm.hidden = !isRegister;

        if (authTitle) {
            authTitle.textContent = isRegister ? 'Daftar' : 'Login';
        }

        sembunyikanError(loginErrorEl);
        sembunyikanError(regErrorEl);

        if (isRegister) {
            inputRegNama.focus();
        } else {
            inputUsername.focus();
        }
    }

    if (tabLogin) tabLogin.addEventListener('click', function () { setMode('login'); });
    if (tabRegister) tabRegister.addEventListener('click', function () { setMode('register'); });
    if (btnPindahRegister) btnPindahRegister.addEventListener('click', function () { setMode('register'); });
    if (btnPindahLogin) btnPindahLogin.addEventListener('click', function () { setMode('login'); });

    /* Deteksi URL hash: login.html#daftar atau #register */
    const hashAwal = window.location.hash.toLowerCase();
    if (hashAwal === '#daftar' || hashAwal === '#register' || hashAwal === '#signup') {
        setMode('register');
    }

    /* Link undangan kelas: login.html?kode=XXXX#daftar */
    const kodeUndangan = new URLSearchParams(window.location.search).get('kode');
    if (kodeUndangan && inputRegKodeKelas) {
        inputRegKodeKelas.value = kodeUndangan.trim().toUpperCase().slice(0, 20);
        setMode('register');
    }

    /* --------------------------------------------------------------------------
       Helper Error
       -------------------------------------------------------------------------- */
    function tampilkanError(el, pesan) {
        if (!el) return;
        el.textContent = pesan;
        el.hidden = false;
    }

    function sembunyikanError(el) {
        if (!el) return;
        el.textContent = '';
        el.hidden = true;
    }

    /* --------------------------------------------------------------------------
       Submit Form Login
       -------------------------------------------------------------------------- */
    loginForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        sembunyikanError(loginErrorEl);

        const username = inputUsername.value.trim();
        const password = inputPassword.value;

        if (!username || !password) {
            tampilkanError(loginErrorEl, 'Username dan password wajib diisi.');
            (username ? inputPassword : inputUsername).focus();
            return;
        }

        if (!window.ClasSpaceAPI) {
            tampilkanError(loginErrorEl, 'Server tidak tersedia. Jalankan "npm start" lalu buka http://localhost:3000/login.html.');
            return;
        }

        loginSubmitBtn.disabled = true;
        loginSubmitBtn.textContent = 'Memproses...';

        try {
            await window.ClasSpaceAPI.post('/auth/login', {
                username: username,
                password: password
            });

            window.location.href = 'index.html';
        } catch (error) {
            if (error.code === 'kredensial_salah') {
                tampilkanError(loginErrorEl, 'Username atau password salah.');
            } else if (error.code === 'database_down') {
                tampilkanError(loginErrorEl, error.message || 'Database MySQL belum aktif di Laragon. Klik "Start All" di Laragon.');
            } else if (error.code === 'endpoint_not_found') {
                tampilkanError(loginErrorEl, 'Endpoint belum aktif. Silakan restart server di terminal VS Code (Ctrl+C lalu "npm run dev").');
            } else if (error.code === 'network_error' || error.code === 'timeout') {
                tampilkanError(loginErrorEl, 'Tidak bisa terhubung ke backend server (http://localhost:3000). Pastikan "npm start" atau "npm run dev" berjalan di terminal dan buka halaman lewat http://localhost:3000/login.html.');
            } else {
                tampilkanError(loginErrorEl, error.message || 'Login gagal. Coba lagi.');
            }
        } finally {
            loginSubmitBtn.disabled = false;
            loginSubmitBtn.textContent = 'Masuk';
        }
    });

    /* --------------------------------------------------------------------------
       Submit Form Register (Sign Up)
       -------------------------------------------------------------------------- */
    registerForm.addEventListener('submit', async function (event) {
        event.preventDefault();
        sembunyikanError(regErrorEl);

        const nama = inputRegNama.value.trim();
        const username = inputRegUsername.value.trim();
        const password = inputRegPassword.value;
        const konfirmasi = inputRegKonfirmasi.value;
        const kodeKelas = inputRegKodeKelas.value.trim();

        if (!username || !password) {
            tampilkanError(regErrorEl, 'Username dan password wajib diisi.');
            (username ? inputRegPassword : inputRegUsername).focus();
            return;
        }

        if (username.length < 3) {
            tampilkanError(regErrorEl, 'Username minimal 3 karakter.');
            inputRegUsername.focus();
            return;
        }

        if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
            tampilkanError(regErrorEl, 'Username hanya boleh huruf, angka, titik, strip, atau garis bawah.');
            inputRegUsername.focus();
            return;
        }

        if (password.length < 6) {
            tampilkanError(regErrorEl, 'Password minimal 6 karakter.');
            inputRegPassword.focus();
            return;
        }

        if (password !== konfirmasi) {
            tampilkanError(regErrorEl, 'Ulangi password tidak cocok dengan password yang dimasukkan.');
            inputRegKonfirmasi.focus();
            return;
        }

        if (!window.ClasSpaceAPI) {
            tampilkanError(regErrorEl, 'Server tidak tersedia. Jalankan "npm start" lalu buka http://localhost:3000/login.html.');
            return;
        }

        regSubmitBtn.disabled = true;
        regSubmitBtn.textContent = 'Mendaftarkan...';

        try {
            await window.ClasSpaceAPI.post('/auth/register', {
                nama: nama,
                username: username,
                password: password,
                kodeKelas: kodeKelas
            });

            /* Registrasi berhasil & sesi langsung aktif -> langsung masuk ke dashboard kelas */
            window.location.href = 'index.html';
        } catch (error) {
            if (error.code === 'username_terdaftar') {
                tampilkanError(regErrorEl, 'Username sudah digunakan. Silakan pilih username lain.');
                inputRegUsername.focus();
            } else if (error.code === 'kode_kelas_tidak_valid') {
                tampilkanError(regErrorEl, 'Kode kelas tidak ditemukan. Periksa kembali atau kosongkan kolom kode.');
                inputRegKodeKelas.focus();
            } else if (error.code === 'database_down') {
                tampilkanError(regErrorEl, error.message || 'Database MySQL belum aktif di Laragon. Klik "Start All" di Laragon.');
            } else if (error.code === 'endpoint_not_found') {
                tampilkanError(regErrorEl, 'Endpoint belum aktif. Silakan restart server di terminal VS Code (tekan Ctrl+C lalu jalankan "npm run dev").');
            } else if (error.code === 'network_error' || error.code === 'timeout') {
                tampilkanError(regErrorEl, 'Tidak bisa terhubung ke backend server (http://localhost:3000). Pastikan "npm start" atau "npm run dev" berjalan di terminal dan buka halaman lewat http://localhost:3000/login.html.');
            } else {
                tampilkanError(regErrorEl, error.message || 'Pendaftaran gagal. Coba lagi.');
            }
        } finally {
            regSubmitBtn.disabled = false;
            regSubmitBtn.textContent = 'Daftar & Masuk';
        }
    });
})();
