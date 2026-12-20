/* ==========================================================================
   API CLIENT (TAHAP PERSIAPAN)
   --------------------------------------------------------------------------
   Pembungkus kecil untuk memanggil /api dari frontend.

   - Kalau server tidak tersedia (mis. dibuka lewat file:// atau Live Preview),
     semua pemanggilan akan gagal dan main.js otomatis memakai data cadangan.
   - Alamat API bisa diubah lewat atribut data-api-base pada <html>.
     Contoh: <html data-api-base="http://localhost:3000/api">
   ========================================================================== */

(function (global) {
    'use strict';

    const root = document.documentElement;

    /* Preferensi tampilan disimpan di localStorage agar warna --primary
       tetap sama saat berpindah halaman (index, anggota, konfigurasi, login). */
    try {
        if (global.localStorage.getItem('claspace.tema') === 'green') {
            root.dataset.tema = 'green';
        }
    } catch (error) {
        /* localStorage bisa diblokir; pakai tema default. */
    }

    function ambilBaseUrl() {
        const custom = root.dataset.apiBase;
        if (custom && custom !== '/api') {
            return custom.replace(/\/+$/, '');
        }

        if (typeof window !== 'undefined' && window.location) {
            const loc = window.location;
            /* Jika halaman dibuka bukan dari port backend 3000 (misal: file://, Live Preview,
               Live Server port 5500, atau Laragon port 80), otomatis arahkan ke port 3000. */
            if (loc.protocol === 'file:' || (loc.port && loc.port !== '3000') || loc.hostname.endsWith('.test')) {
                return 'http://localhost:3000/api';
            }
        }

        return '/api';
    }

    const base = ambilBaseUrl();
    const TIMEOUT_MS = 5000;

    class ApiError extends Error {
        constructor(message, status, code, body) {
            super(message);
            this.name = 'ApiError';
            this.status = status || 0;
            this.code = code || 'api_error';
            this.body = body || null;
        }
    }

    async function request(path, options) {
        const config = Object.assign({ method: 'GET' }, options || {});
        const headers = Object.assign({ Accept: 'application/json' }, config.headers || {});
        const pakaiFormData = typeof FormData !== 'undefined' && config.body instanceof FormData;

        if (!pakaiFormData && config.body !== undefined && config.body !== null) {
            headers['Content-Type'] = 'application/json';
            config.body = JSON.stringify(config.body);
        }

        const batasWaktu = config.timeout || TIMEOUT_MS;
        delete config.timeout;

        const controller = new AbortController();
        const timer = setTimeout(function () {
            controller.abort();
        }, batasWaktu);

        try {
            const response = await fetch(base + path, Object.assign({}, config, {
                headers: headers,
                credentials: 'include',
                signal: controller.signal
            }));

            const contentType = response.headers.get('content-type') || '';
            let body = null;

            if (contentType.includes('application/json')) {
                body = await response.json().catch(function () {
                    return null;
                });
            }

            if (!response.ok || (body && body.ok === false)) {
                const info = (body && body.error) || {};
                throw new ApiError(
                    info.message || ('Permintaan gagal (' + response.status + ')'),
                    response.status,
                    info.code || 'http_error',
                    body
                );
            }

            if (body && Object.prototype.hasOwnProperty.call(body, 'data')) {
                return body.data;
            }

            return body;
        } catch (error) {
            if (error instanceof ApiError) throw error;

            if (error.name === 'AbortError') {
                throw new ApiError('Server tidak merespons (timeout).', 0, 'timeout');
            }

            throw new ApiError('Tidak bisa terhubung ke server.', 0, 'network_error');
        } finally {
            clearTimeout(timer);
        }
    }

    const api = {
        base: base,
        ApiError: ApiError,
        get: function (path) {
            return request(path);
        },
        post: function (path, data) {
            return request(path, { method: 'POST', body: data });
        },
        patch: function (path, data) {
            return request(path, { method: 'PATCH', body: data });
        },
        upload: function (path, formData) {
            return request(path, { method: 'POST', body: formData, timeout: 20000 });
        },
        del: function (path) {
            return request(path, { method: 'DELETE' });
        },
        health: function () {
            return request('/health');
        }
    };

    global.ClasSpaceAPI = api;
})(window);
