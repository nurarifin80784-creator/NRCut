# 🎬 NRcut - Web Video Editor

**NRcut** adalah aplikasi editor video berbasis web (terinspirasi dari CapCut) yang berjalan langsung di browser menggunakan **HTML, CSS, JavaScript**, dan **ffmpeg.wasm**. Dilengkapi dengan **Admin Panel** untuk kustomisasi nama aplikasi, logo, dan tema warna.

---

## ✨ Fitur Utama

### Editor Video
- **Impor Video Lokal:** Mendukung format MP4 dan WebM (diproses langsung di browser, cepat & aman).
- **Filter & Color Grading:** Atur *Brightness*, *Contrast*, *Saturation*, *Grayscale*, dan *Blur* secara *real-time*.
- **Teks Overlay:** Tambahkan teks di atas video dengan pilihan warna dan ukuran font (tampilan preview).
- **Kontrol Kecepatan & Audio:** *Slow-motion* (0.5x) hingga *fast-forward* (2.0x), pengaturan volume, dan tombol *Mute*.
- **Trim (Potong Durasi):** Tentukan titik mulai (*start*) dan selesai (*end*) video.
- **Render & Download MP4:** Ekspor video asli ke format `.mp4` menggunakan **ffmpeg.wasm** (*single-thread UMD*).

### Admin Panel (Branding)
- **Login Password:** Dilindungi sistem autentikasi password (`sessionStorage`).
  - **Password default:** `admin123`
- **Ubah Nama Aplikasi:** Ganti nama *NRcut* sesuai kebutuhan.
- **Ubah Logo:** Unggah file gambar (PNG/JPG) atau gunakan link URL.
- **Ubah Tema Warna:** Pilih warna aksen utama antarmuka.
- **Ganti Password Admin:** Dapat diubah langsung dari dalam panel.
- Semua pengaturan admin tersimpan di `localStorage` browser.

---

## 📂 Struktur Proyek

```text
NRcut/
├── .github/
│   └── workflows/
│       └── deploy.yml   # Auto-deploy ke GitHub Pages
├── index.html           # Struktur utama & modal
├── style.css            # Desain antarmuka (dark theme)
├── app.js               # Logika editor, ffmpeg.wasm & admin panel
└── README.md            # Dokumentasi proyek
