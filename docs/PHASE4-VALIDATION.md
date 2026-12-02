# Siaran Lokal | validasi produksi

Episode 30 detik ini memakai ilustrasi orisinal sebagai fixture, dua rig impor, radio dan payung yang mengikuti tangan, enam baris dialog Indonesia sintetis, serta tujuh adegan. Aset berada di fixtures/radio. Pemeran dan latar hanya bagian dari proyek contoh. Bukti ekspor serta backup portabel berada di evidence/radio.

## Panduan operator

1. Untuk memutar atau menyunting episode, buka panel proyek, buka JSON lanjutan, pilih siaran-lokal.json lalu impor. Cek bahwa tujuh adegan muncul. Cadangkan perubahan lewat tombol backup.
2. Untuk produksi baru, unggah rekaman lalu buka panel aset. Tambahkan gambar karakter, pilih karakter di editor rig dan impor rig berlapis. Tambahkan gambar lingkungan. Editor rig menyediakan koordinat numerik untuk posisi sendi dan pivot.
3. Tambahkan adegan, pilih pemeran, pembicara, durasi, dialog dan shot. Pada timeline pilih adegan dan aktor untuk mengatur posisi awal dan akhir, aksi, rentang waktu, blending dan arah pandang. Atur kedalaman untuk pemeran yang saling berpapasan. Properti yang harus mengikuti tubuh dapat dipasang sebagai bagian rig dengan induk sendi tangan.
4. Atur keyframe kamera menggunakan waktu lokal adegan, pusat dan zoom. Saat adegan dipotong, kedua sisi menyimpan posisi kamera pada titik potong. Scrub preview di kedua sisi perpindahan shot. Amplitudo mengontrol bukaan mulut pembicara. Cue viseme manual memerlukan waktu yang cocok dengan rekaman.
5. Pilih resolusi dan FPS, lalu ekspor offline. Setelah ekspor terputus, pulihkan proyek dan mulai ekspor dari awal. Simpan backup di luar penyimpanan browser.

## Hasil eksekusi lokal

Build statis berhasil. Node menjalankan 28 tes unit, seluruhnya lulus. Playwright menjalankan 12 tes browser secara serial, seluruhnya lulus dalam 2,2 menit. Chromium desktop menggunakan viewport seluler. Keenam panel lolos pemeriksaan lebar halaman pada 320 × 640 dan 740 × 360.

MP4 episode terdekode penuh dengan H.264/AAC, 1080 × 1920, 30 FPS, 900 frame, durasi container 30,016 detik. Galat maksimum timestamp video 0,000000334 detik. Pada enam penanda ujaran, korelasi audio terdekode terhadap sumber melampaui 0,9999 dengan offset terukur 0 ms pada grid 8 kHz. Ekspor WebM contoh café terdekode penuh dengan VP8/Opus, 720 frame dan durasi 30,020 detik.

Pada strip gerak berjalan, Ajar bergerak ke kanan, kaki bergantian dan radio mengikuti lengan. Di strip reaksi, Ning mengangkat tangan dan membuka mulut sementara Ajar tetap menghadapnya. Kedua wajah terlihat dalam komposisi percakapan. Perubahan pose tangan masih terlihat kaku pada beberapa sampel. Subtitle tipis pada komposisi lebar perlu evaluasi keterbacaan di perangkat. Bukti ini mencakup sampel berurutan dan seluruh decode, tanpa penilaian manual atas setiap frame.

Preview 360 × 640 menghasilkan 33,84 FPS pada viewport 390 × 844. Ekspor 120 detik dengan tiga rig dan delapan latar berbeda 2048 × 1536 menghasilkan 2.880 frame dalam pengukuran 10,108 detik. PSS proses browser terukur dari 612.666.368 sampai puncak sampel 791.654.400 byte (19 sampel). Ini pengukuran desktop. Beban puncak di antara sampel dan memori GPU belum diketahui.

## Gate penerimaan master

| Gate | Status | Bukti atau batasan |
|---|---|---|
| Alur produksi lengkap dengan aset eksternal | PASS | radio.spec mengimpor, mengarahkan, menyimpan, memulihkan dan mengekspor episode |
| Artikulasi independen | PASS | Strip gerak rig impor dan tes sendi |
| Aksi dan ekspresi dapat dibedakan | PARTIAL | Jalan dan gestur tampak berbeda, seluruh preset belum dinilai secara visual |
| Pembicara dan pendengar berbeda | PASS | Pemilihan aktor, pose reaksi dan mulut di fixture |
| Mulut mengikuti audio aktor | PARTIAL | Envelope dan assignment diuji, presisi fonem ujaran alami belum dinilai |
| Framing disengaja | PASS | Keyframe shot dan peninjauan komposisi episode |
| Tanpa clipping tak disengaja | PARTIAL | Wajah terlihat pada strip, tidak semua frame dan prop diperiksa secara visual |
| Proyek bertahan setelah reload; aset biner tersedia; backup memulihkan; impor invalid menjaga data | PASS | Suite browser dan ekspor setelah restore |
| Video bisa diputar; format sesuai ekstensi; resolusi sesuai; audio tersedia; durasi sesuai; timestamp konsisten | PASS | Decode FFmpeg dan laporan inspeksi MP4/WebM lokal |
| Pembatalan menjaga proyek | PASS | Tes pembatalan/retry dan pemulihan crash |
| Tanpa cacat runtime atau kehilangan data kritis yang diketahui | PASS | Untuk alur uji yang dijalankan, termasuk kegagalan penyimpanan |
| Semua kontrol utama berfungsi | PARTIAL | Alur inti dieksekusi, semua kombinasi kontrol belum diverifikasi |
| Kontrol seluler dapat digunakan | PARTIAL | Portrait dan landscape diperiksa, sentuhan pada perangkat fisik belum diuji |
| Kinerja diukur; batasan platform didokumentasikan | PASS | Pengukuran desktop di atas, laporan per benchmark di evidence |
| Android fisik | NOT RUN | Tidak ada pengukuran perangkat fisik |
| Kesiapan release candidate | PARTIAL | Gate visual dan penggunaan seluler masih terbuka |

Audit per bagian master serta keterbatasan tambahan ada di PHASE3-ACCEPTANCE.md. Kontrol intensitas ekspresi, keyframe kamera dan kualitas preview adaptif kini tersedia. Pustaka prop independen, kelengkapan penyuntingan per track dan evaluasi semua proporsi rig tetap terbuka.

## Reproduksi dan staging

Dari root repo pada Linux dengan Chromium, FFmpeg, FFprobe, Python serta NumPy:

~~~sh
npm ci
node scripts/build.mjs
node --test --test-isolation=none tests/*.test.mjs
CHROMIUM_PATH=/usr/bin/chromium npx playwright test tests/*.spec.mjs --workers=1
python scripts/inspect-media.py evidence/radio/siaran-lokal.mp4 fixtures/radio/siaran.wav 3.2 8.3 13.2 18.2 23.4 27.4
python scripts/inspect-media.py evidence/episode.webm
python scripts/inspect-media.py evidence/1080p.mp4
~~~

Gunakan nama file di evidence/radio/output.json bila browser memilih fallback. Artefak staging-static pada workflow Browser integration berisi dist siap dilayani melalui HTTPS pada origin staging. Untuk rollback staging, sajikan kembali build dari 46ded9d di origin tersebut. Gunakan backup portabel sebelum berpindah versi. Publikasi produksi memerlukan persetujuan pemilik. Baseline produksi adalah d4a7879.
