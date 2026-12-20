/* ==========================================================================
   PENGECEKAN SESI (PROTEKSI HALAMAN UTAMA)
   --------------------------------------------------------------------------
   Dipanggil sebelum main.js pada index.html.

   - Server sudah mengalihkan "/" dan "/index.html" ke login.html kalau belum
     login. Skrip ini menangani kasus sesi habis saat halaman masih terbuka.
   - Kalau API tidak tersedia (file:// atau Live Preview), halaman tetap
     ditampilkan dalam mode statis supaya prototipe bisa dibuka tanpa server.
   ========================================================================== */

(function () {
    'use strict';

    const root = document.documentElement;

    function tampilkanHalaman() {
        root.classList.remove('authChecking');
    }

    /* Jangan biarkan halaman tersembunyi kalau pengecekan menggantung. */
    const failsafe = setTimeout(tampilkanHalaman, 4000);

    if (!window.ClasSpaceAPI) {
        clearTimeout(failsafe);
        tampilkanHalaman();
        return;
    }

    window.ClasSpaceAPI.get('/auth/me')
        .then(function () {
            clearTimeout(failsafe);
            tampilkanHalaman();
        })
        .catch(function (error) {
            clearTimeout(failsafe);

            if (error && error.status === 401) {
                window.location.replace('login.html');
                return;
            }

            /* Network error / server mati / mode statis: tampilkan halaman. */
            tampilkanHalaman();
        });
})();
