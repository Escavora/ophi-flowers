<div align="center">

# Buket Bunga

Buket bunga interaktif yang seluruhnya dihitung dari rumus. Tidak ada model 3D, tekstur, atau library: bunga, kertas pembungkus, dan seekor kupu-kupu dibangkitkan sebagai awan titik, lalu digambar dengan WebGL2 sebagai mosaik piksel.

</div>

![Buket yang sudah terangkai](docs/preview.png)

Demo langsung: [ophi-flowers.vercel.app](https://ophi-flowers.vercel.app)

Saat halaman dibuka, ratusan ribu titik terbang dari kupu-kupu biru dan menyusun buket dari bawah ke atas. Setelah selesai, buketnya bisa diputar, di-zoom, dan difokuskan ke satu bunga, sementara kupu-kupu terbang mengikuti kursor.

Geser cepat ke kiri atau kanan untuk berganti buket. Nama dan isinya muncul di bagian atas layar, dan buket baru langsung dirakit ulang.

| Buket | Isi | Titik |
| --- | --- | --- |
| Stargazer | Lily 'Stargazer' dan mawar dalam kertas pink | 317.581 |
| Plum Meadow | Tulip ungu, gerbera krem, mawar mini pink, krisan, dan daisy putih dalam kertas abu-abu bening | 224.358 |
| Blush Ruffle | Gerbera, anyelir, mawar krem, lisianthus, dan eukaliptus dalam kertas putih berlipit | 296.743 |
| Midnight Lily | Lily burgundy, kuncup, baby's breath, dan eukaliptus dalam kertas arang dengan pita plum | 185.442 |
| Golden Hour | Mawar taman, helenium, heliopsis, gomphrena, dan daisy dalam kertas kraft bertepi sobek | 170.178 |
| Peony Sun | Peony dan bunga matahari dengan craspedia dan baby's breath dalam kertas linen berpita sage | 229.338 |

Stargazer berasal dari video aslinya. Plum Meadow, Blush Ruffle, Midnight Lily, dan Golden Hour disusun dari satu foto referensi masing-masing: bunga, warna, dan pembungkusnya dicocokkan dengan fotonya, bukan disalin titik demi titik. Peony Sun tidak punya foto, komposisinya rancangan sendiri.

<table>
  <tr>
    <td><img src="docs/plum-meadow.png" alt="Plum Meadow"></td>
    <td><img src="docs/blush-ruffle.png" alt="Blush Ruffle"></td>
  </tr>
  <tr>
    <td><img src="docs/midnight-lily.png" alt="Midnight Lily"></td>
    <td><img src="docs/golden-hour.png" alt="Golden Hour"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><img src="docs/peony-sun.png" alt="Peony Sun" width="50%"></td>
  </tr>
</table>

Repositori ini berisi dua implementasi dari ide yang sama: situs interaktif (JavaScript dan WebGL2) dan skrip Python yang merender hasilnya menjadi video 15 detik.

## Interaksi

| Aksi | Desktop | Layar sentuh |
| --- | --- | --- |
| Memutar buket | Seret (pelan) | Seret satu jari (pelan) |
| Zoom | Scroll | Cubit |
| Ganti buket | Geser cepat ke kiri atau kanan, geser dua jari ke samping di trackpad, panah kiri dan kanan, atau klik titik di atas | Geser cepat ke kiri atau kanan, atau ketuk titik di atas |
| Fokus ke satu bunga | Klik bunga | Ketuk bunga |
| Kembali ke tampilan awal | Klik dua kali, klik area kosong saat sedang fokus, atau tombol Reset kamera | Tombol Reset kamera, atau ketuk area kosong saat sedang fokus |
| Menggerakkan kupu-kupu | Gerakkan kursor | Geser jari |

Geseran yang cepat (di bawah 0,3 detik dan dominan horizontal) dianggap pergantian buket, sedangkan seretan yang lebih lambat memutar buket. Buket berganti secara berputar: setelah yang terakhir kembali ke yang pertama.

Tiga kontrol di bagian bawah layar:

- Rakit ulang memutar ulang animasi perakitan dari awal.
- Putar otomatis menyalakan atau mematikan putaran pelan saat tidak ada interaksi.
- Piksel mengatur ukuran sel mosaik, dari 2 sampai 8 piksel.

![Fokus ke lily](docs/zoom-lily.png)

Mengetuk bunga membawa kamera ke bunga itu, memutarnya menghadap layar, dan menampilkan namanya, misalnya Lily 'Stargazer', Mawar krem, Lily burgundy, atau Kuncup lily. Buket yang sedang tampil juga tersimpan di URL (`#stargazer`, `#plum-meadow`, `#golden-hour`, dan seterusnya), jadi bisa dibagikan langsung.

## Versi personal

Tambahkan `?untuk=Nama` di alamat, misalnya `https://ophi-flowers.vercel.app/?untuk=Nama`, dan situs berubah menjadi hadiah untuk satu orang. Tanpa parameter itu, situsnya tetap galeri biasa.

- Judul di kiri atas dan judul tab menjadi "Untuk Nama".
- Beberapa detik setelah buket terangkai, muncul surat di sisi layar. Tombol Surat di bawah membukanya lagi, dan Esc menutupnya.
- Mengetuk bunga menampilkan satu kalimat pendek di bawah namanya.
- Tombol Musik muncul kalau ada file `assets/lagu.mp3` (sekarang berisi Gymnopédie No. 1 karya Satie, lagu pelan yang diputar berulang). Musik mulai pada ketukan pertama (browser tidak mengizinkan suara otomatis), berhenti saat tab disembunyikan, dan bisa dimatikan dengan tombolnya.

Isi surat dan kalimat tiap bunga ada di `js/messages.js`; `{nama}` diganti dengan nama dari alamat. Namanya hanya ditampilkan sebagai teks, jadi tidak perlu diubah di kode.

Semua isi di repositori ini terlihat publik, termasuk surat dan file lagunya. Untuk pesan yang benar-benar pribadi, jadikan repositori privat atau pasang kata sandi di Vercel.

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

Keenam buket memakai satu kumpulan pembangun bentuk, dengan palet, tata letak, dan pembungkus yang berbeda. Beberapa bunga adalah pendekatan: yang dibangun adalah bentuk dasarnya, bukan spesiesnya.

**Stargazer**

- **Kertas pembungkus.** Kerucut dengan lipatan berbentuk gelombang segitiga (enam sisi), tepi atas bergerigi, pita putih di leher, dan simpul pita.
- **Kubah bunga.** 48 bunga ditata dengan pola Fibonacci pada permukaan setengah bola. Setiap bunga keempat adalah lily, jadi ada 12 lily dan 36 mawar, dengan daun hijau di sela-selanya.
- **Mawar.** 17 kelopak melengkung disusun dengan golden angle. Kelopak luar membuka dan melipat di ujungnya, kelopak dalam tetap rapat.
- **Lily.** Enam kelopak yang naik lalu melengkung ke belakang, lengkap dengan bintik magenta, enam benang sari berkepala sari oranye, dan satu putik.

**Midnight Lily**

- **Lily burgundy.** Pembangun lily yang sama dengan palet anggur gelap, kelopak lebih sempit dan lebih terbuka. Delapan lily disebar pada kubah yang lebih sempit supaya semuanya menghadap ke atas dan depan.
- **Kuncup.** Empat kuncup berbentuk gelendong dengan enam alur kelopak, hijau zaitun di pangkal dan merah anggur di ujung.
- **Baby's breath.** Ranting yang bercabang dua kali dan berujung bunga putih kecil. Hanya tumbuh di celah antar lily supaya wajah bunganya tidak tertutup.
- **Eukaliptus.** Batang melengkung dengan daun bulat berlapis lilin, berpasangan.
- **Kertas arang.** Bukan hitam pekat, karena hitam akan lenyap di latar yang juga hitam. Pita satin plum dibuat lebih mengilap.

**Plum Meadow, Blush Ruffle, Golden Hour, Peony Sun**

- **Daisy.** Satu pembangun untuk semua bunga berkepala bulat: gerbera, krisan daisy, helenium, heliopsis, daisy putih, dan bunga matahari. Jumlah dan lebar kelopak, lengkungan, serta cakram biji berpola spiral Fibonacci diatur lewat opsi. Bunga putih berkelopak lima juga dibuat dari sini.
- **Ruffled.** Kelopak bergelombang yang bertumpuk rapat, untuk anyelir (banyak kelopak kecil) dan peony (kelopak lebih lebar dan lebih longgar).
- **Pom.** Bola kecil berduri, untuk krisan kancing, gomphrena, dan craspedia.
- **Tulip.** Cawan enam kelopak dengan ujung yang menutup, plus batang.
- **Pendekatan.** Lisianthus digambar sebagai mawar hijau pucat, wax flower dan thlaspi memakai pembangun baby's breath dengan warna lain, dan helenium serta heliopsis dibedakan dari daisy hanya lewat palet dan cakram.
- **Pembungkus.** Kertas yang sama mendukung plastik bening (titik dibuang sebagian), tepi sobek pucat, kerutan kraft, dan tepi berlipit, atau pita dimatikan sama sekali.

Tiap buket dibangun dalam kurang dari setengah detik di browser, dengan angka acak yang di-seed per buket sehingga susunannya selalu sama, apa pun yang dibangun sebelumnya. Dua buket terakhir disimpan, jadi kembali ke buket sebelumnya langsung tampil.

### Rendering

- Semua titik sebuah buket dikirim ke GPU sekali (sekitar 24 MB untuk Stargazer) dan tidak diubah lagi tiap frame. Saat berganti buket, buffer buket sebelumnya dibebaskan.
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
  state.js            state bersama (ukuran sel, pointer, buket dan scene aktif)
  dom.js              referensi elemen
  config.js           konstanta dan palet warna
  math.js             helper vektor, warna, angka acak, matriks kamera
  camera.js           orbit, zoom, memilih dan memfokuskan bunga
  controls.js         pointer, wheel, pinch, tombol
  personal.js         mode ?untuk=: judul, surat, catatan bunga, musik
  messages.js         isi surat dan kalimat tiap bunga
  gallery.js          ganti buket: label nama, titik navigasi, membangun dan menukar scene
  view.js             ukuran canvas
  renderer.js         shader dan draw call WebGL2
  butterfly.js        jalur intro, sprite, dan gerak kupu-kupu
  bouquets/
    index.js          daftar buket, urutannya adalah urutan geser
    common.js         tata letak kubah, pengisi bagian dalam, daun sebar
    stargazer.js      tata letak, palet, dan framing satu buket
    plum-meadow.js
    blush-ruffle.js
    midnight-lily.js
    golden-hour.js
    peony-sun.js
  geometry/
    points.js         penyimpanan titik, sheet, tube, ellipsoid
    paper.js          kertas, pita, simpul
    lily.js
    bud.js            kuncup lily
    rose.js
    daisy.js          gerbera, krisan, helenium, bunga matahari
    ruffled.js        anyelir dan peony
    pom.js            krisan kancing, gomphrena, craspedia
    tulip.js
    leaf.js
    gypsophila.js     baby's breath
    eucalyptus.js
    scene.js          mengubah satu buket menjadi buffer GPU beserta data animasinya
docs/                 gambar untuk README
bouquet.py            renderer video dengan Python
```

## Konfigurasi

| Yang diubah | Lokasi | Efek |
| --- | --- | --- |
| `SPACING` | `js/config.js` | Jarak antar titik. Lebih kecil berarti lebih halus dan lebih berat. |
| `DENSITY` | `js/config.js` | Kerapatan tambahan pada kelopak. |
| `DOME_R` | `js/config.js` | Radius kubah bunga. |
| Palet Stargazer | `js/config.js` | Warna kertas, lily, mawar, dan daun. |
| Palet buket lain | `js/bouquets/<nama>.js` | Warna bunga dan kertas buket itu. |
| `nFl` dan `i % 4` | `js/bouquets/stargazer.js` | Jumlah bunga, dan seberapa sering lily muncul. |
| `frame` | tiap file di `js/bouquets/` | Titik yang dilihat kamera dan ukuran dunia yang harus muat di layar. |
| `BF_KEYS` | `js/butterfly.js` | Titik-titik jalur kupu-kupu saat intro. |

## Menambah buket

1. Buat file di `js/bouquets/` yang mengekspor `{ id, name, about, seed, frame, build }`. `build(P, flowers)` mengisi titik ke `P` dan mendaftarkan bunga yang bisa diketuk ke `flowers`.
2. Tambahkan ke daftar `BOUQUETS` di `js/bouquets/index.js`.

Titik navigasi menyesuaikan jumlahnya sendiri dan tersembunyi kalau hanya ada satu buket. Hanya dua buket terakhir yang disimpan di memori, supaya aman di HP. Pembangun bunga dan `buildPaper` menerima palet dan bentuk sendiri, jadi buket baru tidak perlu menyalin pembangunnya. `common.js` berisi tata letak kubah dan pengisi yang dipakai banyak buket. Satu hal yang perlu dijaga: angka acak adalah satu aliran bersama, jadi memanggil `rand()` baru di pembangun bersama akan menggeser semua buket setelahnya. Pembangun baru boleh bebas, tetapi jalur bawaan pembangun lama harus tetap sama.

## Renderer Python

`bouquet.py` membangun buket Stargazer dengan NumPy, menggambarnya dengan z-buffer perangkat lunak ke grid sel beresolusi rendah, dan mengirim frame ke ffmpeg. Hasilnya video 720 x 1280, 15 detik, 30 fps.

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

Musik latar pada versi personal: Gymnopédie No. 1 karya Erik Satie, rekaman piano oleh Robin Alciatore dari [Musopen](https://musopen.org), berstatus domain publik, lewat [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg). Dikonversi ke MP3 dan diberi fade di awal dan akhir supaya putarannya mulus.
