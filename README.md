<div align="center">
  <img src="assets/logo.png" alt="Logo AGY Skill Vault" width="84" />
  <h1>AGY Skill Vault</h1>
  <p>
    Katalog desktop Windows baca-saja (<code>read-only</code>) untuk memindai, mengelompokkan,
    dan membaca seluruh file <code>SKILL.md</code> lokal Antigravity secara cepat.
  </p>

  <p>
    <a href="https://siryubiii.github.io/agy-skill-vault/">
      <img src="https://img.shields.io/badge/Unduh-siryubiii.github.io-22C55E?style=flat-square&labelColor=0F172A" alt="Situs Unduhan" />
    </a>
    <a href="https://github.com/SirYubiii/agy-skill-vault/releases/latest">
      <img src="https://img.shields.io/github/v/release/SirYubiii/agy-skill-vault?style=flat-square&color=22C55E&labelColor=0F172A" alt="Rilis GitHub Terbaru" />
    </a>
    <img src="https://img.shields.io/badge/Platform-Windows%20x64-0F172A?style=flat-square&labelColor=162032" alt="Platform Windows x64" />
    <img src="https://img.shields.io/badge/Stack-Tauri%20v2%20%C2%B7%20Rust%20%C2%B7%20React%2019-162032?style=flat-square&labelColor=0F172A" alt="Stack Teknologi" />
  </p>

  <p>
    <a href="https://siryubiii.github.io/agy-skill-vault/"><strong>Unduh Installer Windows</strong></a>
    &nbsp;|&nbsp;
    <a href="https://github.com/SirYubiii/agy-skill-vault/releases/latest">GitHub Releases</a>
    &nbsp;|&nbsp;
    <a href="docs/PRD.md">Dokumentasi PRD</a>
  </p>

  <img src="assets/screenshots/beranda.png" alt="Tampilan Beranda AGY Skill Vault pada 1440x900" width="100%" />
</div>

<br />

## Tampilan Aplikasi

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/screenshots/katalog-pack.png" alt="Katalog Pack terpadu dengan badge mirror dan filter" width="100%" />
      <p><strong>Katalog Pack (Grup Terpadu)</strong><br />Plugin multi-skill tampil sebagai kartu bertumpuk lengkap dengan logo, jumlah skill, badge mirror (<code>+10</code>, <code>+18</code>), filter sumber, kategori, dan switch <code>Tampilkan mirror</code>.</p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/screenshots/pack-drilldown.png" alt="Halaman Pack Drill-Down Superpowers" width="100%" />
      <p><strong>Pack Drill-Down</strong><br />Klik pack seperti <code>superpowers</code> untuk menelusuri seluruh isinya dengan breadcrumb kembali, pencarian scoped, filter kategori internal, serta tampilan Grid atau Daftar.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="assets/screenshots/reader-drawer.png" alt="Reader Drawer SKILL.md systematic-debugging" width="100%" />
      <p><strong>Pembaca SKILL.md &amp; Kurasi Lokal</strong><br />Slide-over drawer 3 tab (<code>Dokumen</code>, <code>File Bundle</code>, <code>Kurasi &amp; Catatan</code>) dengan render markdown GFM aman, toggle <code>Raw</code>, tombol salin prompt pemicu, pin, tag, dan catatan pribadi.</p>
    </td>
    <td width="50%" valign="top">
      <img src="assets/screenshots/command-search.png" alt="Modal pencarian instan Ctrl+K" width="100%" />
      <p><strong>Pencarian Instan (<code>Ctrl+K</code>)</strong><br />Modal MiniSearch lokal lintas nama, nama folder, kategori, deskripsi, tag, catatan pribadi, dan isi <code>SKILL.md</code> lengkap dengan indikator lokasi kecocokan dan aksi <code>Buka Pack</code>.</p>
    </td>
  </tr>
</table>

<details>
  <summary><strong>Lihat Mode Split-Screen (768px)</strong></summary>
  <br />
  <div align="center">
    <img src="assets/screenshots/split-screen.png" alt="Tampilan Split-Screen 768x900 AGY Skill Vault" width="520" />
    <p>Dirancang agar nyaman ditempatkan di samping IDE pada lebar <code>768px</code>: sidebar berpindah ke tombol menu off-canvas, kartu tersusun 2 kolom, tanpa scroll horizontal.</p>
  </div>
</details>

## Fitur Utama

- **Beranda 3 Rak:** Rak `Sering Dipakai` (berdasarkan pin dan interaksi lokal nyata, dengan tampilan cold-start jujur saat belum ada riwayat), `Direkomendasikan` (aturan deterministik lokal dengan alasan 1 baris), serta `Jarang / Lama Tidak Dipakai` dengan pilihan ambang hari dan aksi `Buka` / `Sembunyikan`.
- **Unified Pack Grouping:** Plugin multi-skill dikelompokkan dalam satu Pack Card bertumpuk yang dapat dibuka ke Pack Drill-Down, berdampingan dengan mode `Semua Skill` (datar) dan opsi pengelompokan suite `custom`.
- **Live Auto-Update via Rust Watcher (`notify`):** Memantau ketiga direktori skill lokal secara otomatis dengan debounce saat ada skill baru, perubahan, atau penghapusan, plus tombol `Pindai Ulang` manual.
- **Reader Drawer 3 Tab:**
  - `Dokumen`: Markdown GFM aman (toggle `Rendered` / `Raw`), blok kode siap salin, frontmatter lengkap, serta perbandingan salinan duplikat (`Identik` / `Berbeda isi`).
  - `File Bundle`: Pohon file baca-saja untuk menelusuri isi teks ringan di dalam folder skill tanpa mengeksekusi script.
  - `Kurasi & Catatan`: Pin/favorit, override kategori (9 kategori otomatis + kategori kustom), tag bebas, dan catatan pribadi.
- **Kurasi Non-Destruktif + Backup JSON:** Seluruh metadata pribadi disimpan terpisah dari folder skill, mendukung arsip `Metadata Yatim` jika file sumber dihapus, serta ekspor/impor cadangan JSON.
- **Read-Only Guard &amp; 100% Offline:** Tidak pernah memodifikasi file sumber `SKILL.md`, membundel seluruh font lokal, berjalan tanpa akun atau server eksternal, dan tidak membaca kredensial/token.

## Unduh &amp; Instalasi Cepat

1. Unduh installer Windows x64 terbaru (`AGY Skill Vault_*_x64-setup.exe`) melalui **[siryubiii.github.io/agy-skill-vault](https://siryubiii.github.io/agy-skill-vault/)** (dilengkapi detail ukuran, tanggal build, dan checksum SHA-256) atau langsung dari **[GitHub Releases](https://github.com/SirYubiii/agy-skill-vault/releases/latest)**. Installer berbasis Tauri v2 + WebView2 bawaan Windows sehingga jauh lebih ringan (~5 hingga 10 MB).
2. Jalankan file installer. Jika **Windows SmartScreen** muncul karena aplikasi belum memakai sertifikat penandatanganan berbayar, klik **More info** lalu **Run anyway**.
3. Buka **AGY Skill Vault**. Aplikasi langsung memindai ketiga direktori skill global Antigravity secara otomatis.

## Direktori yang Dipantau &amp; Arsitektur

```mermaid
flowchart LR
  subgraph Roots["Direktori Lokal Antigravity (Read-Only)"]
    R1["custom<br/>~/.gemini/config/skills"]
    R2["plugin<br/>~/.gemini/config/plugins"]
    R3["builtin<br/>~/.gemini/antigravity/builtin/skills"]
  end

  subgraph Backend["Tauri v2 Rust Backend"]
    Scan["Read-Only Scanner<br/>(serde_yaml + plugin.json)"]
    Watch["notify Watcher<br/>(Debounce Live Update)"]
    Store["Atomic Curation Store<br/>(%APPDATA%/agy-skill-vault/curation.json)"]
  end

  IPC["Tauri v2 IPC Bridge<br/>(src/lib/vaultBridge.ts)"]
  UI["React 19 WebView2 UI<br/>(MiniSearch + Reader Drawer)"]

  R1 --> Scan
  R2 --> Scan
  R3 --> Scan
  R1 --> Watch
  R2 --> Watch
  R3 --> Watch
  Watch --> Scan
  Scan --> IPC
  Store --> IPC
  IPC --> UI
```

| Sumber | Path Lokal Windows | Keterangan |
| --- | --- | --- |
| `custom` | `%USERPROFILE%\.gemini\config\skills` | Skill kustom pengguna (standalone atau suite). |
| `plugin` | `%USERPROFILE%\.gemini\config\plugins` | Plugin terpasang (dikelompokkan per Pack + status `enabled` allowlist). |
| `builtin` | `%USERPROFILE%\.gemini\antigravity\builtin\skills` | Skill bawaan sistem Antigravity. |

## Pintasan Keyboard

| Pintasan | Aksi |
| --- | --- |
| `Ctrl+K` | Membuka modal pencarian instan lintas seluruh skill, pack, tag, dan catatan. |
| `/` | Membuka pencarian instan saat fokus tidak berada di kolom input. |
| `↑` / `↓` | Berpindah hasil pada modal pencarian. |
| `Enter` | Membuka skill terpilih di Reader Drawer. |
| `Esc` | Menutup modal pencarian atau Reader Drawer aktif. |
| `Tab` | Berpindah fokus antar kontrol interaktif dengan indikator fokus kontras tinggi. |

## Menjalankan dari Source (Development &amp; Packaging)

Pastikan **Node.js 22+**, **Rust stable (Cargo)**, dan **WebView2** sudah terpasang di Windows.

```bash
# 1. Pasang dependensi frontend & Tauri CLI
npm install

# 2. Jalankan mode pengembangan (Vite + Tauri v2)
npm run dev

# 3. Jalankan pengujian otomatis frontend (Vitest)
npm test

# 4. Jalankan pengujian otomatis backend Rust (Cargo)
cargo test --manifest-path src-tauri/Cargo.toml

# 5. Typecheck & build frontend
npm run build:web

# 6. Bangun installer Windows NSIS (.exe)
npm run package:win
```

Catatan: `npm run dev:web` hanya menjalankan antarmuka Vite di browser tanpa bridge Tauri (`__TAURI_INTERNALS__`), sehingga pemindaian katalog lokal aktif saat dijalankan lewat Tauri (`npm run dev` atau hasil build `npm run package:win`).

## Informasi Tambahan

<details>
  <summary><strong>Stack Teknologi</strong></summary>
  <br />
  <ul>
    <li><strong>Desktop Runtime:</strong> Tauri v2, Rust (2021 edition), WebView2 bawaan Windows, NSIS bundler.</li>
    <li><strong>Antarmuka:</strong> React 19, Vite 6, TypeScript, Tailwind CSS v4, Radix / Shadcn-style UI primitives, Phosphor Icons.</li>
    <li><strong>Gerak &amp; Interaksi:</strong> Motion (transisi drawer/modal/toast), Lenis (scroll halus kanvas utama), GSAP + ScrollTrigger (reveal section tipis dengan dukungan <code>prefers-reduced-motion</code>).</li>
    <li><strong>Pencarian, Parser &amp; Watcher:</strong> MiniSearch (frontend), <code>notify</code> 6 (file watcher Rust), <code>serde_yaml</code>, React Markdown + <code>remark-gfm</code> + <code>rehype-sanitize</code>.</li>
    <li><strong>Tipografi Offline:</strong> <code>Oswald</code> (<code>@fontsource/oswald</code>), <code>Mona Sans</code> (<code>@fontsource-variable/mona-sans</code>), dan <code>JetBrains Mono</code> (<code>@fontsource/jetbrains-mono</code>).</li>
  </ul>
</details>

<details>
  <summary><strong>Penyimpanan Data Lokal &amp; Privasi</strong></summary>
  <br />
  <p>Seluruh kurasi pengguna disimpan terpisah dari direktori sumber skill di:</p>
  <pre><code>%APPDATA%\agy-skill-vault\curation.json</code></pre>
  <ul>
    <li>Penulisan memakai mekanisme atomik (tulis ke file sementara <code>.tmp</code> lalu rename).</li>
    <li>Aplikasi tidak pernah membuat, mengubah, memindahkan, mengganti nama, atau menghapus file <code>SKILL.md</code>, file bundle, <code>plugin.json</code>, maupun <code>config.json</code>.</li>
    <li>Pembacaan <code>config.json</code> dibatasi hanya mengambil status <code>enabled</code> plugin lewat allowlist dan tidak pernah membaca kredensial atau token.</li>
    <li>Pratinjau file bundle dilengkapi validasi anti path traversal dan tidak pernah mengeksekusi script dari folder <code>scripts/</code>.</li>
    <li>Aksi <code>Buka di Explorer</code> dan <code>Buka di Editor</code> memvalidasi bahwa path tujuan berada di dalam salah satu direktori sumber skill yang diizinkan.</li>
    <li>Tidak ada telemetri, akun, maupun koneksi ke server eksternal.</li>
  </ul>
</details>

<details>
  <summary><strong>Dokumen Perancangan</strong></summary>
  <br />
  <ul>
    <li><a href="docs/PRD.md">Product Requirements Document (docs/PRD.md)</a></li>
    <li><a href="docs/Design.md">Spesifikasi Desain &amp; Token Warna (docs/Design.md)</a></li>
    <li><a href="design-system/agy-skill-vault/MASTER.md">Master Design System (design-system/agy-skill-vault/MASTER.md)</a></li>
  </ul>
</details>
