<div align="center">

# Buket Bunga

Buket bunga interaktif yang seluruhnya dihitung dari rumus. Tidak ada model 3D, tekstur, atau library: lily, mawar, kertas pembungkus, dan seekor kupu-kupu dibangkitkan sebagai awan titik, lalu digambar dengan WebGL2 sebagai mosaik piksel.

</div>

![Buket yang sudah terangkai](docs/preview.png)

Saat halaman dibuka, sekitar 320 ribu titik terbang dari kupu-kupu biru dan menyusun buket dari bawah ke atas. Setelah selesai, buketnya bisa diputar, di-zoom, dan difokuskan ke satu bunga, sementara kupu-kupu terbang mengikuti kursor.

Repositori ini berisi dua implementasi dari ide yang sama: situs interaktif (JavaScript dan WebGL2) dan skrip Python yang merender hasilnya menjadi video 15 detik.

## Interaksi

| Aksi | Desktop | Layar sentuh |
| --- | --- | --- |
| Memutar buket | Seret | Seret satu jari |
| Zoom | Scroll | Cubit |
| Fokus ke satu bunga | Klik bunga | Ketuk bunga |
| Kembali ke tampilan awal | Klik dua kali, klik area kosong saat sedang fokus, atau tombol Reset kamera | Tombol Reset kamera, atau ketuk area kosong saat sedang fokus |
| Menggerakkan kupu-kupu | Gerakkan kursor | Geser jari |

Tiga kontrol di bagian bawah layar:

- Rakit ulang memutar ulang animasi perakitan dari awal.
- Putar otomatis menyalakan atau mematikan putaran pelan saat tidak ada interaksi.
- Piksel mengatur ukuran sel mosaik, dari 2 sampai 8 piksel.

![Fokus ke lily](docs/zoom-lily.png)

Mengetuk bunga membawa kamera ke bunga itu, memutarnya menghadap layar, dan menampilkan namanya: Lily 'Stargazer', Mawar pink debu, Mawar krem, atau Mawar mauve.

## Menjalankan

Kodenya memakai ES modules, sehingga halaman harus dilayani lewat server statis. Membuka `index.html` langsung dengan double-click tidak akan jalan karena browser memblokir modul dari `file://`.

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000`. Alternatif lain: `npx serve .`

Dibutuhkan browser dengan WebGL2 (Chrome, Edge, Firefox, atau Safari 15 ke atas). Tidak ada dependensi yang perlu dipasang.

## Cara kerja

### Geometri

Semua bentuk dibuat dengan permukaan parametrik yang disampel menjadi titik. Tiap titik menyimpan posisi, normal, dan warna.

- **Kertas pembungkus.** Kerucut dengan lipatan berbentuk gelombang segitiga (enam sisi), tepi atas bergerigi, pita putih di leher, dan simpul pita.
- **Kubah bunga.** 48 bunga ditata dengan pola Fibonacci pada permukaan setengah bola. Setiap bunga keempat adalah lily, jadi ada 12 lily dan 36 mawar, dengan daun hijau di sela-selanya.
- **Mawar.** 17 kelopak melengkung disusun dengan golden angle. Kelopak luar membuka dan melipat di ujungnya, kelopak dalam tetap rapat.
- **Lily.** Enam kelopak yang naik lalu melengkung ke belakang, lengkap dengan bintik magenta, enam benang sari berkepala sari oranye, dan satu putik.

Sekitar 324 ribu titik dibangkitkan dalam kurang lebih setengah detik di browser, dengan angka acak yang di-seed sehingga susunan bunganya selalu sama.

### Rendering

- Semua titik dikirim ke GPU sekali (sekitar 23 MB) dan tidak diubah lagi tiap frame.
- Vertex shader mengerjakan animasi perakitan, pencahayaan dua sisi dengan sorotan, dan kilau acak pada permukaan. Waktu muncul tiap titik ditentukan oleh ketinggiannya, sehingga buket terbentuk dari bawah.
- Penentuan titik mana yang terlihat memakai depth test GPU.
- Canvas hanya selebar jumlah sel mosaik, lalu diperbesar dengan `image-rendering: pixelated`. Garis kisi tipis di atasnya adalah gradien CSS.
- Kupu-kupu adalah kumpulan titik kecil yang dihitung ulang di CPU tiap frame: sayap mengepak lebih cepat saat bergerak, badan mengikuti arah terbang. Selama intro ia mengikuti jalur Catmull-Rom, sesudahnya bergerak dengan pegas teredam menuju posisi kursor atau berputar pelan di atas kubah.

## Struktur proyek

```
index.html            kerangka halaman
css/style.css
js/
  main.js             titik masuk dan frame loop
  state.js            state bersama (ukuran sel, pointer, scene)
  dom.js              referensi elemen
  config.js           konstanta dan palet warna
  math.js             helper vektor, warna, angka acak, matriks kamera
  camera.js           orbit, zoom, memilih dan memfokuskan bunga
  controls.js         pointer, wheel, pinch, tombol
  view.js             ukuran canvas
  renderer.js         shader dan draw call WebGL2
  butterfly.js        jalur intro, sprite, dan gerak kupu-kupu
  geometry/
    points.js         penyimpanan titik, sheet, tube, ellipsoid
    paper.js          kertas, pita, simpul
    lily.js
    rose.js
    leaf.js
    scene.js          menyusun kubah bunga dan data animasi
docs/                 gambar untuk README
bouquet.py            renderer video dengan Python
```

## Konfigurasi

| Yang diubah | Lokasi | Efek |
| --- | --- | --- |
| `SPACING` | `js/config.js` | Jarak antar titik. Lebih kecil berarti lebih halus dan lebih berat. |
| `DENSITY` | `js/config.js` | Kerapatan tambahan pada kelopak. |
| `DOME_R` | `js/config.js` | Radius kubah bunga. |
| Palet warna | `js/config.js` | Warna kertas, lily, mawar, dan daun. |
| `nFl` dan `i % 4` | `js/geometry/scene.js` | Jumlah bunga, dan seberapa sering lily muncul. |
| `BF_KEYS` | `js/butterfly.js` | Titik-titik jalur kupu-kupu saat intro. |

## Renderer Python

`bouquet.py` membangun buket yang sama dengan NumPy, menggambarnya dengan z-buffer perangkat lunak ke grid sel beresolusi rendah, dan mengirim frame ke ffmpeg. Hasilnya video 720 x 1280, 15 detik, 30 fps.

Kebutuhan: `numpy`, `Pillow`, `opencv-python`, dan `ffmpeg` di PATH. Diuji dengan Python 3.13.

```bash
python bouquet.py                            # output/bouquet.mp4
python bouquet.py --panel                    # tambah panel kode yang mengetik di bawah buket
python bouquet.py --stills 0.5,3,7,14        # PNG pratinjau ke output/stills/
python bouquet.py --cell 3 --spacing 0.026   # mosaik lebih halus, render lebih lama
```

Opsi lain: `--out`, `--fps`, `--duration`, `--seed`.

## Deploy ke Vercel

Situs ini statis dan tidak punya build step.

1. Import repositori ini ke Vercel.
2. Framework Preset: Other.
3. Kosongkan Build Command dan Output Directory.

`.vercelignore` mengecualikan `output/`, `bouquet.py`, `buket-bunga.mp4`, dan `referensi/` dari unggahan saat deploy lewat CLI.

## Kredit

Gaya visual terinspirasi dari video generative art karya halilcolak.dev. Seluruh kode di repositori ini ditulis ulang dari awal.
