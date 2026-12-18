# Buket Bunga

Buket bunga interaktif (lily dan mawar dalam kertas pembungkus, plus kupu-kupu) yang digambar sebagai
mosaik titik dengan WebGL2. Semua bentuknya dihitung dari rumus, tanpa model 3D, gambar, atau library.

## Menjalankan

Kodenya memakai ES modules, jadi perlu server statis (tidak bisa dibuka dengan double-click):

```bash
python -m http.server 8000     # lalu buka http://localhost:8000
# atau
npx serve .
```

## Struktur

```
index.html            kerangka halaman
css/style.css
js/
  main.js             entry point dan frame loop
  state.js            state bersama (ukuran sel, pointer, scene, ...)
  dom.js              referensi elemen
  config.js           konstanta dan palet warna
  math.js             helper vektor, warna, random, matriks kamera
  camera.js           orbit, zoom, pilih dan fokus bunga
  controls.js         pointer, wheel, pinch, tombol
  view.js             ukuran canvas
  renderer.js         shader dan draw call WebGL2
  butterfly.js        jalur intro, sprite, dan gerak kupu-kupu
  geometry/
    points.js         penyimpanan titik, sheet, tube, ellipsoid
    paper.js          kertas, pita, bow
    lily.js  rose.js  leaf.js
    scene.js          menyusun kubah bunga dan data animasi
bouquet.py            versi Python yang merender video (referensi, tidak dipakai web)
```

## Deploy ke Vercel

Situs statis, tidak ada build step.

- Framework Preset: **Other**
- Build Command: kosong
- Output Directory: kosong (root folder ini)

`.vercelignore` sudah mengecualikan `output/` (video), `bouquet.py`, `buket-bunga.mp4`, dan `referensi/`.

## Yang bisa diubah

- Warna: `js/config.js`
- Kerapatan titik: `SPACING` dan `DENSITY` di `js/config.js` (lebih kecil / lebih besar = lebih halus tapi lebih berat)
- Jumlah dan jenis bunga: `js/geometry/scene.js`
- Jalur kupu-kupu saat intro: `BF_KEYS` di `js/butterfly.js`
