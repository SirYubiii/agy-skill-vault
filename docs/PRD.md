# Product Requirements Document (PRD): AGY Skill Vault

**Status:** Draft Tahap 2 (menunggu verifikasi dan persetujuan pengguna sebelum lanjut ke Tahap 3 `Design.md`)
**Platform:** Aplikasi desktop (desktop-first, Windows lokal)
**Sumber Data Inventaris:** [skill-inventory-audit.md](./skill-inventory-audit.md) (hasil inspeksi read-only disk lokal)
**Mode Antislop:** `during` (diterapkan sejak penyusunan dokumen)

---

## 1. Ringkasan Produk & Konteks Masalah

### Masalah
Pengguna memiliki **318 file `SKILL.md`** lokal (284 entri utama bila 34 salinan mirror dikecualikan, 267 nama frontmatter unik) yang tersebar di tiga direktori Antigravity berbeda (`custom` termasuk `ui-ux-pro-max` yang baru dipasang, `plugin` lintas 27 plugin, dan `builtin`). Kondisi ini menimbulkan tiga hambatan harian:
1. Pengguna sering lupa skill apa saja yang sudah terpasang dan fungsi spesifik masing-masing skill.
2. Pemeriksaan manual melalui Windows Explorer atau pembukaan folder satu per satu memakan waktu karena tidak ada indeks terpusat, filter kategori, atau ringkasan singkat.
3. Sebagian plugin menyimpan skill pada struktur path non-standar (37 file) dan memuat salinan duplikat (38 grup nama duplikat), sehingga daftar mentah di sistem file sulit dipahami secara cepat.

### Solusi
**AGY Skill Vault** adalah aplikasi desktop lokal berkonsep katalog penemuan skill (terinspirasi pola Hermes Plugin Store / Skills Browser, dengan identitas visual tersendiri) yang **murni bersifat baca (view-only)** terhadap file sumber skill. Aplikasi memindai ketiga direktori lokal secara rekursif, menyajikan halaman **Beranda** (ringkasan skill sering dipakai, direkomendasikan, dan jarang/lama tidak dipakai berbasis sinyal lokal nyata), mengelompokkan plugin multi-skill ke dalam **Pack Card** terpadu yang dapat dibuka untuk melihat seluruh isinya, menyediakan pencarian dan filter lintas kategori/sumber/plugin, mendukung pembaca penuh `SKILL.md` dan kurasi pribadi (kategori kustom, tag, pin/favorit, catatan) di penyimpanan lokal aplikasi tanpa menyentuh `SKILL.md`, serta memperbarui katalog otomatis saat file lokal berubah melalui filesystem watcher.

### Design Read (Awal untuk Tahap 2)
> Reading this as: desktop local skill catalog & reader untuk pengguna teknis/akademis Antigravity di Windows, dengan bahasa visual utilitarian gelap yang rapi dan cepat dipindai, dial `ENERGY 1 / RHYTHM 2 / MOTION 1`.

*(Arah ini bersifat tingkat tinggi; detail palet token, tipografi, spacing, elevasi, dan spesifikasi komponen ditentukan pada Tahap 3 `Design.md`.)*

### Ruang Lingkup Inventaris Lokal (Data Terverifikasi)

| Sumber (Root) | Path Windows Lokal | Jumlah `SKILL.md` | Porsi | Catatan Penting |
| --- | --- | ---: | ---: | --- |
| `custom` | `C:\Users\Ayubi\.gemini\config\skills` | 34 | 10,7% | Struktur standar `<skill>/SKILL.md`; 6 tumpang tindih dengan plugin `ponytail`; memuat skill baru `ui-ux-pro-max`. |
| `plugin` | `C:\Users\Ayubi\.gemini\config\plugins` | 263 | 82,7% | Tersebar di 27 plugin; 226 path standar + 37 path non-standar (termasuk 34 salinan mirror). |
| `builtin` | `C:\Users\Ayubi\.gemini\antigravity\builtin\skills` | 21 | 6,6% | Struktur standar; 3 file berbeda berbagi frontmatter `name: swarm`. |
| **Total** | | **318** | **100,0%** | **284** entri utama (tanpa mirror); **267** nama frontmatter unik; **4.010.057 byte** (~3,82 MiB) markdown; **2.882** total file di dalam direktori skill. |

---

## 2. Target Pengguna & Persona Penggunaan

- **Pengguna utama:** Pemilik laptop Windows yang aktif menggunakan Antigravity untuk coding, desain antarmuka, presentasi, video/motion, penulisan akademik (misalnya laporan dan skripsi IPB), serta riset sains.
- **Pola pemakaian utama:** Membuka AGY Skill Vault berdampingan dengan IDE atau jendela Antigravity, menekan pintasan pencarian untuk menemukan skill yang relevan, membaca ringkasan atau instruksi penuh `SKILL.md`, lalu menyalin nama/prompt pemicu/path file ke prompt kerja.

---

## 3. Requirements

### 3.1 Functional Requirements (FR)

#### Pemindaian & Parsing Inventaris
- **FR-01 (Multi-root recursive scan):** Memindai seluruh file `SKILL.md` secara rekursif pada tiga direktori sumber (`custom`, `plugin`, `builtin`). Scanner tidak boleh mengasumsikan pola `<plugin>/skills/<skill>/SKILL.md` saja karena ada 37 path non-standar (`android-cli-plugin/skills/SKILL.md`, `figma/skills-figquery/*` 18 file, `figma/workflow-skills/*` 2 file, `ponytail/.openclaw/skills/*` 6 file, dan `vercel-plugin/skills/*/upstream/SKILL.md` 10 file).
- **FR-02 (Path-based unique ID):** Setiap entri skill wajib memakai pengenal unik berbasis jalur file (misalnya hash dari `root + ":" + rel_path`), bukan `name` di frontmatter saja. Ini wajib untuk menangani 38 grup nama duplikat (20 identik byte-per-byte, 18 berbeda isi) serta 3 file `builtin` yang sama-sama memiliki `name: swarm`.
- **FR-03 (BOM-safe manifest & full YAML frontmatter parser):**
  - Membaca `plugin.json` di 27 folder plugin dengan menghapus UTF-8 BOM jika ada (kasus nyata: `antislop/plugin.json` dan `ponytail/plugin.json`).
  - Mem-parse frontmatter YAML `SKILL.md` memakai parser YAML penuh yang mendukung multiline block scalar (`>-`, `>`, `|`, 117 file / 115 deskripsi multiline) serta menyimpan 16 kunci top-level dan 28 subkunci `metadata.*` ke blob metadata mentah agar tidak ada data hilang.
  - Mendukung line ending LF (273 file) maupun CRLF (45 file, termasuk `ui-ux-pro-max`) serta karakter Unicode non-ASCII (239 file) secara utuh dalam UTF-8.
- **FR-04 (Config-level manifest awareness yang aman):** Membaca status plugin dari `C:\Users\Ayubi\.gemini\config\config.json` secara allowlist/read-only (status `enabled`, sumber instalasi). File manifest lama (`skills.json`, `plugins.json`, `plugin.json` di root config) tidak ada di disk dan tidak boleh dianggap wajib. Aplikasi dilarang menampilkan, mencatat ke log, atau mengekspor field sensitif/kredensial dari `config.json` atau `mcp_config.json`.
- **FR-05 (Deteksi salinan mirror dan duplikat):** Menandai secara otomatis 34 file mirror/vendored (`.openclaw/` 6 file, `upstream/` 10 file, `skills-figquery/` 18 file) dan 38 grup nama duplikat (membedakan salinan identik byte-per-byte dari salinan yang berbeda isi/diverged). Secara default tampilan katalog menyembunyikan salinan mirror agar hasil lebih bersih (284 entri utama), dengan sakelar untuk menampilkan seluruh 318 file.
- **FR-06 (View-only strict guard):** Aplikasi tidak pernah membuat, mengubah, memindahkan, mengganti nama, atau menghapus file `SKILL.md`, file bundled, `plugin.json`, atau `config.json`. Semua operasi tulis aplikasi hanya terjadi pada database/penyimpanan metadata lokal milik aplikasi sendiri.

#### Penjelajahan, Pencarian & Penyaringan
- **FR-07 (Pencarian instan lintas pack):** Mendukung pencarian cepat (debounced, bekerja lokal tanpa koneksi internet) lintas: nama frontmatter, nama folder, deskripsi/ringkasan, nama plugin/pack, kategori (otomatis & kustom), tag kustom, catatan pribadi, serta isi penuh `SKILL.md`. Pencarian global (`Ctrl+K`) ikut menembus isi seluruh pack dan menampilkan hasil skill langsung lengkap dengan lencana parent pack-nya sehingga pengguna dapat melompat langsung ke skill tersebut maupun membuka pack induknya. Sertakan penanda bagian yang cocok jika kecocokan berasal dari isi file atau catatan.
- **FR-08 (Filter multi-dimensi & mode tampilan):** Pengguna dapat beralih antara mode `Tampilan Grup / Pack` (default) dan `Semua Skill (Datar)` (serta opsi pengelompokan opsional untuk `Antigravity Built-in` dan keluarga skill `custom`), dan menggabungkan filter:
  - Sumber (`Semua`, `Custom`, `Plugin`, `Built-in`)
  - Plugin/pack spesifik (daftar 27 plugin lengkap dengan jumlah skill nyata dan logo plugin bila tersedia; 26/27 plugin memiliki logo)
  - Kategori (9 kategori otomatis + kategori kustom buatan pengguna)
  - Tag kustom
  - Status kurasi (`Dipin/Favorit`, `Punya Catatan`, `Duplikat / Diverged`, `Tampilkan salinan mirror`)
- **FR-09 (Pengurutan):** Opsi urut berdasarkan Nama (A-Z / Z-A), Jumlah skill (pada tampilan Pack), Terbaru diubah (berdasarkan mtime file), Ukuran file, Dipin di atas, atau Relevansi saat pencarian aktif.

#### Tampilan Kartu, Grouping Pack, Pembaca `SKILL.md` & Aksi Cepat
- **FR-10 (Unified Pack Card, Pack Drill-Down, dan Kartu Skill):**
  - **Pack Card (default untuk plugin multi-skill dan pack opsional):** Menampilkan satu kartu terpadu per plugin multi-skill (misalnya `superpowers`, `figma`, `vercel-plugin`, `canva`, dll.; 18 plugin multi-skill mencakup 254 raw / 220 primary `SKILL.md`) berisi nama pack, logo plugin (atau fallback tipografi bersih untuk plugin tanpa logo dan pack non-plugin), jumlah skill (menampilkan angka primary default dan jumlah raw bila sakelar mirror aktif), kategori utama di dalam pack, serta ringkasan singkat pack.
  - **Pack Drill-Down / Daftar Isi Pack:** Mengklik/membuka Pack Card membawa pengguna ke tampilan daftar seluruh skill di dalam pack tersebut lengkap dengan breadcrumb kembali ke Katalog, header ringkasan pack (versi, sumber, path, status), serta kolom pencarian/filter yang hanya berlaku di dalam pack tersebut.
  - **Kartu Skill Standalone & Baris Daftar (dalam pack / mode datar):** Skill dari plugin tunggal (9 plugin), skill `custom` satuan (atau di dalam keluarga `custom`), dan skill `builtin` langsung dapat dibuka. Setiap kartu/baris menampilkan nama skill (dan penanda jika nama folder berbeda dari frontmatter, 88 kasus), ringkasan singkat (1 hingga 2 kalimat dari `summary` atau `description`), lencana sumber/plugin (hanya lencana fungsional nyata), kategori aktif, indikator pin/catatan, serta lencana `Duplikat` / `Berbeda` / `Mirror` jika relevan.
- **FR-11 (Pembaca penuh `SKILL.md` / Detail view atau drawer):** Menampilkan:
  - Metadata frontmatter terstruktur (nama, nama folder, sumber, plugin & versi, kategori otomatis vs kustom, ukuran file, jumlah baris, waktu ubah, serta field tambahan seperti `license`, `compatibility`, `allowed-tools`, `when_to_use`, `argument-hint`, `disable-model-invocation`, `disable-slash-command`, `homepage`).
  - Konten markdown `SKILL.md` lengkap ter-render rapi (heading, tabel, daftar, blok kode dengan tombol salin per blok, tautan). File terbesar pada inventaris saat ini (hingga 102.665 byte pada `custom:ppki-ipb` dan hingga 1.500 baris pada `vercel-sandbox`) harus tetap responsif saat dibuka dan digulir.
  - Opsi melihat teks mentah (`Raw Markdown / Frontmatter`) secara read-only untuk inspeksi tepat.
  - Daftar file bundle di dalam direktori skill (read-only tree/list untuk `references/`, `scripts/`, `data/`, `agents/`, `templates/`, `assets/`, `evals/`, dan file pendamping seperti `README.md` atau `overlay.yaml`; 177 skill memiliki subdirektori dan 31 memiliki sibling file, misalnya `ui-ux-pro-max` dengan 96 file total termasuk 40 file di `data/`). Pengguna dapat mempratinjau file teks pendamping ringan atau membukanya di OS.
  - Info perbandingan duplikat bila skill memiliki salinan lain dengan `name` sama (tampilkan path salinan lain dan status `Identik` atau `Berbeda isi`).
- **FR-12 (Aksi salin cepat):** Tombol satu klik dengan umpan balik singkat (misalnya toast/indikator teks "Disalin") untuk menyalin:
  - Nama skill
  - Snippet prompt pemicu (contoh: format panggilan skill yang siap ditempel ke chat Antigravity, memanfaatkan `when_to_use`/`argument-hint` bila ada)
  - Path lengkap file `SKILL.md` atau path folder skill
  - Konten penuh `SKILL.md` (opsional di menu detail)
- **FR-13 (Buka di OS):** Tombol untuk membuka folder skill di Windows Explorer (menyorot file `SKILL.md`) dan membuka file `SKILL.md` di editor default OS. Tidak ada aksi hapus atau ubah file dari dalam aplikasi.

#### Kurasi Pribadi Non-Destruktif
- **FR-14 (Auto-categorization berbasis aturan):** Mengklasifikasikan otomatis seluruh 318 file ke 9 kategori berdasarkan aturan presedensi pada Bagian 5.
- **FR-15 (Kategori & tag kustom yang dapat diedit):** Pengguna dapat mengganti kategori suatu skill (override lokal tanpa mengubah `SKILL.md`), membuat/mengubah/menghapus kategori kustom, menambah atau menghapus tag bebas per skill, serta mengembalikan kategori ke hasil otomatis kapan saja (`Reset ke otomatis`).
- **FR-16 (Pin / favorit & catatan pribadi):** Pengguna dapat menyematkan skill favorit agar muncul di filter khusus / bagian atas daftar, serta menulis catatan pribadi (teks/markdown singkat) per skill. Semua data ini disimpan di penyimpanan lokal aplikasi yang terhubung ke ID unik berbasis path (dengan pencocokan cadangan ringan bila file berubah ukuran/isi tetapi tetap di path sama).
- **FR-17 (Ekspor / cadangan metadata pribadi):** Kemampuan mengekspor dan mengimpor metadata buatan pengguna (pin, kategori kustom, tag, catatan) ke satu file JSON lokal terpisah agar aman saat aplikasi diperbarui atau dipasang ulang. Fitur ini tidak mengekspor kredensial atau isi `SKILL.md`.

#### Live Auto-Update & Watcher
- **FR-18 (Filesystem watcher otomatis):** Memantau ketiga direktori skill (`custom`, `plugin`, `builtin`) secara rekursif. Saat ada `SKILL.md` atau `plugin.json` baru dibuat, diubah, dipindahkan, atau dihapus di luar aplikasi, indeks dan tampilan diperbarui otomatis tanpa perlu restart aplikasi (dengan debounce agar perubahan beruntun, misalnya saat pembaruan plugin, tidak memicu pemindaian ulang berlebihan).
- **FR-19 (Penanganan orphan metadata saat skill dihapus):** Jika file skill dihapus dari disk, entri hilang dari katalog utama. Apabila skill tersebut sebelumnya memiliki catatan pribadi, tag, atau pin, aplikasi tetap menyimpan data itu sementara dalam status arsip internal agar tidak hilang seketika jika skill sedang di-rename atau dipulihkan, dan menyediakan daftar ringkas "Metadata yatim" bila pengguna ingin membersihkannya manual.
- **FR-20 (Rescan manual & indikator status watcher):** Menyediakan tombol `Pindai Ulang` (rescan manual) beserta indikator status watcher yang jujur (`Aktif memantau`, `Memindai...`, `Menghubungkan ulang...`, `Terhenti / Error`) dan waktu pemindaian terakhir.

#### Beranda (`Home Page`) & Sinyal Penggunaan Lokal
- **FR-21 (Bagian Sering Dipakai):** Menampilkan rak teratas pada halaman `Beranda` yang diurutkan berdasarkan **sinyal interaksi lokal nyata** di database aplikasi (salinan nama/prompt pemicu/path, pembukaan panel detail `SKILL.md`, klik buka Explorer/editor, serta kebaruan waktu pakai), dilengkapi skill yang dipin sebagai akses cepat. Wajib memiliki **cold-start state jujur** saat belum ada interaksi yang tercatat (0 riwayat), tanpa angka pemakaian atau timestamp buatan.
- **FR-22 (Bagian Direkomendasikan):** Menampilkan rekomendasi lokal deterministik dan transparan (bukan klaim rekomendasi hitam/tidak terjelaskan) dengan menggabungkan: (a) skill baru ditambahkan atau baru berubah di disk (`mtime`), (b) skill `custom` yang belum pernah dibuka di aplikasi, dan (c) skill serumpun dari kategori atau plugin/pack yang sama dengan skill yang dipin atau sering dipakai. Setiap item wajib menampilkan **alasan nyata 1 baris** (contoh: `Baru ditambahkan di disk`, `Skill custom belum dibuka`, atau `Satu pack dengan superpowers`).
- **FR-23 (Bagian Jarang / Lama Tidak Dipakai):** Menampilkan rak paling bawah di `Beranda` berisi skill yang `last_used_at`-nya melewati ambang tidak aktif yang dapat dikonfigurasi (default **30 hari**) atau skill yang belum pernah dibuka/disalin sama sekali di dalam aplikasi. Setiap item menampilkan label jujur (`Belum pernah dibuka di aplikasi` atau `Terakhir dipakai N hari lalu`, dilarang memakai timestamp fiktif) beserta aksi cepat `Buka` dan `Sembunyikan dari pengingat` (status disembunyikan disimpan lokal di DB aplikasi).

### 3.2 Non-Functional Requirements (NFR)

- **NFR-01 (Performa & skalabilitas lokal):** Daftar katalog berisi 318 entri (dan siap menampung pertumbuhan koleksi lokal) harus dapat digulir mulus dan difilter tanpa jeda yang mengganggu saat mengetik. Target angka latensi spesifik akan diukur dan diverifikasi pada tahap implementasi menggunakan dataset riil 318 file lokal.
- **NFR-02 (Operasi offline penuh):** Seluruh pemindaian, pencarian, pratinjau markdown, dan penyimpanan metadata berjalan 100% lokal di Windows tanpa permintaan jaringan, tanpa akun, dan tanpa telemetri eksternal.
- **NFR-03 (Ketahanan UI & state lengkap):** Setiap layar dan panel yang menampilkan data wajib memiliki state lengkap (rincian di Bagian 6). Tidak boleh ada kontrol mati atau tombol tanpa aksi nyata.
- **NFR-04 (Aksesibilitas keyboard-first):**
  - `Ctrl+K` (atau `/` saat tidak fokus di input) memfokuskan kotak pencarian dari layar mana pun.
  - Navigasi antar kartu/baris, filter, dan panel detail dapat dilakukan penuh dengan `Tab`, `Shift+Tab`, serta tombol panah pada daftar hasil.
  - `Enter` membuka detail skill yang dipilih; `Space` mengaktifkan tombol/toggle.
  - `Esc` menutup drawer detail, modal, popover, atau membersihkan pencarian secara bertingkat.
  - Indikator fokus (`focus-visible`) jelas pada seluruh elemen interaktif; tidak ada penghapusan outline tanpa pengganti kontras tinggi.
- **NFR-05 (Standar kontras & semantik aksesibilitas):**
  - Seluruh teks wajib memenuhi standar **WCAG AA**: rasio kontras minimal **4,5:1** untuk teks normal dan **3:1** untuk teks besar (18px ke atas) serta elemen UI penting.
  - Tombol berbasis ikon wajib memiliki `aria-label` dan ikon dekoratif diberi `aria-hidden="true"`.
  - Input formulir memiliki label terlihat, kontrol interaktif memakai elemen semantik native (`<button>`, `<a>`, `<input>`), dan status aktif/hover/disabled tidak dibedakan dari warna saja.
  - Menghormati `prefers-reduced-motion: reduce` dengan mematikan transisi non-esensial.
- **NFR-06 (Responsivitas desktop & split-screen):** Diutamakan untuk jendela desktop Windows lebar, namun tata letak harus tetap utuh tanpa horizontal overflow, teks terpotong, atau elemen bertabrakan saat jendela dipersempit (misalnya mode split-screen setengah layar laptop saat dipakai berdampingan dengan IDE).
- **NFR-07 (Keamanan & privasi lokal):** Tidak mengeksekusi script di dalam folder skill (`scripts/`). Markdown `SKILL.md` dirender aman (tanpa eksekusi HTML/JS mentah). Path file yang dibuka ke OS divalidasi hanya berada di bawah direktori sumber skill yang diizinkan.

---

## 4. Core Feature

| ID | Fitur | Ringkasan Nilai | Cakupan v1 |
| --- | --- | --- | --- |
| **CF-01** | **Catalog Browser & Unified Pack Grouping** | Menjelajahi 318 file `SKILL.md` (default 284 tanpa mirror) dengan mode default `Tampilan Grup / Pack` (18 pack plugin multi-skill, 9 plugin tunggal, opsional pack `Antigravity Built-in` dan keluarga `custom`, serta klik untuk drill-down ke daftar isi pack) maupun toggle `Semua Skill (Datar)` dalam grid kartu atau daftar padat. | Wajib |
| **CF-02** | **Instant Search & Multi-Facet Filter** | Pencarian lokal `Ctrl+K` menembus isi seluruh pack hingga ke konten markdown penuh dan catatan pribadi (hasil menyertakan lencana parent pack untuk lompat langsung), dikombinasikan dengan filter sumber, plugin, 9 kategori otomatis, kategori/tag kustom, favorit, duplikat, dan salinan mirror. | Wajib |
| **CF-03** | **Full `SKILL.md` Reader & Bundle Inspector** | Drawer/panel detail dengan ringkasan metadata lengkap, render markdown rapi, mode raw read-only, penjelajah file bundle (`references/`, `scripts/`, dll.), serta info perbandingan duplikat (`Identik` / `Berbeda isi`). | Wajib |
| **CF-04** | **Quick Copy & OS Integration** | Salin nama skill, snippet prompt pemicu, dan path file dalam satu klik, plus buka folder di Windows Explorer atau buka file di editor default. | Wajib |
| **CF-05** | **Auto-Categorization & Personal Curation** | Klasifikasi otomatis 9 kategori dengan aturan presedensi transparan, override kategori/tag kustom, pin/favorit, catatan pribadi, serta ekspor/impor JSON cadangan metadata. | Wajib |
| **CF-06** | **Strict View-Only & Live Filesystem Watcher** | Perlindungan baca-saja penuh pada seluruh file sumber, pembaruan katalog otomatis saat file ditambah/diubah/dihapus di disk, indikator status watcher, dan tombol `Pindai Ulang` manual. | Wajib |
| **CF-07** | **Beranda (Home Page) dengan 3 Rak Jujur** | Halaman awal berisi `Sering Dipakai` (berbasis interaksi lokal nyata + pin, cold-start jujur), `Direkomendasikan` (deterministik dengan alasan nyata 1 baris), dan `Jarang / Lama Tidak Dipakai` di bagian bawah (ambang default 30 hari, label jujur, aksi `Buka` dan `Sembunyikan dari pengingat`). | Wajib |

### 4.1 Ringkasan Pengelompokan Pack & Kartu Katalog (Data Terverifikasi)

Rincian lengkap berasal dari Bagian 9 [skill-inventory-audit.md](./skill-inventory-audit.md):

- **Plugin (27 total):** **18 pack multi-skill** (`>= 2` skill) memuat **254 raw / 220 primary** `SKILL.md` (34 mirror dikecualikan) + **9 plugin tunggal** (**9 raw / 9 primary**; 6 di antaranya Google Workspace: `gcalendar`, `gdocs`, `gdrive`, `gmail`, `gsheets`, `gslides`).
- **Pack multi-skill terbesar (raw / primary):** `vercel-plugin` (50/40, 10 `upstream/`), `figma` (38/20, 18 `skills-figquery/`), `scientific-literature` (19/19), `genomics` (18/18), `structural-biology` (18/18), `canva` (15/15), `superpowers` (15/15), `chemistry` (14/14), `firebase` (13/13), `ponytail` (12/6, 6 `.openclaw/`), `invideo` (11/11), `antislop` (7/7), `chrome-devtools-plugin` (7/7), `gemini-api` (6/6), `mobbin` (4/4), `android-cli-plugin` (3/3), `modern-web-guidance-plugin` (2/2), `supabase` (2/2).
- **Custom skills (34 total, tanpa `plugin.json`):** Terdiri dari 5 keluarga alami (`academic-writing-suite` 11, `slides-suite` 8, salinan `ponytail` 6 yang byte-identical dengan plugin `ponytail`, `ipb-reports` 2: `lkp-praktikum-ipb` dan `ppki-ipb`, `remotion-suite` 2) + 5 skill standalone (`bang-motion`, `default-web-stack`, `figcraft-social-design`, `lemo-opuscar`, `ui-ux-pro-max`).
- **Built-in skills (21 total / 19 nama frontmatter unik):** Dapat dikelompokkan sebagai 1 pack `Antigravity Built-in` (sub-keluarga: `swarm` 6, `migrate-*` 2, lainnya 13).

| Mode Pengelompokan Katalog | Jumlah Kartu Tingkat Atas | Komposisi |
| --- | ---: | --- |
| Plugin digrup + Built-in 1 pack + Custom datar (**rekomendasi default**) | **62** | 18 pack plugin + 9 plugin tunggal + 1 pack `Antigravity Built-in` + 34 skill `custom` datar |
| Sama seperti atas, melipat 6 duplikat `custom/ponytail*` ke pack `ponytail` | **56** | 18 pack plugin + 9 plugin tunggal + 1 pack `Antigravity Built-in` + 28 skill `custom` unik |
| Agresif: Plugin + Built-in + 5 keluarga `custom` digrup | **38** | 18 pack plugin + 9 plugin tunggal + 1 pack `Antigravity Built-in` + 5 pack keluarga `custom` + 5 standalone `custom` |
| Minimal: Plugin digrup + Built-in datar + Custom datar | **82** | 18 pack plugin + 9 plugin tunggal + 21 `builtin` datar + 34 `custom` datar |

---

## 5. Taksonomi Auto-Categorization (9 Kategori)

Aturan dievaluasi **berurutan dari atas ke bawah** (presedensi penting agar skill khusus seperti `figma-use-slides`, `figma-use-motion`, dan `antislop-copywriting` tidak tertelan aturan plugin umumnya). Angka di bawah diverifikasi langsung dari [skill-inventory-audit.md](./skill-inventory-audit.md).

| Urutan | Kategori | Total (318) | Porsi | Tanpa Mirror (284) | Contoh Aturan Pemetaan (Ringkas) | Contoh Skill |
| ---: | --- | ---: | ---: | ---: | --- | --- |
| 1 | **Science & Research** | 70 | 22,0% | 70 | Plugin `chemistry`, `genomics`, `structural-biology`, `scientific-literature`, `science-overview`; atau keyword fallback (`alphafold`, `pubmed`, `chembl`, `pdb`, dll.) | `alphafold3`, `chembl-database`, `paper-finder`, `pubmed-database` |
| 2 | **Cloud, Backend & DevOps** | 66 | 20,8% | 56 | Plugin `vercel-plugin`, `firebase`, `supabase`, atau nama `permissioned-github` | `vercel-cli`, `vercel-sandbox`, `firebase-firestore`, `supabase-postgres-best-practices` |
| 3 | **UI & Design** | 58 | 18,2% | 43 | Plugin `figma`, `canva`, `figcraft`, `mobbin`, atau nama seperti `ui-ux-pro-max`, `figcraft-social-design`, `antislop`, `antislop-ui`, `antislop-layoutmobile`, `antislop-pixel`, `theme`, `generative_ui` | `ui-ux-pro-max`, `figma-design-to-code`, `canva-social-media-campaign`, `figcraft`, `redesign-screen` |
| 4 | **Coding & Web** | 42 | 13,2% | 36 | Plugin `ponytail`, `chrome-devtools-plugin`, `android-cli-plugin`, `modern-web-guidance-plugin`, serta skill rekayasa di `custom` / `superpowers` | `default-web-stack`, `ponytail`, `chrome-devtools`, `systematic-debugging` |
| 5 | **AI, Agents & System** | 26 | 8,2% | 26 | Plugin `gemini-api`, `google-antigravity-sdk`, sisa root `builtin`, atau meta-skill agen di `superpowers` | `gemini-api-dev`, `swarm`, `run-workflow`, `mcp-app-development` |
| 6 | **Video & Motion** | 20 | 6,3% | 18 | Plugin `invideo` atau nama `bang-motion`, `lemo-opuscar`, `remotion-*`, `figma-use-motion`, `figma-implement-motion`, `video-interaction-mapper` | `invideo-pipeline`, `bang-motion`, `lemo-opuscar`, `remotion-best-practices` |
| 7 | **Academic & Writing** | 16 | 5,0% | 16 | Skill penulisan akademik & penyuntingan (`ppki-ipb`, `lkp-praktikum-ipb`, `academic-*`, `bib-search-citation`, `latex-paper-en`, `deep-research`, `paper-*`, `antislop-copywriting`, `antislop-human`, `plain-writing`) | `ppki-ipb`, `lkp-praktikum-ipb`, `academic-paper`, `bib-search-citation`, `plain-writing` |
| 8 | **Slides & Presentations** | 11 | 3,5% | 10 | Plugin `gslides`, awalan `slides-*`, `presentation-slide-standards`, atau `figma-use-slides` | `gslides`, `slides-full`, `slides-build`, `presentation-slide-standards` |
| 9 | **Productivity & Workspace** | 9 | 2,8% | 9 | Plugin `gcalendar`, `gdocs`, `gdrive`, `gmail`, `gsheets`, atau nama `document_deliverables`, `automation`, `conversations`, `memory` | `gcalendar`, `gdocs`, `gdrive`, `gmail`, `gsheets`, `automation` |
| | **Total** | **318** | **100,0%** | **284** | | |

Pengguna selalu dapat mengubah kategori mana pun secara manual di penyimpanan lokal aplikasi (contoh: memindahkan `figma/workflow-skills/generate-project-plan` dari **UI & Design** ke kategori lain tanpa menyentuh file sumber).

---

## 6. Spesifikasi UI States & Ketahanan Aplikasi

| State | Kondisi Pemicu | Perilaku & Tampilan Wajib |
| --- | --- | --- |
| **Loading (Initial Scan)** | Aplikasi baru dibuka dan sedang memindai ketiga direktori lokal serta membangun indeks awal. | Tampilkan skeleton kartu/daftar proporsional, indikator progres pemindaian (`Memindai direktori skill...`), dan hindari layar kosong polos. |
| **Empty (No Skills Found)** | Salah satu atau semua direktori sumber tidak ada di disk atau berisi 0 file `SKILL.md`. | Tampilkan penjelasan direktori mana yang tidak ditemukan/kosong, status baca-saja, serta tombol `Pindai Ulang` dan `Salin Path Direktori`. Jangan tampilkan angka atau contoh skill palsu. |
| **No Search / Filter Results** | Kueri pencarian atau kombinasi filter (di katalog global maupun di dalam Pack Drill-Down) menghasilkan 0 entri. | Tampilkan ringkasan filter aktif yang menyebabkan hasil kosong beserta tombol spesifik `Hapus Filter` / `Hapus Pencarian` (dan pengingat jika `Salinan mirror` sedang disembunyikan bila relevan). |
| **Cold-Start Beranda (0 Riwayat)** | Aplikasi pertama kali digunakan sehingga belum ada interaksi lokal (`last_used_at` kosong pada semua skill) untuk menyusun `Sering Dipakai`. | Tampilkan penjelasan singkat yang jujur bahwa riwayat pemakaian lokal belum ada (tidak ada angka atau timestamp fiktif), tawarkan tautan ke `Katalog Pack` dan `Skill Custom`, serta tetap isi `Direkomendasikan` dari sinyal nyata yang tersedia (skill `custom` / skill terbaru di disk). |
| **Error (Read / Parse / Metadata DB)** | File `SKILL.md` atau `plugin.json` gagal dibaca (misalnya izin akses atau terhapus tepat saat dibuka), atau penyimpanan metadata lokal bermasalah. | Untuk error per file: tandai entri dengan peringatan spesifik (tidak memblokir katalog lain) dan tampilkan pesan penyebab + tombol `Buka di Explorer` / `Coba Baca Ulang`. Untuk error DB lokal: tampilkan banner jelas tanpa menghapus file yang rusak. |
| **Watcher Error / Reconnecting** | Filesystem watcher gagal dipasang, kehilangan handle direktori, atau sedang menghubungkan ulang. | Ubah indikator status watcher di bilah status menjadi `Menghubungkan ulang...` atau `Pemantauan terhenti` dengan alasan singkat, sediakan tombol `Pindai Ulang` dan `Coba Hubungkan Watcher` agar pengguna tetap bisa memperbarui data secara manual. |
| **Partial / Corrupted Frontmatter** | Kasus mendatang jika ada `SKILL.md` baru yang pengguna buat sendiri dengan YAML rusak atau tanpa `description`. | Tetap tampilkan skill di katalog memakai fallback nama folder dan cuplikan isi awal, beri lencana `Frontmatter perlu dicek`, dan izinkan pengguna melihat teks mentah serta membuka file di editor eksternal. |

---

## 7. User Flow

### Alur Utama End-to-End

```mermaid
flowchart TD
    A["Buka AGY Skill Vault"] --> B["Pemindaian rekursif 3 direktori lokal + baca plugin.json & metadata lokal"]
    B --> C{"Hasil pemindaian?"}
    C -- "Gagal/Kosong" --> D["Tampilkan Empty / Error State + tombol Pindai Ulang"]
    C -- "Berhasil" --> E["Beranda tampil (Sering Dipakai, Direkomendasikan, Jarang/Lama Tidak Dipakai)"]
    E --> F["Buka Katalog Pack (62 kartu default) atau toggle Semua Skill (Datar)"]
    F --> G["Klik Pack Card (misalnya superpowers) -> Pack Drill-Down View"]
    E --> H["Cari global Ctrl+K (menembus semua pack)"]
    F --> H
    G --> I["Pilih kartu / baris skill (klik atau Enter)"]
    H --> I
    I --> J["Buka Detail View / Drawer (ringkasan, metadata, SKILL.md, bundle tree)"]
    J --> K["Aksi cepat: Salin nama / snippet prompt / path / Buka di Explorer atau editor"]
    J --> L["Kurasi lokal: Pin, ubah kategori/tag kustom, tulis catatan pribadi"]
    K --> M["Catat sinyal interaksi lokal nyata + simpan metadata di DB aplikasi"]
    L --> M
    E --> N["Watcher mendeteksi perubahan file lokal di luar aplikasi"]
    N --> O{"Status watcher?"}
    O -- "Normal" --> P["Debounce -> indeks diperbarui otomatis + notifikasi ringkas"]
    O -- "Error" --> Q["Status Watcher Terhenti / Menghubungkan Ulang + tombol Pindai Ulang"]
```

### Skenario Langkah-demi-Langkah

1. **Mulai dari Beranda (`Home Page`) saat membuka aplikasi:**
   Pengguna membuka AGY Skill Vault -> melihat bagian `Sering Dipakai` (atau cold-start jujur jika baru pertama pakai), `Direkomendasikan` (masing-masing kartu membawa alasan 1 baris yang nyata seperti `Skill custom belum dibuka` atau `Baru berubah di disk`), dan `Jarang / Lama Tidak Dipakai` di bagian bawah (dengan label `Belum pernah dibuka di aplikasi` atau `Terakhir dipakai N hari lalu`, aksi `Buka` dan `Sembunyikan dari pengingat`).
2. **Menjelajahi katalog secara terpadu lewat Pack Card dan drill-down:**
   Pengguna membuka `Katalog Pack` -> melihat plugin multi-skill seperti `superpowers` (15 skill), `figma` (20 primary / 38 raw), dan `vercel-plugin` (40 primary / 50 raw) masing-masing tampil sebagai satu Pack Card -> mengklik `superpowers` -> masuk ke Pack Drill-Down View yang menampilkan daftar 15 skill di dalamnya beserta pencarian scoped dan breadcrumb kembali ke Katalog -> dapat beralih kapan saja ke `Semua Skill (Datar)` jika ingin melihat seluruh daftar tanpa grouping.
3. **Penemuan cepat lintas pack lewat `Ctrl+K`:**
   Pengguna menekan `Ctrl+K` -> mengetik kata kunci (misalnya `latex`, `firestore`, atau `slides`) -> hasil tersaring instan lintas nama, deskripsi, tag, catatan, dan isi file di dalam semua pack -> setiap hasil menyertakan lencana parent pack-nya -> pengguna menekan panah bawah lalu `Enter` -> panel detail menampilkan ringkasan dan isi `SKILL.md` -> klik `Salin Prompt Pemicu` (otomatis tercatat sebagai sinyal interaksi lokal nyata) -> tekan `Esc` untuk kembali.
4. **Menjelajahi duplikat dan kurasi pribadi tanpa menyentuh file skill:**
   Pengguna mengaktifkan sakelar `Tampilkan salinan mirror` pada pack `figma` atau `ponytail` untuk melihat lencana `Identik` atau `Berbeda isi` dan membandingkan path salinan -> lalu membuka `ppki-ipb`, menekan `Pin`, menambahkan tag kustom `skripsi-ipb`, dan menulis catatan pribadi -> seluruh metadata tersimpan lokal sementara file `SKILL.md` tetap utuh.
5. **Live update saat pengguna menambah/mengedit skill di luar aplikasi:**
   Pengguna membuat folder skill baru atau mengubah deskripsi `SKILL.md` menggunakan editor eksternal -> watcher mendeteksi perubahan -> setelah jeda debounce singkat, aplikasi mem-parse ulang file yang terdampak -> katalog dan bagian `Direkomendasikan` di `Beranda` ikut diperbarui otomatis disertai notifikasi ringkas (misalnya `1 skill diperbarui`). Jika watcher gagal, indikator status berubah menjadi `Pemantauan terhenti` dan pengguna bisa menekan `Pindai Ulang`.

---

## 8. Arah Visual Tingkat Tinggi (Ringkas)

*(Detail desain, palet hex, skala tipografi, token CSS, dan komponen lengkap disusun ulang pada Tahap 3 `Design.md` menggunakan skill `ui-ux-pro-max`, sistem tipografi `hermesagent.com` (`Oswald` + `Mona Sans` + `JetBrains Mono`), dan aset logo aplikasi sederhana Nano Banana.)*

- **Tema utama:** Dark mode sebagai tema default. **Alasan (R-21):** Aplikasi ini adalah alat utilitas developer yang digunakan berdampingan dengan IDE/terminal bertema gelap untuk memindai ratusan entri teks dan dokumentasi markdown; latar gelap terkalibrasi mengurangi silau dan menjaga fokus pada hierarki teks.
- **Karakter visual:** Clean utilitarian. Padat informasi namun tetap lapang secara terstruktur, minim noise dekoratif (tanpa glow berlebihan, tanpa gradasi warna dekoratif, tanpa lencana promosi kosong), dengan satu warna aksen terukur untuk state fokus, elemen terpilih, dan aksi utama.
- **Pola navigasi:** Sidebar navigasi kiri yang ringkas (`Beranda`, `Katalog Pack`, `Semua Skill`, `Dipin`, daftar `Kategori`, dan daftar `Plugin`), area kanvas utama dengan bilah pencarian `Ctrl+K` dan indikator status watcher, serta drawer/panel detail di sisi kanan untuk membaca `SKILL.md` tanpa kehilangan posisi gulir daftar. Pada lebar split-screen sempit, sidebar filter dapat dilipat dan panel detail menyesuaikan lebar agar bebas horizontal overflow.

---

## 9. Batasan Teknis & Keputusan Stack (Terbuka untuk Tahap 5)

Dokumen ini **sengaja tidak mengunci** framework desktop, bahasa backend, pustaka UI, atau mesin database lokal. Pilihan stack (termasuk evaluasi opsi seperti runtime web-desktop vs native, SQLite/FTS5 vs indeks JSON lokal, serta kesesuaian dengan aturan `default-web-stack`) akan diajukan dengan opsi dan rekomendasi terpisah pada **Tahap 5: Konfirmasi Stack**.

Kebutuhan teknis minimum yang harus dipenuhi oleh stack mana pun yang nanti dipilih:
- Akses filesystem lokal Windows (pembacaan rekursif, pengecekan hash SHA-256, `mtime`, dan integrasi buka Explorer/editor OS).
- Filesystem watcher rekursif yang stabil di Windows dan melaporkan status error.
- Parser YAML frontmatter penuh + pembacaan JSON tahan UTF-8 BOM.
- Penyimpanan lokal persisten terpisah dari folder skill (untuk pin, tag, kategori kustom, catatan, dan cache indeks).
- Kemampuan render markdown lengkap secara aman (GFM tabel, heading, blok kode, sanitasi HTML).

---

## 10. Out of Scope (Tidak Termasuk v1)

Untuk menjaga fokus produk dan mencegah kompleksitas yang tidak diminta:
- Membuat, mengedit, mengganti nama, memindahkan, atau menghapus file `SKILL.md`, file bundle, atau `plugin.json` dari dalam aplikasi (murni **view-only**).
- Memasang, memperbarui, mengaktifkan/menonaktifkan, atau mencopot plugin Antigravity dari dalam aplikasi.
- Sinkronisasi cloud, autentikasi pengguna, multi-user sharing, atau pengiriman telemetri/analitik ke server luar.
- Menjalankan atau mengeksekusi script dari folder `scripts/` maupun memicu eksekusi agent/skill secara langsung dari aplikasi.
- Pembacaan atau penyimpanan token/kredensial MCP (`auth.json`, token API di `mcp_config.json`, atau `userSettings` sensitif di `config.json`).
- Pelacakan penggunaan di luar aplikasi (misalnya membaca log chat Antigravity atau memantau clipboard sistem); sinyal `Beranda` hanya mencatat interaksi nyata di dalam AGY Skill Vault sendiri.
- Tema terang (light mode toggle) untuk v1, kecuali pengguna memintanya secara eksplisit pada Tahap 3 `Design.md`.
- Aplikasi mobile/web publik.

---

## 11. Kriteria Penerimaan (Acceptance Criteria)

- [ ] Seluruh **318** file `SKILL.md` lokal terdeteksi dari 3 direktori sumber (termasuk 37 path non-standar dan skill custom baru `ui-ux-pro-max`), dengan tampilan default **284** entri utama (tanpa 34 mirror) dan sakelar untuk menampilkan seluruh 318 file.
- [ ] Kedua file `plugin.json` ber-BOM (`antislop`, `ponytail`) terbaca tanpa error parsing.
- [ ] Seluruh 115 deskripsi YAML multiline dan 239 file Unicode non-ASCII tampil utuh tanpa terpotong atau karakter rusak.
- [ ] Ke-38 grup duplikat (termasuk 3 file `builtin` dengan `name: swarm`) tampil dengan ID unik masing-masing dan status `Identik` atau `Berbeda isi` yang akurat.
- [ ] Pencarian `Ctrl+K` menembus isi seluruh pack dan menemukan kecocokan dari nama, deskripsi, plugin, kategori, tag kustom, catatan pribadi, maupun isi penuh `SKILL.md`, lengkap dengan lencana parent pack.
- [ ] Mode default `Tampilan Grup / Pack` menampilkan 18 plugin multi-skill sebagai satu Pack Card masing-masing (misalnya `superpowers` 15 skill, `figma` 20 primary / 38 raw, `vercel-plugin` 40 primary / 50 raw); mengklik Pack Card membuka tampilan drill-down seluruh isinya dengan breadcrumb dan pencarian scoped, serta tersedia toggle ke `Semua Skill (Datar)`.
- [ ] Halaman `Beranda` memuat ketiga bagian sesuai urutan (`Sering Dipakai`, `Direkomendasikan`, `Jarang / Lama Tidak Dipakai`): menampilkan cold-start jujur tanpa angka/timestamp fiktif saat 0 interaksi, menampilkan alasan nyata 1 baris pada setiap item `Direkomendasikan`, dan menyediakan label jujur + ambang default 30 hari + aksi `Buka` dan `Sembunyikan dari pengingat` pada bagian terbawah.
- [ ] Filter multi-dimensi dapat digabungkan dan direset dengan satu klik; seluruh 9 kategori otomatis menghasilkan total yang tepat (318 raw / 284 tanpa mirror, dengan `UI & Design` 58 raw / 43 primary termasuk `ui-ux-pro-max`).
- [ ] Pembaca penuh `SKILL.md` menampilkan metadata terstruktur, konten markdown aman, opsi raw read-only, daftar file bundle, serta aksi salin (nama, prompt pemicu, path) dan buka di OS Explorer/editor.
- [ ] Tidak ada aksi apa pun di aplikasi yang mengubah atau menghapus file di `C:\Users\Ayubi\.gemini\config\skills`, `C:\Users\Ayubi\.gemini\config\plugins`, atau `C:\Users\Ayubi\.gemini\antigravity\builtin\skills`.
- [ ] Pin/favorit, kategori kustom, tag, dan catatan pribadi bertahan setelah aplikasi ditutup dan dibuka ulang, serta dapat diekspor/diimpor sebagai JSON cadangan terpisah.
- [ ] Menambah, mengubah, atau menghapus file `SKILL.md` dari luar aplikasi langsung memperbarui katalog secara otomatis tanpa restart; bila watcher gagal, indikator status jujur muncul bersama tombol `Pindai Ulang`.
- [ ] Ketujuh UI state pada Bagian 6 tersedia dan dapat diuji; navigasi keyboard (`Ctrl+K`, `Tab`, panah, `Enter`, `Esc`) dan rasio kontras WCAG AA (4,5:1 normal, 3:1 besar) terpenuhi.
- [ ] Tidak ada data sensitif dari `config.json` atau `mcp_config.json` yang ditampilkan atau diekspor.

---

## 12. Pertanyaan Terbuka untuk Tahap Berikutnya

- **Untuk Tahap 3 (`Design.md`, revisi aktif):**
  1. `Design.md` sedang dirancang ulang memakai skill `ui-ux-pro-max`, sistem tipografi `hermesagent.com` (`Oswald` + `Mona Sans` + `JetBrains Mono`), dan logo aplikasi sederhana Nano Banana.
  2. Mode grouping default pada `Katalog Pack`: gunakan rekomendasi **62 kartu tingkat atas** (18 pack plugin + 9 plugin tunggal + 1 pack `Antigravity Built-in` + 34 `custom` datar), **56** (melipat 6 duplikat `custom/ponytail*` ke pack `ponytail`), atau **38** (ikut mengelompokkan 5 keluarga `custom`)?
  3. Apakah pengguna cukup dengan mode dark-only untuk v1, atau ingin opsi light mode?
- **Untuk Tahap 5 (Konfirmasi Stack):**
  1. Pemilihan runtime desktop Windows, pendekatan indeks/database lokal, serta pustaka markdown & file watcher.
  2. Apakah perlu opsi pengaturan di aplikasi untuk menambah path root kustom tambahan di masa depan (default tetap 3 direktori Antigravity lokal).

---

## 13. Catatan Kepatuhan Antislop (Dokumen PRD)

- **R-02 (Tanpa karakter em dash U+2014):** Seluruh dokumen menggunakan koma, titik, titik dua, atau tanda kurung sebagai pemisah kalimat.
- **R-16 (Tanpa jargon promosi AI):** Bahasa dokumen memakai istilah teknis dan manfaat konkret tanpa kata-kata hiperbola atau klaim pemasaran kosong.
- **R-17 / R-36 / C-5 (Berbasis bukti nyata):** Seluruh angka inventaris berasal langsung dari [skill-inventory-audit.md](./skill-inventory-audit.md); tidak ada statistik pengguna, benchmark latensi, atau klaim keamanan fiktif.
- **R-21 (Alasan dark mode):** Alasan pemilihan tema gelap tertulis pada Bagian 8 (alat utilitas developer berdampingan dengan IDE/terminal gelap).
- **R-27 / R-32 / R-25 / C-4 (Resilience & aksesibilitas):** UI states lengkap, navigasi keyboard-first, kontras WCAG AA, dan responsivitas split-screen desktop dirinci eksplisit pada Bagian 3.2 dan Bagian 6.
