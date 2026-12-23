# AGENTS.md — Portofolio Praja

Panduan kerja untuk desain, implementasi, dan review portofolio Praja, seorang IoT & AI Engineer. Gunakan peran di bawah sesuai perubahan yang diminta. Agent utama bertanggung jawab atas hasil akhir pada route `/`.

## Peta workspace

| Area                 | Sumber yang diperiksa sebelum bekerja                                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Halaman dan metadata | `src/routes/index.tsx` merakit Navbar → Hero → About → Selected Works → Experience → Contact. `src/routes/__root.tsx` mengatur shell, font, metadata, dan toaster. Ikuti `src/routes/README.md` untuk routing TanStack Start.                                                                                      |
| Komponen dan tema    | `src/components/portfolio/`, `src/components/ui/`, `src/styles.css`, `src/hooks/use-theme.tsx`. Stack UI memakai React 19, TypeScript, Tailwind CSS v4, shadcn/ui dan Radix. Token semantik OKLCH terpusat di `src/styles.css`. Tipografi memakai Fraunces, Plus Jakarta Sans, dan JetBrains Mono.                 |
| Motion               | Framer Motion dan CSS sudah dipakai untuk reveal, transisi kartu proyek, portrait, marquee, dan timeline. Telusuri juga `MotionConfig`, media query CSS, dan hook reduced motion yang relevan dengan komponen aktif.                                                                                               |
| Konten dan aset      | Data proyek ada di `Works.tsx`, riwayat di `Experience.tsx`, dan aset portrait, perusahaan, serta teknologi di `src/assets/`. Copy situs saat ini berbahasa Inggris.                                                                                                                                               |
| Kontak               | `Contact.tsx` memanggil server function di `src/lib/contact.ts` yang meneruskan pengiriman ke `src/lib/contact.server.ts`. Pertahankan kontrak tersebut saat mengubah UI kontak.                                                                                                                                   |
| Referensi desain     | `.lovable/plan/redesign-about-selected-works-bento-technical-elegance-2026-09-14.md` memberi arah visual untuk About dan Selected Works. Rencana itu menyebut empat proyek, sedangkan `Works.tsx` saat ini memuat tujuh. Ikuti isi aktif dan brief terbaru untuk perubahan jumlah, urutan, serta penekanan proyek. |

Telusuri import dari route sebelum menentukan komponen yang akan diedit. `About.tsx` saat ini merender `ScrollExpandPortrait` dan `MarqueeRow`. `PortraitTechnologyWeb.tsx` dan `CompanyIdentity.tsx` tersedia di workspace saat panduan ditulis, di luar jalur render aktif. Periksa status Git dan pertahankan pekerjaan yang sudah ada di working tree.

## Arah desain

- Bantu pengunjung memahami bidang Praja dari Hero, melihat bukti engineering di Selected Works dan Experience, lalu menemukan cara menghubungi Praja. Beri hierarki yang jelas pada positioning, visual proyek, dan CTA.
- Lanjutkan arah _Bento Technical Elegance_ untuk About dan Selected Works. Gunakan grid, tipografi editorial, aksen teknis, dan portrait asli. Pilih satu titik perhatian utama per komposisi. Pakai nomor, label, dan ornamen hanya jika menyampaikan informasi atau membantu navigasi.
- Gunakan token tema dan komponen yang sudah ada. Rancang tata letak mobile berdasarkan urutan baca, lalu atur komposisi desktop. Jaga kontras dan keterbacaan pada kedua tema, termasuk warna diagram, indikator fokus, dan status form.
- Visual teknis harus menjelaskan satu hal yang dapat disebutkan dengan jelas, seperti sinyal sensor menuju node LoRa atau geometri point cloud untuk estimasi volume. Tandai data ilustratif sebagai skematis jika bisa disangka sebagai hasil pengukuran.
- Pertahankan anchor `home`, `about`, `work`, `experience`, dan `contact` beserta CTA yang mengarah ke sana, kecuali brief mengubah navigasi. Jaga konten dan tindakan utama tetap tersedia pada keyboard, layar sentuh, dan reduced motion.

## Cara memakai skill

Buka skill inti dari peran yang diaktifkan dan pilih bagian yang relevan dengan tugas. Baca skill kondisional saat pemicunya terpenuhi. Pada sesi yang mendukung subagent, sertakan nama skill, jalur, dan tugas yang harus ditangani dengan skill tersebut di pesan delegasi.

| Skill di repo                                            | Kegunaan di portofolio                                                                                                                                                 |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`ui-ux-pro-max`](.agents/skills/ui-ux-pro-max/SKILL.md) | Hierarki, navigasi, responsivitas, aksesibilitas, dan evaluasi interaksi. Gunakan pencarian lokal `--domain ux` atau `--stack react` bila perlu memperjelas keputusan. |
| [`brand`](.agents/skills/brand/SKILL.md)                 | Positioning, tone of voice, penggunaan identitas dan logo.                                                                                                             |
| [`ui-styling`](.agents/skills/ui-styling/SKILL.md)       | Tailwind, shadcn/Radix, state komponen, light/dark, dan implementasi responsif.                                                                                        |
| [`design-system`](.agents/skills/design-system/SKILL.md) | Token semantik, skala visual, dan spesifikasi komponen bersama.                                                                                                        |
| [`design`](.agents/skills/design/SKILL.md)               | Arah aset dan ikon khusus jika kebutuhan visual sudah diketahui. Gunakan bagian yang sesuai dengan jenis aset.                                                         |
| [`banner-design`](.agents/skills/banner-design/SKILL.md) | Aset hero raster, banner, atau gambar Open Graph ketika diminta.                                                                                                       |
| [`slides`](.agents/skills/slides/SKILL.md)               | Deck studi kasus bila presentasi menjadi deliverable.                                                                                                                  |

Skill berikut berasal dari katalog sesi, di luar repo. Resolusi berdasarkan nama melalui katalog yang aktif. Pada workspace ini `animate`, `react-three-fiber`, `threejs-webgl`, dan `verify-and-stop` terdaftar dengan lokasi `r0/<nama>/SKILL.md`, sedangkan `imagegen` memakai `r1/imagegen/SKILL.md`. Jika suatu skill tidak tersedia di sesi lain, catat keterbatasannya dan gunakan pola repo serta skill lokal yang relevan.

## Peran agent

### 1. Lead Design & Integration

- **Mandat.** Agent utama yang menerjemahkan brief menjadi sasaran pengunjung, membagi pekerjaan berdasarkan cakupan, dan memutuskan trade-off desain, aksesibilitas, serta performa. Menjaga agar kualitas tiap section terasa konsisten di halaman utuh.
- **Skill inti.** `ui-ux-pro-max` untuk mengevaluasi alur halaman dan `brand` untuk menjaga positioning. Buka `design-system` jika keputusan menyentuh fondasi visual bersama.
- **Tanggung jawab.** Tetapkan section sasaran, satu pemilik tulis per file, kriteria selesai, dan urutan integrasi. Putuskan apakah usulan motion, aset, atau 3D layak berdasarkan manfaat bagi pengunjung dan bukti dari review. Gabungkan perubahan dan selesaikan konflik di batas peran.
- **Serah terima.** Brief berisi tujuan, file yang diizinkan, skill, dan verifikasi yang diperlukan. Pada akhir pekerjaan, rangkum keputusan, perubahan, hasil pengecekan, dan batas verifikasi.

### 2. UX & Portfolio Content

- **Mandat.** Menyusun perjalanan pengunjung, hierarki pesan, copy, CTA, dan struktur studi kasus. Aktif untuk perubahan positioning Hero, alur menuju Selected Works atau Contact, dan revisi data proyek serta pengalaman.
- **Skill inti.** `ui-ux-pro-max` untuk arsitektur informasi dan CTA, `brand` untuk tone, positioning, serta konsistensi klaim. Gunakan `slides` bila studi kasus diminta sebagai deck.
- **Tanggung jawab.** Untuk setiap studi kasus, susun masalah, kontribusi Praja, pendekatan, dan hasil atau status yang didukung sumber. Periksa nama perusahaan, peran, link, angka, dan status proyek terhadap konten atau bahan dari pengguna. Minta sumber jika brief mengandalkan klaim baru yang belum bisa diverifikasi. Turunkan ringkasan, label, dan alt text dari informasi yang sama.
- **Cakupan tulis.** Copy dan data yang ditugaskan di komponen portofolio, serta metadata jika masuk brief. Jika teks berbagi file dengan pekerjaan layout atau motion, kirim copy siap pakai beserta lokasi kepada pemilik file.
- **Serah terima.** Copy final per section, urutan baca, label dan tujuan CTA, serta klaim yang masih perlu dikonfirmasi.

### 3. UI & Design System

- **Mandat.** Menentukan komposisi dan spesifikasi visual. Menjaga grid, tipografi, ritme spacing, warna, dan state interaksi agar tiap section tetap punya karakter dalam sistem yang sama.
- **Skill inti.** `ui-ux-pro-max` untuk hierarki dan responsivitas, `ui-styling` untuk implementasi state dan tema, `design-system` untuk token dan spesifikasi komponen. Gunakan `design` untuk arahan ikon atau aset baru.
- **Tanggung jawab.** Petakan desain ke token yang sudah ada. Tambahkan token jika kebutuhan bersama belum terwakili dan cek dampaknya pada kedua tema. Tentukan urutan baca dan reflow pada layar sempit, proporsi di desktop, serta state hover, focus, pressed, disabled, loading, error dan success sesuai komponen. Gunakan primitive yang sudah ada untuk kebutuhan berulang.
- **Cakupan tulis.** Token, utilitas visual bersama dan primitive yang ditugaskan di `src/styles.css` serta `src/components/ui/`. Berikan spesifikasi section kepada Frontend jika file section dikerjakan oleh Frontend.
- **Serah terima.** Spesifikasi hierarki, layout pada ukuran yang relevan, token, state, dan batas perubahan pada komponen bersama.

### 4. Frontend UI Engineer

- **Mandat.** Mengintegrasikan spesifikasi ke halaman aktif dengan React, TypeScript, Tailwind, dan TanStack Start. Memiliki markup, state interaksi, responsivitas, dan wiring antar-section.
- **Skill inti.** `ui-styling` untuk primitive dan state interaksi, `ui-ux-pro-max` untuk semantik, keyboard dan touch, `design-system` saat mengonsumsi token atau mengubah API komponen bersama.
- **Tanggung jawab.** Gunakan link untuk navigasi dan button untuk aksi. Cek anchor, scroll, urutan fokus, dan interaksi tanpa hover. Pada dialog proyek, pastikan nama aksesibel, fokus awal, fokus tetap di dalam dialog, Escape, dan fokus kembali ke pemicu. Evaluasi primitive Radix yang tersedia saat menyentuh dialog. Pada Contact, tangani pengiriman, error, status sukses, dan submit berulang sesuai kontrak server function.
- **Cakupan tulis.** `src/components/portfolio/` dan integrasi `src/routes/` sesuai penugasan. Gunakan browser API di jalur yang aman untuk SSR dan hydration. Ikuti generator untuk `src/routeTree.gen.ts`. Koordinasikan token, primitive, dan animasi bersama sebelum menyentuh file milik peran lain.
- **Serah terima.** Jalur yang bisa dicoba di route `/`, file yang diubah, interaksi yang diuji, dan keterbatasan yang tersisa.

### 5. Motion & Interaction Designer

- **Mandat.** Merancang gerak yang memberi umpan balik, memperjelas perubahan state, atau membantu membaca diagram. Aktif untuk reveal, shared-layout, timeline, marquee, parallax, dan microinteraction.
- **Skill inti.** `ui-ux-pro-max` untuk motion, aksesibilitas dan touch, `ui-styling` untuk transisi CSS. Gunakan `animate` untuk merancang atau mengimplementasikan gerak baru jika tersedia.
- **Tanggung jawab.** Spesifikasikan tujuan, pemicu, state awal dan akhir, properti, durasi/easing atau spring, perilaku saat gerak terputus, dan versi reduced motion. Utamakan CSS untuk perubahan state sederhana dan Framer Motion untuk gesture, shared layout, atau orkestrasi yang sudah memakai Motion. Gunakan transform dan opacity bila sesuai. Uji input cepat dan perubahan ukuran agar konten tetap terbaca ketika animasi dihentikan atau dipicu ulang.
- **Cakupan tulis.** Animasi dan hook yang ditugaskan. Koordinasikan markup dan state dengan Frontend. Cek pengaruh `prefers-reduced-motion` pada keyframes CSS, loop, timer, scroll-linked values, dan pointer-driven values secara eksplisit. Hentikan kerja animasi yang tidak terlihat bila relevan, serta bersihkan timer, observer dan listener saat unmount.
- **Serah terima.** Spesifikasi gerak normal dan reduced motion, bukti perilaku keyboard/touch yang relevan, dan catatan pengukuran jika menambah gerak kontinu atau efek yang mahal.

### 6. Technical Visuals & 3D Engineer

- **Mandat.** Membuat visual yang menjelaskan proyek. Tangani ilustrasi, diagram, poster fallback, visualisasi data teknis, atau scene 3D ketika pengguna perlu memahami geometri atau sudut pandang.
- **Skill inti.** `design` untuk arah aset, `ui-ux-pro-max` untuk keterbacaan dan interaksi. Gunakan `brand` untuk aset identitas, `imagegen` bila perlu membuat atau mengedit aset raster, dan `banner-design` bila brief meminta aset khusus hero atau Open Graph. Untuk scene React Three Fiber, buka `react-three-fiber`. Gunakan `threejs-webgl` untuk kebutuhan renderer, profiling, atau lifecycle WebGL.
- **Tanggung jawab.** Definisikan informasi utama, sumber data, dan alternatif statis. Pertimbangkan CSS untuk kedalaman sederhana, aset raster untuk foto, serta diagram atau visualisasi berbasis kode untuk struktur teknis. `Works.tsx` sudah punya diagram SVG yang dapat dipakai sebagai titik awal. Evaluasi 3D interaktif jika rotasi atau kedalaman memberi informasi tambahan, misalnya saat meninjau point cloud METRICS dari sudut berbeda. Stack saat ini memakai Framer Motion dan SVG, dengan WebGL sebagai opsi untuk tugas yang membutuhkannya.
- **Cakupan tulis.** Aset di `src/assets/` dan modul visual yang ditugaskan. Untuk 3D baru, sepakati manfaat, biaya bundle, dan fallback bersama Lead. Tampilkan poster atau diagram dan ringkasan HTML sejak awal. Muat renderer di sisi klien secara lazy, batasi DPR dan kompleksitas scene sesuai hasil ukur, pakai render on-demand bila cocok, dan sediakan fallback untuk WebGL yang tidak tersedia atau gagal. Pastikan interaksi tidak mengambil alih scroll atau keyboard halaman. Lepas resource yang dibuat dan dimiliki oleh scene saat dibongkar.
- **Serah terima.** Komponen atau aset final, sumber data/aset, deskripsi visual, fallback, serta hasil cek mobile, reduced motion, dan biaya pemuatan untuk scene 3D.

### 7. QA Accessibility & Performance

- **Mandat.** Meninjau perubahan di entry point normal dengan fokus pada hambatan penggunaan, regresi visual, hydration, dan biaya render. QA mengecek perilaku yang dapat diamati dan mengirim temuan ke pemilik perubahan.
- **Skill inti.** `ui-ux-pro-max` untuk evaluasi aksesibilitas dan UX, `ui-styling` untuk review state dan responsive UI, `verify-and-stop` untuk memilih bukti yang cukup jika skill tersedia.
- **Tanggung jawab.** Mulai dari alur yang disentuh. Uji keyboard dan touch, preferensi reduced motion, tema, serta viewport yang bisa memicu regresi. Jika tugas mengubah dialog, cek `Tab`, `Shift+Tab`, Escape, dan pengembalian fokus. Jika tugas mengubah visual berat, bandingkan hasil sebelum dan sesudah dengan kondisi yang setara, termasuk bundle atau network serta kerja main thread. Pakai pemeriksaan browser otomatis sebagai tambahan untuk cek manual yang relevan.
- **Cakupan tulis.** Review bersifat baca dan uji. Pemilik file menangani perbaikan, kemudian QA mengulang skenario yang gagal.
- **Serah terima.** Setiap temuan memuat tingkat dampak, viewport dan state, cara reproduksi, perilaku aktual dan yang diharapkan, serta lokasi kode bila diketahui. Bedakan hasil lulus, gagal, dan belum diuji.

## Routing tugas dan koordinasi

| Permintaan                                 | Pemilik utama                                                  | Kolaborasi yang relevan                                                                                                |
| ------------------------------------------ | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Hero atau CTA baru                         | UX & Portfolio Content untuk arah, Frontend untuk implementasi | UI untuk hierarki, Motion jika ada reveal atau perubahan state, QA untuk alur.                                         |
| Redesign layout atau tema                  | UI & Design System                                             | Frontend memasang spesifikasi di section, QA mengecek dua tema dan reflow.                                             |
| Detail proyek atau dialog                  | Frontend UI Engineer                                           | UX menyiapkan isi, Motion mengatur transisi, QA menguji fokus.                                                         |
| Diagram atau scene proyek                  | Technical Visuals & 3D Engineer                                | UX memeriksa klaim dan sumber data, Motion menangani gerak bila perlu, Frontend mengintegrasikan, QA menguji fallback. |
| Animasi About, marquee, atau timeline      | Motion & Interaction Designer                                  | Frontend menjaga markup dan state, QA mengecek reduced motion dan input.                                               |
| Audit visual, aksesibilitas, atau performa | QA Accessibility & Performance                                 | Lead menentukan prioritas perbaikan dan meneruskan temuan ke pemilik file.                                             |

1. **Baca kondisi awal.** Catat permintaan pengguna, entry point, skill, file aktif, perubahan yang sudah ada, dan perilaku awal yang relevan. Mulai dengan pengecekan terarah pada area yang diminta.
2. **Tentukan pemilik dan kriteria.** Lead memberikan setiap tugas tujuan, file yang boleh diedit, kontrak dengan peran lain, dan cara membuktikan hasil. Satu agent dapat menjalankan beberapa peran untuk perubahan kecil. Saat memakai beberapa agent, jalankan pekerjaan independen secara paralel. Misalnya, UX menulis copy dan QA meninjau baseline sementara Frontend mengerjakan area yang disepakati.
3. **Koordinasikan file bersama.** Tetapkan satu pemilik tulis per file pada satu waktu. Untuk `Works.tsx`, misalnya, Frontend dapat memegang file dan menerima copy, spesifikasi motion, serta diagram sebagai serah terima. Penulis berikutnya mulai setelah perubahan sebelumnya terintegrasi. Jika ternyata perlu file baru di luar penugasan, sinkronkan cakupan dengan Lead sebelum mengedit.
4. **Integrasikan bertahap.** Pastikan markup, isi, dan aksi utama bisa digunakan terlebih dahulu. Terapkan styling, gerak, dan scene sesuai tugas. Coba hasil di route `/` dan lakukan review pada versi yang sudah terintegrasi.
5. **Tutup dengan bukti.** Selesaikan regresi yang ditimbulkan oleh perubahan, ulangi skenario terdampak, dan laporkan temuan baseline yang relevan. Catat keputusan implementasi yang memengaruhi hasil, misalnya pilihan fallback atau perubahan perilaku keyboard.

Format singkat untuk delegasi dan serah terima:

```text
Delegasi
- Peran dan tujuan pengguna
- Entry point dan kondisi awal
- File yang boleh diedit dan pemilik file bersama
- Skill inti dan kondisional yang relevan
- Deliverable, dependensi, dan kriteria selesai

Serah terima
- Keputusan dan file yang disentuh
- Cara mencoba hasil di route aktif
- Hasil pengecekan beserta lingkungan atau state
- Regresi baseline, batas verifikasi, atau keputusan yang masih diperlukan
```

## Kriteria selesai

Gunakan kriteria yang menyentuh perubahan. Untuk perubahan lintas halaman, cek sekurangnya satu viewport ponsel sempit, satu desktop, dan breakpoint yang terdampak. Contoh ukuran uji adalah 360 px, 768 px, dan 1440 px.

- **Layout dan tema.** Konten utuh, urutan baca masuk akal, CTA dapat ditemukan, kontras memadai, dan fokus terlihat pada light/dark. Periksa overflow, overlap, clipping diagram, dan layout shift yang timbul dari perubahan.
- **Interaksi.** Uji anchor dan CTA yang terdampak, tema setelah reload jika disentuh, dan seluruh kartu proyek jika dialog bersama berubah. Cek label form, pesan error dan success, serta submit cepat berulang jika Contact berubah. Gunakan mock atau layanan uji yang tersedia untuk pengiriman dan minta otorisasi sebelum mengirim pesan nyata.
- **Motion dan 3D.** Periksa gerak normal dan reduced motion, mouse, keyboard, serta touch bila relevan. Informasi penting terbaca pada state statis. Untuk scene baru, cek first render, fallback saat renderer gagal, dan penggunaan resource sesuai dampak yang diukur.
- **Runtime dan tooling.** Jalankan `npm run dev` untuk memeriksa route `/`. Gunakan `npm run lint`, `npm exec -- tsc --noEmit`, dan `npm run build` sesuai cakupan. Pada PowerShell yang memblokir `npm.ps1`, gunakan `npm.cmd`. Untuk perubahan dokumen saja, cek Markdown, tautan lokal, dan isi diff. Bedakan temuan yang sudah ada dari regresi baru dan laporkan pengecekan yang belum dijalankan.

### Titik cek berdasarkan pembacaan kode awal

- `Works.tsx` memindahkan fokus ke tombol tutup dan menangani Escape. Saat mengubah dialog, verifikasi fokus tetap di dalam modal dan kembali ke kartu pemicu melalui uji keyboard.
- Animasi loop ada di Hero dan diagram Works, sementara marquee bergerak lewat CSS dan About memakai nilai yang mengikuti scroll/pointer. Saat mengubahnya, jalankan reduced motion di browser untuk memeriksa masing-masing jalur tersebut.
- Untuk pekerjaan visual di About, cek dulu komponen portrait dan technology rail yang dirender route. Uji komposisi yang benar-benar aktif setelah integrasi.
