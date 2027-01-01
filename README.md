# AGY Skill Vault

Katalog lokal dan pembaca baca-saja (`read-only`) untuk seluruh file `SKILL.md` Antigravity di Windows. Aplikasi memindai direktori skill `custom`, `plugin`, dan `builtin` secara rekursif, mengelompokkan plugin multi-skill ke dalam Pack Card terpadu, serta menyimpan kurasi pribadi (pin, tag, kategori kustom, catatan) secara terpisah tanpa menyentuh file sumber.

## Fitur Utama

- **Beranda 3 Rak Jujur:** Rak `Sering Dipakai` (berdasarkan pin dan interaksi lokal nyata, dengan cold-start jujur saat 0 riwayat), `Direkomendasikan` (aturan deterministik lokal dengan alasan 1 baris), dan `Jarang / Lama Tidak Dipakai` (ambang default 30 hari, aksi `Buka` dan `Sembunyikan`).
- **Katalog Pack & Drill-Down:** Mengelompokkan plugin multi-skill ke dalam satu Pack Card bertumpuk yang dapat dibuka untuk menelusuri seluruh isinya lengkap dengan pencarian scoped, serta mode `Semua Skill (Datar)` dan opsi pengelompokan suite `custom`.
- **Pencarian Instan (`Ctrl+K`):** Pencarian lokal MiniSearch lintas nama, deskripsi, pack, tag, catatan pribadi, dan ringkasan isi seluruh `SKILL.md`.
- **Reader Drawer `SKILL.md`:** Membaca markdown GFM aman (toggle `Rendered` / `Raw`), melihat perbandingan salinan duplikat (`Identik` / `Berbeda isi`), menelusuri file bundle baca-saja, serta menyalin prompt pemicu, nama, atau path file dalam satu klik.
- **Kurasi Lokal Non-Destruktif:** Pin/favorit, override kategori (9 kategori otomatis + kategori kustom), tag bebas, catatan pribadi, arsip metadata yatim, dan ekspor/impor cadangan JSON.
- **Live Filesystem Watcher:** Memantau perubahan file di ketiga direktori skill secara otomatis dengan debounce dan tombol `Pindai Ulang` manual.

## Stack Terpilih

Aplikasi ini menggunakan arsitektur desktop lokal (Opsi 1):

- **Desktop Runtime:** Electron + TypeScript (`esbuild` CJS bundle untuk main & preload process)
- **Antarmuka:** Vite + React 19 + Tailwind CSS v4 + Radix / Shadcn-style UI primitives + Phosphor Icons
- **Komponen & Gerak:** `SpotlightCard` (border-follow halus tanpa glow), `Motion` (transisi drawer/modal/toast), `Lenis` (gulir halus kanvas utama), dan `GSAP` + `ScrollTrigger` (reveal section tipis dengan `prefers-reduced-motion`)
- **Pencarian, Parser & Watcher:** `MiniSearch`, `yaml` (YAML 1.2 + UTF-8 BOM-safe `plugin.json`), `react-markdown` + `remark-gfm` + `rehype-sanitize`, dan `chokidar`
- **Tipografi Offline:** `@fontsource/oswald`, `@fontsource-variable/mona-sans`, dan `@fontsource/jetbrains-mono` (seluruh font di-bundle lokal)

## Cara Menjalankan

Pastikan Node.js 22+ sudah terpasang di Windows.

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan mode pengembangan (Vite + Electron)
npm run dev

# 3. Jalankan pengujian otomatis (Vitest)
npm test

# 4. Typecheck & build produksi (renderer + electron)
npm run build

# 5. Paketkan aplikasi desktop Windows (folder unpacked)
npm run package:win

# 6. Buat installer Windows
npm run package:installer
```

Catatan: `npm run dev:web` hanya membuka renderer Vite di browser tanpa bridge Electron (`window.agyVault`), sehingga katalog lokal aktif saat dijalankan lewat Electron (`npm run dev` atau hasil build `package:win`).

## Lokasi Data Lokal

Seluruh metadata pribadi aplikasi disimpan terpisah dari direktori skill di:

```text
%APPDATA%\agy-skill-vault\curation.json
```

File tersebut menyimpan pin, kategori kustom, tag, catatan pribadi, riwayat interaksi lokal aplikasi, arsip metadata yatim, dan preferensi tampilan. Penulisan memakai mekanisme atomik (`.tmp` lalu rename).

Direktori sumber skill yang dipindai (read-only):

- `%USERPROFILE%\.gemini\config\skills` (`custom`)
- `%USERPROFILE%\.gemini\config\plugins` (`plugin`)
- `%USERPROFILE%\.gemini\antigravity\builtin\skills` (`builtin`)

## Jaminan Read-Only Guard

- Aplikasi **tidak pernah** membuat, mengubah, memindahkan, mengganti nama, atau menghapus file `SKILL.md`, file bundle, `plugin.json`, maupun `config.json`.
- Pembacaan `config.json` hanya mengambil status `enabled` plugin lewat allowlist dan tidak pernah membaca, menampilkan, atau mengekspor kredensial/token.
- Pratinjau file bundle dibatasi hanya file teks ringan di dalam direktori skill terkait (dilengkapi validasi path anti-traversal) dan tidak pernah mengeksekusi script dari folder `scripts/`.
- Aksi `Buka di Explorer` dan `Buka di Editor` memvalidasi bahwa path tujuan berada di dalam salah satu direktori sumber skill yang diizinkan.
