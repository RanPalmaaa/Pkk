/* ==========================================================================
   KONFIGURASI APLIKASI
   --------------------------------------------------------------------------
   Nilai yang tidak perlu disimpan di database (versi aplikasi dan struktur
   jadwal tetap). Konfigurasi sensitif tetap diambil dari .env.
   ========================================================================== */

module.exports = {
    app: {
        nama: 'ClasSpace',
        versi: '0.4.0-mysql',
        deskripsi: 'Prototype aplikasi pendamping kelas'
    },

    jadwal: {
        hari: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'],
        jumlahJam: 10
    },

    beranda: {
        hero: {
            judul: 'ClasSpace',
            subjudul: 'Space for you, and your Class'
        }
    }
};
