# Design System & Specification: AGY Skill Vault

**Status:** Draft Revisi Tahap 3 (menggunakan `ui-ux-pro-max`, tipografi `hermesagent.com`, dan logo Nano Banana `assets/logo.png`; menunggu verifikasi ulang sebelum pembaruan Figma)
**Basis Produk:** [PRD.md](./PRD.md) dan [skill-inventory-audit.md](./skill-inventory-audit.md)
**Output `ui-ux-pro-max`:** [MASTER.md](../design-system/agy-skill-vault/MASTER.md) (`tokens.json` & `tokens.css`)
**Platform:** Aplikasi desktop lokal Windows (desktop-first, mendukung split-screen sempit)
**Mode Antislop:** `during` (aturan dipatuhi sejak perancangan token, tipografi, dan komponen)

---

## 1. Overview & Personality

### Design Read
> Reading this as: desktop local skill catalog & reader untuk pengguna teknis/akademis Antigravity di Windows, dengan bahasa visual OLED gelap padat dan cepat dipindai hasil sintesis `ui-ux-pro-max` (Dark Mode OLED + Code Dark & Run Green) dan tipografi condensed `hermesagent.com`, dial `ENERGY 1 / RHYTHM 2 / MOTION 1` (diterjemahkan di `ui-ux-pro-max` ke Variance 4/10, Motion 2/10 Subtle, Density 8/10 Dense App Shell).

### Tiga Dial & Karakter Visual

| Dial (Antislop / Pro Max) | Nilai | Penerapan Konkret pada AGY Skill Vault |
| --- | --- | --- |
| **ENERGY** / Variance | `1` (Calm) / `4/10` | Nada visual tenang, kontras teks tegas, fokus penuh pada pemindaian 318 file `SKILL.md` dan pembacaan dokumentasi panjang. Tidak ada elemen promosi atau dekorasi bising. |
| **RHYTHM** / Density | `2` (Balanced) / `8/10` | Kepadatan ala App Shell (`8px` sampai `32px` scale), namun tiap bagian `Beranda` memakai struktur berbeda: strip cepat (`Sering Dipakai`), grid kartu alasan (`Direkomendasikan`), dan baris daftar padat (`Jarang / Lama Tidak Dipakai`). |
| **MOTION** | `1` (Minimal) / `2/10` | Umpan balik hover/active/focus, reveal gulir tipis (`8px` sampai `12px`, `0.3s` `power1.out`) khusus bagian katalog non-kritis, serta transisi fungsional drawer/modal/tab/toast. Tanpa parallax, tanpa stagger panjang, tanpa loop animasi. |

### Identitas Produk (R-20, R-21, R-30)
AGY Skill Vault mengambil inspirasi pola kerja **catalog browser lokal** seperti Hermes Plugin Store (grouping plugin, pencarian cepat `Ctrl+K`, pembaca dokumentasi) dan disiplin tipografi `https://hermesagent.com/` (heading condensed `Oswald` + body `Mona Sans`), tanpa mengkloning tampilan Linear, Vercel, Notion, maupun Stripe. Karakter visualnya bertumpu pada metafora **arsip indeks teknis OLED gelap**: permukaan slate malam matte, garis pemisah tipis terukur, penanda tepi bertumpuk khusus `Pack Card` (selaras langsung dengan logo aplikasi `assets/logo.png`), dan satu aksen **Signal Run-Green (`#22C55E`)** yang terasa tegas sebagai penanda status aktif, aksi utama, dan tab indeks.

**Alasan tema gelap OLED default (R-21):** Aplikasi ini dibuka berdampingan dengan IDE/terminal gelap untuk memindai 318 entri skill (284 entri utama) dan membaca markdown panjang (hingga 1.500 baris / 102.665 byte). Palet Dark Mode OLED dari `ui-ux-pro-max` menurunkan emisi silau layar sekaligus mempertahankan kontras teks minimal 5,02:1 di seluruh permukaan. Light mode toggle tidak disertakan di v1 sesuai batasan `PRD.md` Bagian 10.

### Satu Titik Fokus & Motif Identitas
- **Satu titik fokus per layar:** Di `Beranda`, rak `Sering Dipakai` (atau kartu cold-start jujur saat 0 riwayat). Di `Katalog Pack`, grid kartu pack/skill tepat di bawah filter toolbar. Di `Pack Drill-Down`, daftar isi skill di dalam pack. Di `Reader Drawer`, konten markdown `SKILL.md`.
- **Motif identitas berulang:** (1) Garis tepi bertumpuk 2 lapis (tanpa glow) pada bagian atas `Pack Card` untuk membedakan wadah multi-skill dari kartu standalone, menggemakan langsung bentuk dua kartu bertumpuk pada logo `assets/logo.png`; dan (2) penanda vertikal 2px berwarna `--accent` (`#22C55E`) di tepi kiri item navigasi aktif dan baris skill yang sedang dibuka.

---

## 2. Color Palette (Semantic Tokens)

### Prinsip Palet (R-01, R-29)
- **Inti aktif UI:** Permukaan netral OLED Slate (`#090E1A` hingga `#24324A`) + **1 warna aksen terukur**, yaitu **Signal Run-Green (`#22C55E` / hover `#4ADE80`)** dari output `ui-ux-pro-max` (`Code dark + run green`).
- **Filter ketat `antislop` terhadap output mentah `ui-ux-pro-max`:** Efek `text-shadow: 0 0 10px` (glow dekoratif) dari `MASTER.md` **dibuang** sesuai R-13. Batas kontrol mentah `#475569` (rasio 1,93:1 hingga 2,36:1, **FAIL** WCAG 3,0:1) **dinaikkan** ke `--border-control: #7C8CA4` (rasio 3,77:1 hingga 5,64:1, **PASS**). Modal putih dan border input terang `#E2E8F0` dari template generik `MASTER.md` diganti ke token gelap `--bg-elevated` (`#1B2336`) dan `--border-control` (`#7C8CA4`).
- **Tanpa AI slop visual:** Tidak ada gradasi biru-ke-ungu, biru-ke-cyan, ungu-ke-pink, glow di sekitar kartu/ikon, maupun pola grid/dot latar.
- **Warna status fungsional:** Selalu didampingi **ikon SVG + teks label** (tidak pernah warna saja, sesuai WCAG dan `ui-ux-pro-max`). Status `OK / Aktif memantau / Identik` memakai ulang keluarga warna aksen Run-Green (`#22C55E` / `#4ADE80`); peringatan memakai Amber (`#FBBF24`), error memakai Coral (`#F87171`), dan informasi mirror/read-only memakai Sky (`#93C5FD`).

### Daftar Token Warna

| Token CSS | Hex | Peran Spesifik |
| --- | --- | --- |
| `--bg-canvas` | `#0F172A` | Latar utama kanvas konten (`Beranda`, `Katalog Pack`, `Pack Drill-Down`). |
| `--bg-sidebar` | `#0B1120` | Rail navigasi kiri dan bilah status watcher bawah (pemisahan tonal OLED tanpa blur). |
| `--bg-inset` | `#0A101E` | Latar input pencarian, track segmented toggle, area file tree bundle, wadah logo plugin. |
| `--bg-surface` | `#162032` | Permukaan dasar `Pack Card`, kartu skill, dan panel ringkasan. |
| `--bg-surface-hover` | `#1C2940` | Umpan balik hover kartu atau baris daftar. |
| `--bg-elevated` | `#1B2336` | Panel geser kanan (`SKILL.md` Reader Drawer), modal `Ctrl+K`, popover, toast. |
| `--bg-active` | `#24324A` | Item navigasi atau baris skill yang sedang aktif/terpilih. |
| `--bg-code` | `#090E1A` | Blok kode dan tampilan `Raw Markdown` di dalam `Reader Drawer`. |
| `--border-subtle` | `#1E293B` | Garis pemisah struktural non-interaktif antarpane dan tepi kartu. |
| `--border-default` | `#334155` | Garis pemisah sekunder (header tabel, pemisah bagian di dalam drawer). |
| `--border-control` | `#7C8CA4` | Batas kontrol interaktif (input, tombol outline, checkbox, toggle); kontras >= 3,77:1 di seluruh surface. |
| `--text-primary` | `#F8FAFC` | Judul halaman, nama pack/skill, teks utama markdown. |
| `--text-secondary` | `#CBD5E1` | Ringkasan/deskripsi, label metadata, path folder. |
| `--text-muted` | `#94A3B8` | Timestamp, hitungan jumlah, placeholder input, teks bantuan. |
| `--text-on-accent` | `#0F172A` | Teks di atas tombol berisi `--accent` (`#22C55E`) atau `--accent-hover` (`#4ADE80`). |
| `--accent` | `#22C55E` | Tombol aksi utama (`Salin Prompt Pemicu`), indikator navigasi aktif, tab indeks logo. |
| `--accent-hover` | `#4ADE80` | State hover aksen, teks aksen terang, dan warna **focus-visible ring**. |
| `--accent-text` | `#4ADE80` | Teks status `Aktif memantau` / `Identik` di atas latar tint hijau gelap. |
| `--accent-subtle` | `#0C291B` | Latar tint status ok/aktif/identik. |
| `--accent-border` | `#16A34A` | Batas badge ok/aktif/identik (kontras >= 4,72:1 di atas `--accent-subtle`). |
| `--status-warn-text` | `#FBBF24` | Teks/ikon `Berbeda isi`, `Menghubungkan ulang`, dan `Frontmatter perlu dicek`. |
| `--status-warn-bg` | `#291E08` | Latar tint badge peringatan. |
| `--status-warn-border` | `#D97706` | Batas badge peringatan. |
| `--status-err-text` | `#F87171` | Teks/ikon `Terhenti / Error` dan gagal baca file. |
| `--status-err-bg` | `#2A1216` | Latar tint badge/banner error. |
| `--status-err-border` | `#DC2626` | Batas badge/banner error. |
| `--status-info-text` | `#93C5FD` | Teks/ikon lencana `Mirror` dan penanda read-only informatif. |
| `--status-info-bg` | `#102238` | Latar tint badge info/mirror. |
| `--status-info-border` | `#3B82F6` | Batas badge info/mirror. |

### Verifikasi Kontras WCAG 2.1 (70 Pasangan Dihitung Secara Matematis)

Seluruh 70 pasangan di bawah dihitung menggunakan rumus luminansi relatif WCAG 2.1. Ambang lulus: **>= 4,5:1** untuk teks normal dan **>= 3,0:1** untuk batas komponen UI non-teks serta focus ring. Ringkasan: **51 pasangan teks** (`min 5,02:1`, `max 18,42:1`), **19 pasangan batas UI/focus** (`min 3,63:1`, `max 10,90:1`), **0 kegagalan**.

| Pasangan (Foreground di atas Background) | Rasio | Standar | Status |
| --- | ---: | ---: | --- |
| `--text-primary` (`#F8FAFC`) / `--bg-canvas` (`#0F172A`) | **17,06:1** | >= 4,5:1 | PASS |
| `--text-primary` (`#F8FAFC`) / `--bg-sidebar` (`#0B1120`) | **18,00:1** | >= 4,5:1 | PASS |
| `--text-primary` (`#F8FAFC`) / `--bg-inset` (`#0A101E`) | **18,15:1** | >= 4,5:1 | PASS |
| `--text-primary` (`#F8FAFC`) / `--bg-surface` (`#162032`) | **15,60:1** | >= 4,5:1 | PASS |
| `--text-primary` (`#F8FAFC`) / `--bg-surface-hover` (`#1C2940`) | **13,93:1** | >= 4,5:1 | PASS |
| `--text-primary` (`#F8FAFC`) / `--bg-elevated` (`#1B2336`) | **14,98:1** | >= 4,5:1 | PASS |
| `--text-primary` (`#F8FAFC`) / `--bg-active` (`#24324A`) | **12,31:1** | >= 4,5:1 | PASS |
| `--text-primary` (`#F8FAFC`) / `--bg-code` (`#090E1A`) | **18,42:1** | >= 4,5:1 | PASS |
| `--text-secondary` (`#CBD5E1`) / `--bg-canvas` (`#0F172A`) | **12,02:1** | >= 4,5:1 | PASS |
| `--text-secondary` (`#CBD5E1`) / `--bg-sidebar` (`#0B1120`) | **12,68:1** | >= 4,5:1 | PASS |
| `--text-secondary` (`#CBD5E1`) / `--bg-inset` (`#0A101E`) | **12,79:1** | >= 4,5:1 | PASS |
| `--text-secondary` (`#CBD5E1`) / `--bg-surface` (`#162032`) | **10,99:1** | >= 4,5:1 | PASS |
| `--text-secondary` (`#CBD5E1`) / `--bg-surface-hover` (`#1C2940`) | **9,82:1** | >= 4,5:1 | PASS |
| `--text-secondary` (`#CBD5E1`) / `--bg-elevated` (`#1B2336`) | **10,55:1** | >= 4,5:1 | PASS |
| `--text-secondary` (`#CBD5E1`) / `--bg-active` (`#24324A`) | **8,68:1** | >= 4,5:1 | PASS |
| `--text-muted` (`#94A3B8`) / `--bg-canvas` (`#0F172A`) | **6,96:1** | >= 4,5:1 | PASS |
| `--text-muted` (`#94A3B8`) / `--bg-sidebar` (`#0B1120`) | **7,34:1** | >= 4,5:1 | PASS |
| `--text-muted` (`#94A3B8`) / `--bg-inset` (`#0A101E`) | **7,41:1** | >= 4,5:1 | PASS |
| `--text-muted` (`#94A3B8`) / `--bg-surface` (`#162032`) | **6,36:1** | >= 4,5:1 | PASS |
| `--text-muted` (`#94A3B8`) / `--bg-surface-hover` (`#1C2940`) | **5,69:1** | >= 4,5:1 | PASS |
| `--text-muted` (`#94A3B8`) / `--bg-elevated` (`#1B2336`) | **6,11:1** | >= 4,5:1 | PASS |
| `--text-muted` (`#94A3B8`) / `--bg-active` (`#24324A`) | **5,02:1** | >= 4,5:1 | PASS |
| `--text-muted` (`#94A3B8`) / `--bg-code` (`#090E1A`) | **7,52:1** | >= 4,5:1 | PASS |
| `--text-on-accent` (`#0F172A`) / `--accent` (`#22C55E`) | **7,83:1** | >= 4,5:1 | PASS |
| `--text-on-accent` (`#0F172A`) / `--accent-hover` (`#4ADE80`) | **10,25:1** | >= 4,5:1 | PASS |
| `--accent` (`#22C55E`) / `--bg-canvas` (`#0F172A`) | **7,83:1** | >= 4,5:1 | PASS |
| `--accent` (`#22C55E`) / `--bg-sidebar` (`#0B1120`) | **8,26:1** | >= 4,5:1 | PASS |
| `--accent` (`#22C55E`) / `--bg-surface` (`#162032`) | **7,16:1** | >= 4,5:1 | PASS |
| `--accent` (`#22C55E`) / `--bg-elevated` (`#1B2336`) | **6,88:1** | >= 4,5:1 | PASS |
| `--accent-hover` (`#4ADE80`) / `--bg-canvas` (`#0F172A`) | **10,25:1** | >= 4,5:1 | PASS |
| `--accent-hover` (`#4ADE80`) / `--bg-sidebar` (`#0B1120`) | **10,81:1** | >= 4,5:1 | PASS |
| `--accent-hover` (`#4ADE80`) / `--bg-surface` (`#162032`) | **9,37:1** | >= 4,5:1 | PASS |
| `--accent-hover` (`#4ADE80`) / `--bg-surface-hover` (`#1C2940`) | **8,37:1** | >= 4,5:1 | PASS |
| `--accent-hover` (`#4ADE80`) / `--bg-elevated` (`#1B2336`) | **8,99:1** | >= 4,5:1 | PASS |
| `--accent-hover` (`#4ADE80`) / `--bg-active` (`#24324A`) | **7,39:1** | >= 4,5:1 | PASS |
| `--accent-text` (`#4ADE80`) / `--accent-subtle` (`#0C291B`) | **8,94:1** | >= 4,5:1 | PASS |
| `--status-warn-text` (`#FBBF24`) / `--status-warn-bg` (`#291E08`) | **9,80:1** | >= 4,5:1 | PASS |
| `--status-warn-text` (`#FBBF24`) / `--bg-canvas` (`#0F172A`) | **10,69:1** | >= 4,5:1 | PASS |
| `--status-warn-text` (`#FBBF24`) / `--bg-sidebar` (`#0B1120`) | **11,28:1** | >= 4,5:1 | PASS |
| `--status-warn-text` (`#FBBF24`) / `--bg-surface` (`#162032`) | **9,78:1** | >= 4,5:1 | PASS |
| `--status-warn-text` (`#FBBF24`) / `--bg-elevated` (`#1B2336`) | **9,39:1** | >= 4,5:1 | PASS |
| `--status-err-text` (`#F87171`) / `--status-err-bg` (`#2A1216`) | **6,34:1** | >= 4,5:1 | PASS |
| `--status-err-text` (`#F87171`) / `--bg-canvas` (`#0F172A`) | **6,45:1** | >= 4,5:1 | PASS |
| `--status-err-text` (`#F87171`) / `--bg-sidebar` (`#0B1120`) | **6,81:1** | >= 4,5:1 | PASS |
| `--status-err-text` (`#F87171`) / `--bg-surface` (`#162032`) | **5,90:1** | >= 4,5:1 | PASS |
| `--status-err-text` (`#F87171`) / `--bg-elevated` (`#1B2336`) | **5,66:1** | >= 4,5:1 | PASS |
| `--status-info-text` (`#93C5FD`) / `--status-info-bg` (`#102238`) | **8,90:1** | >= 4,5:1 | PASS |
| `--status-info-text` (`#93C5FD`) / `--bg-canvas` (`#0F172A`) | **9,90:1** | >= 4,5:1 | PASS |
| `--status-info-text` (`#93C5FD`) / `--bg-sidebar` (`#0B1120`) | **10,44:1** | >= 4,5:1 | PASS |
| `--status-info-text` (`#93C5FD`) / `--bg-surface` (`#162032`) | **9,05:1** | >= 4,5:1 | PASS |
| `--status-info-text` (`#93C5FD`) / `--bg-elevated` (`#1B2336`) | **8,69:1** | >= 4,5:1 | PASS |
| `--border-control` (`#7C8CA4`) / `--bg-canvas` (`#0F172A`) | **5,22:1** | >= 3,0:1 | PASS |
| `--border-control` (`#7C8CA4`) / `--bg-sidebar` (`#0B1120`) | **5,51:1** | >= 3,0:1 | PASS |
| `--border-control` (`#7C8CA4`) / `--bg-inset` (`#0A101E`) | **5,56:1** | >= 3,0:1 | PASS |
| `--border-control` (`#7C8CA4`) / `--bg-surface` (`#162032`) | **4,77:1** | >= 3,0:1 | PASS |
| `--border-control` (`#7C8CA4`) / `--bg-surface-hover` (`#1C2940`) | **4,27:1** | >= 3,0:1 | PASS |
| `--border-control` (`#7C8CA4`) / `--bg-elevated` (`#1B2336`) | **4,58:1** | >= 3,0:1 | PASS |
| `--border-control` (`#7C8CA4`) / `--bg-active` (`#24324A`) | **3,77:1** | >= 3,0:1 | PASS |
| `--border-control` (`#7C8CA4`) / `--bg-code` (`#090E1A`) | **5,64:1** | >= 3,0:1 | PASS |
| `--accent-border` (`#16A34A`) / `--accent-subtle` (`#0C291B`) | **4,72:1** | >= 3,0:1 | PASS |
| `--status-warn-border` (`#D97706`) / `--status-warn-bg` (`#291E08`) | **5,14:1** | >= 3,0:1 | PASS |
| `--status-err-border` (`#DC2626`) / `--status-err-bg` (`#2A1216`) | **3,63:1** | >= 3,0:1 | PASS |
| `--status-info-border` (`#3B82F6`) / `--status-info-bg` (`#102238`) | **4,37:1** | >= 3,0:1 | PASS |
| `Focus ring` (`#4ADE80`) / `--bg-canvas` (`#0F172A`) | **10,25:1** | >= 3,0:1 | PASS |
| `Focus ring` (`#4ADE80`) / `--bg-sidebar` (`#0B1120`) | **10,81:1** | >= 3,0:1 | PASS |
| `Focus ring` (`#4ADE80`) / `--bg-inset` (`#0A101E`) | **10,90:1** | >= 3,0:1 | PASS |
| `Focus ring` (`#4ADE80`) / `--bg-surface` (`#162032`) | **9,37:1** | >= 3,0:1 | PASS |
| `Focus ring` (`#4ADE80`) / `--bg-surface-hover` (`#1C2940`) | **8,37:1** | >= 3,0:1 | PASS |
| `Focus ring` (`#4ADE80`) / `--bg-elevated` (`#1B2336`) | **8,99:1** | >= 3,0:1 | PASS |
| `Focus ring` (`#4ADE80`) / `--bg-active` (`#24324A`) | **7,39:1** | >= 3,0:1 | PASS |

---

## 3. Typography (`hermesagent.com` + `ui-ux-pro-max`)

### Pasangan Tiga Huruf (R-06, R-31)
Mengadaptasi langsung struktur tipografi terverifikasi dari `https://hermesagent.com/` (`Oswald` + `Mona Sans` open-source, menggantikan font komersial `Aeonik Fono Pro TRIAL` agar 100% legal, tersedia di Google Fonts dan Figma, serta terverifikasi di `ui-ux-pro-max/data/google-fonts.csv`) ditambah `JetBrains Mono` dari `ui-ux-pro-max` untuk kode dan path lokal. Karena aplikasi berjalan 100% offline (`NFR-02`), ketiga file font **wajib di-bundle lokal (self-hosted `.woff2`)** tanpa request CDN eksternal saat runtime (`R-40`).

- **Display / Heading / Angka Utama (`--font-heading`):** `Oswald` (weights 400, 500, 600; fallback: `"Segoe UI Condensed", "Arial Narrow", sans-serif`).
  - *Alasan (R-06, R-31):* Memberi siluet condensed tajam khas `hermesagent.com` untuk judul halaman (`BERANDA`, `KATALOG PACK`, `SUPERPOWERS`), wordmark `AGY SKILL VAULT`, header rak, dan angka jumlah besar tanpa menguras lebar horizontal di layout padat.
- **Body / UI / Prose Markdown (`--font-body`):** `Mona Sans` (variable `wdth 75..125`, `wght 200..900`; pakai weights 400, 500, 600; fallback: `"Segoe UI", system-ui, sans-serif`).
  - *Alasan (R-06, R-31):* Grotesque open-source yang dipakai `hermesagent.com`, jernih untuk bahasa Indonesia campur istilah Inggris pada 13px sampai 15px, serta lebih humanis dan berkarakter dibanding Inter/Geist default.
- **Slugs, Paths, Code & Keycaps (`--font-mono`):** `JetBrains Mono` (weights 400, 500, 600; fallback: `"Cascadia Mono", ui-monospace, monospace`).
  - *Alasan (R-06, R-31):* Rekomendasi `ui-ux-pro-max` untuk developer tooling; memisahkan jelas `0/O` dan `1/l/I` pada path Windows, slug skill (`ui-ux-pro-max`, `ppki-ipb`), ketidakcocokan folder vs frontmatter (88 kasus), raw YAML, blok kode, serta keycap `Ctrl+K`. **Tidak** dipakai untuk judul halaman besar.

### Skala Tipografi (Fluid & Zoom-Safe)
Menggunakan `rem` agar zoom 200% tidak terpotong (`antislop-human`, WCAG 1.4.4). Terapkan `font-variant-numeric: tabular-nums` pada angka jumlah skill, ukuran byte, nomor baris, versi, dan hitungan hari tidak aktif.

| Peran | Font Family | Ukuran (`rem` / `px`) | Berat | Line-Height | Letter-Spacing | Catatan |
| --- | --- | --- | --- | --- | --- | --- |
| Judul halaman (`h1`) | `Oswald` | `clamp(1.5rem, 1.35rem + 0.5vw, 1.75rem)` (24px hingga 28px) | 600 | 1,15 | `-0.02em` | Judul `Beranda`, `Katalog Pack`, atau nama pack di drill-down. |
| Angka KPI / hitung besar | `Oswald` | `1.5rem` (24px) | 500 | 1,1 | `-0.03em` | Count besar (`62`, `284`, `318`, `15`), `tabular-nums`. |
| Judul bagian / rak (`h2`) | `Oswald` | `1.125rem` (18px) | 500 | 1,25 | `-0.015em` | Header rak `Sering Dipakai`, `Direkomendasikan`, `Jarang / Lama Tidak Dipakai`. |
| Judul kartu / drawer (`h3`) | `Mona Sans` | `0.9375rem` (15px) | 600 | 1,35 | `-0.005em` | Nama pack/skill pada kartu dan header drawer agar tetap enak dibaca untuk slug panjang. |
| Teks isi / markdown (`body`) | `Mona Sans` | `0.875rem` (14px) | 400 | 1,55 | `0` | Deskripsi ringkas & paragraf `SKILL.md` (reader naik ke `0.9375rem` / `lh 1.65` saat expand). |
| Label UI / navigasi | `Mona Sans` | `0.8125rem` (13px) | 500 | 1,4 | `0` | Item sidebar, tombol, filter, baris tabel. |
| Metadata / badge / helper | `Mona Sans` | `0.75rem` (12px) | 500 | 1,35 | `0.01em` | Badge fungsional, alasan 1 baris rekomendasi, helper state. |
| Label grup sidebar | `Oswald` | `0.6875rem` (11px) | 500 | 1,3 | `0.06em` | Label tenang (`NAVIGASI`, `KATEGORI`, `PLUGIN`) dengan warna `--text-muted` (kontras >= 5,02:1). |
| Slug, kode, YAML, keycap | `JetBrains Mono` | `0.8125rem` (13px) | 400 | 1,55 | `0` | Blok `<pre>` (`overflow-x: auto`), path Windows, keycap `Ctrl+K` (`11px` medium). |

### Keterbacaan `SKILL.md` Panjang (hingga 1.500 baris / 102.665 byte)
- Kolom baca markdown dibatasi `max-width: 72ch` (`60ch` sampai `75ch`, sesuai `ui-ux-pro-max` §5/§6).
- Heading `h1`/`h2` di dalam konten markdown `SKILL.md` memakai `Oswald` (ukuran proporsional) dengan garis bawah `--border-subtle`; paragraf dan daftar memakai `Mona Sans` dengan `overflow-wrap: anywhere` untuk URL/path panjang tanpa spasi.
- Tabel GFM dibungkus `overflow-x: auto` lokal agar tidak memicu horizontal overflow pada layar sempit.
- Seluruh 239/318 file dengan Unicode non-ASCII dirender UTF-8 penuh. Untuk file terbesar (`custom:ppki-ipb` 102.665 byte, `vercel-sandbox` 1.500 baris), gunakan scroll container independen di dalam drawer tanpa animasi per-baris.

---

## 4. Spacing, Layout & Breakpoints (`ui-ux-pro-max` Density `8/10` App Shell)

### Skala Spasi (Density 8/10 dari `MASTER.md`)
`--space-xs: 2px`, `--space-sm: 4px`, `--space-md: 8px`, `--space-lg: 12px`, `--space-xl: 16px`, `--space-2xl: 24px`, `--space-3xl: 32px`.
Whitespace menjadi struktur pemisah (`RHYTHM 2`): jarak antar rak di `Beranda` (`24px` sampai `32px`) lebih lega daripada celah antarkartu (`12px`), sehingga alur baca terasa cepat dan tertata tanpa kotak pembatas berlapis.

### Geometri Shell Aplikasi Desktop

| Area Shell | Dimensi Default (`1440px+`) | Peran & Batas |
| --- | --- | --- |
| **Title / Top Bar** | Tinggi `52px` (sticky) | Tombol collapse sidebar (`aria-expanded`), trigger pencarian global `Ctrl+K` (max `440px`), toggle mode tampilan (`Tampilan Grup / Pack` vs `Semua Skill`), tombol `Pindai Ulang`. |
| **Left Sidebar** | Lebar `244px` (collapsed: `56px` mode ikon + tooltip + `aria-label`) | Latar `--bg-sidebar`, border kanan `1px solid --border-subtle`. Header brand menampilkan `assets/logo.png` (`24x24px`) + wordmark `Oswald` `AGY SKILL VAULT`. Grup: `NAVIGASI` (`Beranda`, `Katalog Pack` `62`, `Semua Skill` `284`, `Dipin`), `KATEGORI` (9 kategori otomatis inkl. `UI & Design` `43/58` + kategori kustom), `PLUGIN` (27 plugin dengan logo/monogram + count), tautan bawah `Cadangan Metadata` / `Metadata Yatim`. |
| **Main Canvas** | Fleksibel (`min-width: 0`), padding `20px 24px`, max content width `1240px` | Latar `--bg-canvas`. Menampung `Beranda` (3 rak), `Katalog Pack` (default **62** kartu tingkat atas setelah penambahan `ui-ux-pro-max`), `Semua Skill (Datar)` (**284** primary / **318** raw), `Pack Drill-Down`, `Dipin`, atau hasil filter. |
| **Right Detail Drawer (`SKILL.md` Reader)** | Lebar `min(580px, 46vw)` (expand opsional hingga `min(820px, 68vw)`) | Slide-over di atas tepi kanan (`--bg-elevated`, border kiri `1px solid --border-default`, shadow drawer). Tombol tutup `Esc` mengembalikan fokus ke pemicu (`ui-ux-pro-max` Modal Dialog Focus). |
| **Bottom Watcher Status Bar** | Tinggi `32px` (penuh di bawah shell) | Latar `--bg-sidebar`, border atas `1px solid --border-subtle`. Status watcher jujur (`Aktif memantau`, `Memindai...`, `Menghubungkan ulang...`, `Terhenti / Error`), ringkasan inventaris nyata (`3 direktori · 284 entri utama (318 total)`), waktu pemindaian terakhir, label `Read-only`. |

*(Mode pengelompokan `Tampilan Grup / Pack` yang didukung seluruhnya tanpa ubah komponen: **62** rekomendasi default [18 pack plugin + 9 plugin tunggal + 1 pack `Antigravity Built-in` + 34 skill `custom` datar termasuk `ui-ux-pro-max`], **56** melipat 6 duplikat `custom/ponytail*`, **38** mengelompokkan 5 keluarga `custom`, atau **82** built-in dan custom datar.)*

### Reflow & Breakpoints (R-03, `antislop-layoutmobile`, `ui-ux-pro-max` §5)

| Rentang Lebar Jendela | Konfigurasi Shell | Grid `Pack Card` / `Direkomendasikan` | Perilaku `Reader Drawer` |
| --- | --- | --- | --- |
| `>= 1440px` (Desktop penuh) | Sidebar `244px` terbuka + Main Canvas | `repeat(auto-fill, minmax(256px, 1fr))` (3 hingga 4 kolom) | Slide-over kanan `580px`, kanvas kiri tetap terlihat. |
| `1280px` sampai `1439px` (Laptop standar) | Sidebar `232px` terbuka + Main Canvas | `repeat(auto-fill, minmax(244px, 1fr))` (3 kolom) | Slide-over kanan `540px` dengan scrim tipis. |
| `1024px` sampai `1279px` (Laptop kompak) | Sidebar ciut otomatis ke `56px` (bisa diperluas manual) | 2 hingga 3 kolom (`minmax(236px, 1fr)`) | Overlay kanan `min(560px, 60vw)` + `Esc`. |
| `768px` sampai `1023px` (Split-screen setengah layar) | Sidebar menjadi off-canvas sheet (dipicu tombol berlabel `Menu`) | 2 kolom (`minmax(220px, 1fr)`); rak `Jarang Dipakai` tetap 1 kolom | Sheet tinggi penuh `min(100vw - 48px, 640px)`. |
| `<= 767px` (Jendela sangat sempit, uji hingga `640px` dan `375px`) | Top bar rapat + `Menu` sheet berlabel; status bar diringkas | **1 kolom penuh** (`minmax(0, 1fr)`), padding kanvas `16px` | **100% lebar layar** dengan tombol `Kembali` jelas. |

### Aturan Anti-Overflow & Target Klik/Sentuh
- Seluruh flex/grid child memakai `min-width: 0` sehingga path panjang dan slug tidak pernah memicu horizontal scroll halaman.
- Target klik/sentuh minimum **`44x44px`** dengan jarak antar target minimal **`8px`** pada viewport sempit (`<= 1023px`, sesuai `ui-ux-pro-max` §2 dan R-03). Desktop lebar menjaga baris padat minimal `40px` hingga `44px`.
- Ruang bawah kanvas diberi `padding-bottom: 48px` (reserve ruang di atas status bar `32px`) agar item terakhir tidak tertutup.
- Skala `z-index` eksplisit: base `0`, sticky header `10`, sidebar sheet `20`, `Reader Drawer` `30`, modal `Ctrl+K` `40`, toast `50`.

---

## 5. Shape & Elevation

### Skala Border-Radius (R-11)

| Token | Nilai | Dipakai Pada |
| --- | --- | --- |
| `--radius-xs` | `2px` | Penanda vertikal aktif `2px`, inline `<code>` kecil. |
| `--radius-sm` | `4px` | Badge status fungsional (`Identik`, `Berbeda isi`, `Mirror`), tag kustom, keycap `Ctrl+K`, checkbox. |
| `--radius-md` | `6px` | Tombol aksi, input pencarian, item sidebar aktif, segmen toggle, wadah logo plugin (`aspect-square`). |
| `--radius-lg` | `8px` | `Pack Card`, kartu skill, kartu rekomendasi, blok kode `<pre>`, toast. |
| `--radius-xl` | `10px` | Dialog pencarian `Ctrl+K`, modal ekspor/impor JSON, dialog konfirmasi. |
| `--radius-full` | `9999px` | **Hanya** titik indikator status watcher `8px` statis di sebelah label teks. |

### Elevasi & Hairline Border (R-12)
Kartu duduk **datar (flat)** menggunakan kontras tonal `#162032` di atas `#0F172A` dan border `1px` `#1E293B` (berubah ke `--border-control` `#7C8CA4` saat hover) sehingga 62 kartu tidak terlihat melayang semua:

| Level | Shadow Token | Penggunaan | Alasan Elevasi (R-12) |
| --- | --- | --- | --- |
| `0` (Datar) | `none` | Kanvas, sidebar, `Pack Card`, kartu skill, baris `Jarang Dipakai`. | Menjaga bidik mata tenang saat memindai puluhan kartu. |
| `1` (Terangkat ringan) | `0 4px 12px rgba(2, 6, 23, 0.40)` | Toast umpan balik, dropdown filter/sort, popover ambang hari. | Memisahkan menu sementara dari konten di bawahnya. |
| `2` (Overlay fokus) | `-10px 0 28px rgba(2, 6, 23, 0.52)` (drawer) / `0 20px 44px rgba(2, 6, 23, 0.65)` (`Ctrl+K`) | `Reader Drawer` kanan, modal `Ctrl+K`. | Menegaskan lapisan kerja fokus sementara yang ditutup dengan `Esc`. |

### Glassmorphism, Glow & Latar (R-07, R-10, R-13)
- **Glassmorphism (R-10):** Tidak dipakai di sidebar, kartu, top bar, maupun drawer. Backdrop scrim modal `Ctrl+K` memakai `rgba(6, 10, 18, 0.68)` (opsional `backdrop-filter: blur(2px)` pada **1** elemen modal overlay itu saja, sesuai batas `antislop` dan `ui-ux-pro-max` `blur-purpose`).
- **Glow (R-13):** **0 glow dekoratif** (aturan `text-shadow` glow pada output mentah `ui-ux-pro-max` sengaja dinonaktifkan). Fokus keyboard memakai `outline: 2px solid var(--accent-hover)` tajam.
- **Background Grid/Dots (R-07):** **Dilarang.** Seluruh bidang berupa warna solid OLED matte.

---

## 6. Motion & Interaction

### Selaras `MOTION 1` / `ui-ux-pro-max` Motion `2/10` (Subtle) & Aturan `default-web-stack`
Menggabungkan preset **Scroll Reveal (Subtle)** dari `ui-ux-pro-max` (`--domain gsap`) dengan disiplin anti-bentrok `default-web-stack`:

| Pustaka | Peran Tepat (Tidak Tumpang Tindih) | Elemen Target | Tujuan UX (R-19) |
| --- | --- | --- | --- |
| **Lenis** | Smooth scrolling beredaman rendah (`lerp: 0.14`, `duration: 0.55s`) **hanya** pada wrapper gulir utama kanvas `Beranda` / `Katalog`. **Dimatikan** di dalam `Reader Drawer` agar `Ctrl+F` dan gulir cepat 1.500 baris tetap instan. | Wrapper `[data-scroll="canvas"]` | Menghaluskan gulir roda mouse pada daftar panjang. |
| **GSAP + ScrollTrigger** | Disinkronkan ke Lenis (`lenis.on('scroll', ScrollTrigger.update)` dan `gsap.ticker`). Menggunakan preset `ui-ux-pro-max` Subtle (`y: 10`, `opacity: 0`, `duration: 0.3s`, `ease: 'power1.out'`, `toggleActions: 'play none none reverse'`) **hanya** pada blok bagian katalog/beranda di bawah fold (bukan per-kartu dalam grid 62 pack agar filtering tidak berkedip!), plus indikator progress/garis bawah sticky header `Pack Drill-Down`. | Kontainer section non-kritis & border sticky header / reading bar | Memberi orientasi posisi gulir yang tenang tanpa terasa lambat. |
| **Motion** | Transisi state diskret komponen: buka/tutup `Reader Drawer`, tampil/tutup modal `Ctrl+K`, perpindahan tab (`Dokumen`/`Bundle`/`Kurasi`), `layoutId` indikator segmented toggle, enter/exit toast. Durasi masuk `180ms`, keluar lebih cepat `120ms` (`exit-faster-than-enter`), easing `[0.22, 1, 0.36, 1]`. | Drawer, modal `Ctrl+K`, tab, toast, toggle aktif | Memperjelas arah asal/tujuan saat berpindah konteks. |

### Snippet Referensi GSAP + `prefers-reduced-motion` (`ui-ux-pro-max`)
```js
gsap.registerPlugin(ScrollTrigger);
const mm = gsap.matchMedia();

mm.add("(prefers-reduced-motion: no-preference)", () => {
  // Subtle section reveal only (never individual cards in filterable grid)
  gsap.from("[data-section-reveal]", {
    opacity: 0,
    y: 10,
    duration: 0.3,
    ease: "power1.out",
    scrollTrigger: {
      trigger: "[data-section-reveal]",
      start: "top 92%",
      toggleActions: "play none none reverse",
    },
  });
});
```

### Aturan Anti-Bentrok & Fallback
1. Lenis mengelola `scrollTop`; GSAP ScrollTrigger hanya menyentuh `data-section-reveal` dan garis sticky header; Motion hanya mengelola mount/unmount dan `transform` overlay/drawer/toast. **Tidak pernah** menganimasikan properti yang sama pada elemen yang sama dengan dua pustaka.
2. Under `prefers-reduced-motion: reduce`: Lenis tidak diinisialisasi, GSAP `matchMedia` melewati tween dan langsung merender state akhir terbaca, Motion dibungkus `<MotionConfig reducedMotion="user">`, dan blok CSS `@media (prefers-reduced-motion: reduce)` menonaktifkan transisi non-esensial.

### Aksesibilitas Keyboard & Affordance (R-32, R-39, `ui-ux-pro-max` UX Results)
- Base CSS menetapkan `cursor: pointer` pada seluruh kontrol aktif dan `cursor: not-allowed` pada kontrol disabled (`disabled` / `aria-disabled="true"`).
- **Modal Dialog Focus (`Ctrl+K` dan `Reader Drawer` overlay):** Fokus pindah ke input/tombol pertama saat terbuka, `Tab`/`Shift+Tab` terperangkap di dalam dialog saat terbuka, `Esc` menutup dialog, dan **fokus dikembalikan ke elemen pemanggil** saat ditutup.
- **Focus Not Obscured:** Sticky header `52px` dan status bar `32px` dilengkapi `scroll-padding-top: 64px` / `scroll-padding-bottom: 48px` agar elemen fokus keyboard tidak pernah tertutup bilah tetap.
- Pintasan global: `Ctrl+K` atau `/` (buka pencarian), `Tab`/`Shift+Tab`, panah navigasi daftar, `Enter` (buka), `Space` (toggle), `Esc` (tutup bertingkat).
- Focus ring: `outline: 2px solid var(--accent-hover); outline-offset: 2px` pada `:focus-visible`.

---

## 7. Components

### 7.1 Navigation Shell & Global Command Search (`Ctrl+K`)
- **Left Sidebar (`244px`):**
  - Header brand: `<img src="assets/logo.png" width="24" height="24" alt="Logo AGY Skill Vault">` (dua kartu arsip bertumpuk `#F8FAFC` dengan tab `#22C55E` di atas `#0F172A`) + wordmark **`Oswald`** `AGY SKILL VAULT`.
  - Grup `NAVIGASI`: `Beranda`, `Katalog Pack` (`62`), `Semua Skill` (`284`), `Dipin` (dinamis dari DB lokal).
  - Grup `KATEGORI`: 9 kategori otomatis (`Science & Research` 70, `Cloud, Backend & DevOps` 56/66, `UI & Design` 43/58 termasuk `ui-ux-pro-max`, `Coding & Web` 36/42, `AI, Agents & System` 26, `Video & Motion` 18/20, `Academic & Writing` 16, `Slides & Presentations` 10/11, `Productivity & Workspace` 9) + kategori kustom pengguna.
  - Grup `PLUGIN`: daftar 27 plugin (`accordion` dapat dilipat) dengan logo mini `16x16px` (atau monogram `PT` untuk `ponytail`).
  - State aktif: latar `--bg-active`, teks `--text-primary` (600), dan garis vertikal `2px` `--accent` (`#22C55E`) di sisi kiri. Tetap jelas saat sidebar diciutkan ke `56px`.
- **Command Search Modal (`Ctrl+K`):**
  - Lebar `min(680px, 92vw)`, tinggi maks `72vh`, `role="dialog"`, `aria-modal="true"`.
  - Mencari menembus seluruh 284 primary / 318 raw `SKILL.md` di dalam semua pack (nama, deskripsi, plugin, tag, catatan pribadi, isi penuh).
  - Baris hasil: nama skill (`Mona Sans` 600), **lencana parent pack** (`superpowers`, `figma`, `Custom`, `Antigravity Built-in`), penanda bagian cocok (`Cocok di: isi SKILL.md` / `catatan pribadi`), dan aksi `Enter` (lompat ke drawer) atau `Buka Pack`.

### 7.2 Home Page (`Beranda`) dengan 3 Rak Berbeda Komposisi
1. **Rak 1 (Atas): `Sering Dipakai`**
   - *Data:* Sinyal interaksi lokal nyata di DB aplikasi (salinan, buka detail, buka Explorer/editor, kebaruan) + skill dipin.
   - *Layout aktif:* Strip/grid kompak maks 6 kartu horizontal (`min-height: 92px`) dengan ikon/logo pack, nama skill, `PushPin` (fill `#22C55E` bila dipin), dan angka interaksi jujur ringkas (`[N] dibuka · [N] disalin`).
   - *Cold-start state jujur (0 riwayat):* Satu kartu horizontal lebar penuh berlatar `--bg-surface` dengan border dashed `--border-default` bertuliskan `Belum ada riwayat pemakaian lokal`, satu kalimat penjelasan bahwa aplikasi tidak membaca log Antigravity maupun clipboard sistem, plus 2 tombol nyata: `Buka Katalog Pack` (primer `--accent`) dan `Lihat Skill Custom` (sekunder outline). **Nol angka/timestamp fiktif.**
2. **Rak 2 (Tengah): `Direkomendasikan`**
   - *Data:* Aturan deterministik transparan (skill baru ditambah/berubah di disk seperti `ui-ux-pro-max`, skill `custom` belum dibuka, atau skill serumpun dari kategori/pack skill yang dipin).
   - *Layout:* Grid 2 hingga 3 kolom kartu menengah (`min-height: 132px`) tanpa tumpukan tepi atas, dengan **strip alasan nyata 1 baris** di footer kartu (`Baru ditambahkan di disk`, `Skill custom belum dibuka`, `Satu pack dengan superpowers`). Tombol cepat `Salin Prompt` selalu dapat dijangkau keyboard dan tetap terlihat di viewport sempit (bukan hover-only).
3. **Rak 3 (Bawah): `Jarang / Lama Tidak Dipakai`**
   - *Data:* Skill dengan `last_used_at` melewati ambang yang dapat dikonfigurasi (default **30 hari**, popover: `14 / 30 / 60 / 90 hari`) atau belum pernah dibuka/disalin di aplikasi.
   - *Layout:* **Daftar baris padat satu kolom** (dipisahkan hairline `--border-subtle`) agar kontras ritme dari rak di atasnya.
   - *Anatomi baris:* Nama skill + parent pack/sumber (`JetBrains Mono`) + label jujur wajib (`Belum pernah dibuka di aplikasi` atau `Terakhir dipakai [N] hari lalu`) + 2 tombol eksplisit: `Buka` dan `Sembunyikan dari pengingat` (dengan tautan `Lihat [N] disembunyikan` di header rak).

### 7.3 Unified Plugin/Pack Card (Default `Katalog Pack`)
- Mewakili 18 plugin multi-skill (`vercel-plugin` 40/50, `figma` 20/38, `superpowers` 15, `canva` 15, `scientific-literature` 19, dll.) serta pack opsional (`Antigravity Built-in` 21).
- **Ciri visual pembeda (R-14):** Tepi atas bertumpuk 2 lapis tipis (pseudo-element `height: 4px`, latar `--bg-active`, border `--border-default`, tanpa glow) yang selaras dengan bentuk logo `assets/logo.png`.
- **Anatomi:** Logo asli plugin `36x36px` (`width`/`height` eksplisit, wadah `--bg-inset`) atau monogram bersih (`PT` untuk `ponytail`, `AB` untuk `Antigravity Built-in`) + pill hitungan `JetBrains Mono tabular-nums` (`15 skill`, atau `20 skill` + `+18 mirror` bila toggle mirror aktif) + nama pack (`Mona Sans` 600, 15px) + ringkasan 2 baris + kategori utama & versi (`plugin · v7.0.2`).
- Seluruh kartu adalah kontrol `<button>`/`<a>` semantik menuju `Pack Drill-Down View`.

### 7.4 Pack Drill-Down View
- **Header Band:** Breadcrumb (`Katalog Pack / superpowers`), logo pack `48x48px`, judul `Oswald` (`h1`), versi & status `enabled` allowlist `config.json`, path Windows (`JetBrains Mono` + `Salin Path` + `Buka di Explorer`), dan deskripsi penuh `plugin.json`.
- **Toolbar Scoped:** Pencarian scoped (`Cari di dalam superpowers...`), chip filter kategori internal (misalnya `figma`: `UI & Design`, `Video & Motion`, `Slides & Presentations`), toggle `Tampilkan salinan mirror`, dan sort dropdown.
- **Isi Pack:** Daftar baris padat seluruh skill di dalam pack (15 skill `superpowers`, dll.) lengkap dengan penanda mismatch folder, badge status nyata, indikator pin/catatan, dan klik baris langsung membuka `Reader Drawer`.

### 7.5 Standalone Skill Card & Compact List Row
Dipakai untuk 9 plugin tunggal, 34 skill `custom` (termasuk `ui-ux-pro-max`, `default-web-stack`, `ppki-ipb`, `bang-motion`, dll.), 21 skill `builtin` (mode 82 / dalam pack), serta mode `Semua Skill (Datar)`.
- **Kartu Standalone (datar, tanpa tumpukan tepi atas):** Ikon/monogram `24x24px` + nama frontmatter (`Mona Sans` 600) + ikon `PushPin` (`weight="fill"` `#22C55E` jika dipin, ghost `regular` saat hover/focus) + sub-baris kondisional `folder: ...` (hanya untuk 88 kasus ketidakcocokan) + ringkasan 2 baris + kategori aktif + **maks 2 badge status data nyata** (`Identik`, `Berbeda isi`, `Mirror`, `Frontmatter perlu dicek`) + indikator `Catatan`.
- **Compact List Row:** Tinggi min `44px`, urutan kolom: (1) Nama skill & mismatch folder, (2) Sumber / Parent pack, (3) Kategori, (4) Badge status nyata, (5) Ukuran / baris `JetBrains Mono tabular-nums`, (6) Aksi cepat (`Salin Prompt`, `Pin`, `Buka`).

### 7.6 Right Slide-Over `SKILL.md` Reader Drawer
- **Header Sticky:** Nama skill (`Oswald` / `Mona Sans` 600), subjudul sumber & versi (`custom:ui-ux-pro-max` / `plugin:superpowers · v7.0.2`), tombol `Expand/Restore`, tombol `Tutup (Esc)`.
- **Baris Aksi Cepat:** Tombol primer `Salin Prompt Pemicu` (`#22C55E` fill, `#0F172A` teks) + tombol sekunder (`Salin Nama`, `Salin Path`, `Buka di Explorer`, `Buka di Editor`) + toggle `Pin` (`PushPin` `fill` hijau saat aktif, `aria-pressed`).
- **3 Tab Internal:**
  1. **Dokumen (`SKILL.md`):** Metadata accordion ringkas (`name`, `folder`, `ukuran`, `baris`, `mtime`, `LF/CRLF`, `license`, `compatibility`, `allowed-tools`, `when_to_use`, `argument-hint`, `disable-model-invocation`, `disable-slash-command`, `homepage`) + toggle `Rendered` / `Raw (Read-only)` + perbandingan salinan duplikat (`Identik` / `Berbeda isi`) + markdown GFM aman dengan tombol `Salin` di tiap blok kode.
  2. **File Bundle (`[N] file`):** Tree/list read-only folder skill (`references/`, `scripts/`, `data/`, `agents/`, `templates/`, `assets/`, `evals/`, sibling file; contoh: `ui-ux-pro-max` memiliki 96 file total). Pratinjau file teks ringan read-only + `Buka di Explorer` (tanpa eksekusi script).
  3. **Kurasi & Catatan (Lokal):** Override kategori (+ `Reset ke otomatis`), editor tag kustom, textarea catatan pribadi tersimpan lokal di DB aplikasi (tidak pernah mengubah `SKILL.md`).

### 7.7 Watcher Status Bar & Toast Feedback
- **Status Bar Bawah (`32px`):**
  - `Aktif memantau`: dot hijau `8px` statis (`#22C55E`, tanpa glow/pulse) + ikon `CheckCircle` + label `Aktif memantau` + waktu scan terakhir (`tabular-nums`).
  - `Memindai...`: ikon `ArrowsClockwise` berputar halus (berhenti pada reduced-motion) + `Memindai 3 direktori...`.
  - `Menghubungkan ulang...`: dot amber `#FBBF24` + `Menghubungkan ulang watcher...` + tombol `Pindai Ulang`.
  - `Terhenti / Error`: dot coral `#F87171` + `Pemantauan terhenti` + tombol `Coba Hubungkan` & `Pindai Ulang`.
- **Toast Feedback:** Kanan bawah di atas status bar, latar `--bg-elevated`, border `--border-control`, durasi `3s` (error bertahan hingga ditutup manual, `persistent-errors`). Menggunakan `role="status"` / `aria-live="polite"` (error `role="alert"`), tidak mencuri fokus.

### 7.8 Ketujuh UI States Wajib (PRD Bagian 6)

| State | Perilaku & Tampilan |
| --- | --- |
| **Loading (Initial Scan)** | Skeleton proporsional (`--bg-surface` -> `--bg-surface-hover`) + teks `Memindai 3 direktori skill lokal (custom, plugin, builtin)...`. |
| **Empty (0 Skill Ditemukan)** | Daftar path yang kosong/tidak ditemukan, penegasan `Mode baca-saja`, tombol `Pindai Ulang` dan `Salin Path Direktori`. Tanpa ilustrasi dekoratif. |
| **No Search / Filter Results** | Menampilkan kueri + filter aktif penyebab 0 hasil + tombol `Hapus Pencarian` / `Reset Filter`, serta saran mengaktifkan `Tampilkan salinan mirror` jika relevan. |
| **Cold-Start Beranda (0 Riwayat)** | Kartu jujur di rak `Sering Dipakai` (dijelaskan di 7.2) tanpa angka/timestamp buatan, tetap mengisi `Direkomendasikan` dari sinyal nyata disk. |
| **Error (Read / Parse / Metadata DB)** | Error per file tidak memblokir katalog; tampilkan penyebab + `Coba Baca Ulang` + `Buka di Explorer`. Error DB lokal memakai banner `--status-err-bg` tanpa menghapus file. |
| **Watcher Error / Reconnecting** | Status bar berubah jelas disertai tombol `Pindai Ulang` dan `Coba Hubungkan Watcher` + toast sekali. |
| **Partial / Corrupted Frontmatter** | Fallback nama folder + cuplikan awal, badge amber `Frontmatter perlu dicek`, buka `Raw (Read-only)` dan `Buka di Editor`. |

---

## 8. Imagery & Iconography

### Brand Logo Aplikasi (R-23 Selesai via Nano Banana)
- **Asset terverifikasi:** `assets/logo.png` (`1024x1024px`, PNG RGB, 582.968 byte, disalin dari hasil generasi Nano Banana atas permintaan pengguna).
- **Deskripsi visual:** Dua kartu arsip chamfered off-white (`#F8FAFC`) bertumpuk dengan satu tab indeks **Signal Run-Green (`#22C55E`)** di sudut kanan atas di atas latar OLED slate solid (`#0F172A`). Tanpa gradasi, tanpa glow, tanpa teks mikro.
- **Pemakaian:** Ditampilkan di header sidebar (`width="24" height="24"`), layar splash/about (`48x48` atau `64x64`), serta ikon aplikasi Windows (`.ico` saat tahap build). Selalu jaga `aspect-ratio: 1 / 1` dan beri `alt="Logo AGY Skill Vault"` (atau `alt=""` bila sudah berdampingan dengan teks wordmark tautan tunggal). Dipasangkan dengan wordmark `Oswald` `AGY SKILL VAULT`.

### Strategi Ikon (`ui-ux-pro-max` + R-04)
- **Pustaka yang dipilih:** **Phosphor Icons** (`@phosphor-icons/react`, `weight="regular"` untuk seluruh UI navigasi/kontrol, `weight="fill"` **hanya** untuk state aktif `PushPin` agar hierarki outline/fill konsisten per `ui-ux-pro-max/references/pro-rules.md`).
- *Alasan (R-04, R-31):* Direkomendasikan langsung oleh hasil query `ui-ux-pro-max` (`icon-context-accessibility`), punya karakter sudut dan berat garis konsisten di `16px` dan `20px`, serta menghindari seragamnya default Lucide.
- **Ikon dilarang:** Sparkle, Star (untuk Pin pakai `PushPin`), MagicWand, Robot, Lightning, Diamond, maupun emoji sebagai ikon struktural.
- **Semantik aksesibilitas:** Ikon dekoratif di samping label teks diberi `aria-hidden="true"`; tombol hanya-ikon wajib memiliki `aria-label` bahasa Indonesia dan state (`aria-pressed` / `aria-expanded`).

| Konsep UI | Ikon Phosphor | Alasan Relevansi (R-04) |
| --- | --- | --- |
| Beranda | `House` | Arah kembali langsung ke tampilan 3 rak `Beranda`. |
| Katalog Pack | `Stack` / `Folders` | Menggambarkan tumpukan multi-skill di dalam satu pack. |
| Semua Skill / Dokumen | `FileText` | Mewakili file tunggal `SKILL.md`. |
| Dipin / Favorit | `PushPin` (`regular` / `fill`) | Menyematkan item penting tanpa memakai ikon bintang generik. |
| Kategori | `Tag` | Mengelompokkan taksonomi 9 kategori dan tag kustom. |
| Plugin | `Plug` | Mewakili plugin Antigravity terpasang. |
| Pencarian (`Ctrl+K`) | `MagnifyingGlass` | Pencarian lintas indeks lokal. |
| Duplikat Identik | `CopySimple` | Menunjukkan salinan byte-per-byte di lokasi lain. |
| Duplikat Berbeda / Peringatan | `Warning` | Peringatan drift isi atau frontmatter perlu dicek. |
| Salinan Mirror | `GitBranch` | Menandai varian path vendored/mirror (`.openclaw/`, `upstream/`, `skills-figquery/`). |
| Buka di Explorer / Editor | `FolderOpen` / `ArrowSquareOut` | Aksi membuka direktori/file di OS eksternal. |
| Watcher Aktif / Memindai / Error | `CheckCircle` / `ArrowsClockwise` / `WarningCircle` | Penanda status sistem non-color-only. |
| Sembunyikan Pengingat | `EyeSlash` | Menyembunyikan skill dari rak `Jarang / Lama Tidak Dipakai`. |
| Catatan Pribadi | `NotePencil` | Menunjukkan catatan pribadi lokal. |
| Filter / Reset | `Funnel` / `ArrowCounterClockwise` | Kontrol penyaringan dan reset. |

### Logo Plugin Asli (26/27 Plugin) & Fallback
- Tampilkan aset `logo` asli dari folder plugin lokal (`width`/`height` eksplisit `36x36`, `48x48`, `16x16`, `object-fit: contain`) dalam wadah `--bg-inset`.
- **Fallback monogram bersih** untuk 1 plugin tanpa logo (`ponytail` -> `PT`), pack `Antigravity Built-in` (`AB`), dan skill `custom` (2 huruf inisial, misalnya `UP` untuk `ui-ux-pro-max`). Tanpa ilustrasi stok Undraw/Storyset/3D blob (R-22).

---

## 9. Do's & Don'ts

### Visual & Layout
- **Do:** Bedakan `Pack Card` (garis tumpukan tipis di atas sesuai logo `assets/logo.png`) dari kartu standalone datar.
- **Don't:** Jangan menambahkan `text-shadow` glow hijau/putih dari output mentah `ui-ux-pro-max` ataupun gradasi biru-ungu AI slop.
- **Do:** Gunakan **satu** warna aksen Signal Run-Green (`#22C55E`) untuk tombol primer, marker aktif, dan focus ring (`#4ADE80`).
- **Don't:** Jangan memakai batas `#475569` pada input atau tombol interaktif (FAIL WCAG 3,0:1); gunakan `--border-control: #7C8CA4`.
- **Do:** Gunakan `Oswald` hanya untuk judul halaman, judul rak, wordmark, dan angka hitung besar; `Mona Sans` untuk semua isi dan UI; `JetBrains Mono` untuk slug, path, kode, dan keycap.
- **Don't:** Jangan memakai emoji dekoratif di heading, tombol, atau navigasi.
- **Do:** Tampilkan maksimal 2 badge status data nyata per kartu, selalu dengan ikon + label teks.
- **Don't:** Jangan menambahkan badge promosi kosong (`AI Powered`, `Beta`, `New`, `Smart`).

### Copywriting & Kejujuran Data
- **Do:** Tulis copy ringkas bahasa Indonesia bebas em dash (`U+2014`) dengan CTA spesifik: `Salin Prompt Pemicu`, `Buka di Explorer`, `Sembunyikan dari pengingat`, `Pindai Ulang`.
- **Don't:** Jangan gunakan CTA generik (`Mulai Sekarang`, `Jelajahi`, `Pelajari Lebih Lanjut`, `Get Started`).
- **Do:** Tampilkan cold-start jujur (`Belum ada riwayat pemakaian lokal`, `Belum pernah dibuka di aplikasi`, `Terakhir dipakai [N] hari lalu`) dan alasan nyata 1 baris di `Direkomendasikan`.
- **Don't:** Jangan mengarang statistik pemakaian, timestamp contoh, atau buzzword seperti "AI Powered", "Seamless", "Revolutionary", "Cutting Edge", maupun "Ultimate".

### Tabel Rasional Keputusan Desain (R-31)

| Keputusan | Pilihan | Alasan 1 Baris (R-31) |
| --- | --- | --- |
| Tema & palet | Dark Mode OLED (`#0F172A` / `#0B1120`) + Run-Green (`#22C55E`) | Mengikuti output `ui-ux-pro-max` (`Code dark + run green`) untuk utilitas developer yang nyaman dipakai berdampingan dengan IDE gelap. |
| Batas kontrol | `#7C8CA4` (mengganti `#475569` mentah `MASTER.md`) | Memenuhi kontras non-teks WCAG 3,0:1 di seluruh permukaan gelap termasuk `#24324A` (`3,77:1`). |
| Glow dekoratif | Dihapus (`none`, override output mentah `MASTER.md`) | Mencegah AI slop dan menjaga keterbacaan teks tajam di atas layar OLED (R-13). |
| Tipografi heading | `Oswald` (self-hosted, dari `hermesagent.com`) | Siluet condensed hemat lebar horizontal dan berkarakter kuat untuk judul halaman, rak, dan KPI count. |
| Tipografi UI/body | `Mona Sans` (self-hosted, dari `hermesagent.com`) | Variable sans open-source yang jernih untuk bahasa Indonesia campur istilah teknis tanpa lisensi trial. |
| Tipografi teknis | `JetBrains Mono` (self-hosted, dari `ui-ux-pro-max`) | Membedakan `0/O` dan `1/l/I` di path Windows, slug skill, raw YAML, blok kode, dan keycap `Ctrl+K`. |
| Logo aplikasi | `assets/logo.png` (Nano Banana `1024x1024`) | Dua kartu arsip chamfered dengan tab `#22C55E` selaras langsung dengan motif `Pack Card` dan palet OLED slate (R-23). |
| Grouping katalog | `Pack Card` bertumpuk (default 62 kartu) + drill-down | Meringkas 318 file (284 utama, incl. `ui-ux-pro-max`) agar plugin multi-skill terbaca sebagai satu unit logis. |
| Density & layout | App Shell `8/10` (`8px`-`32px`), `Beranda` 3 format berbeda | Memaksimalkan kecepatan pindai sekaligus memisahkan strip cepat, kartu alasan, dan daftar skill lama (`RHYTHM 2`). |
| Radius | Berjenjang `2px` sampai `10px` (pill hanya dot `8px`) | Menegaskan perbedaan fungsi badge vs tombol vs kartu vs dialog (R-11). |
| Elevasi | Flat untuk kartu; shadow hanya menu/drawer/modal | Menjaga 62 kartu tetap tenang di bidang dasar dan memfokuskan lapisan overlay sementara (R-12). |
| Ikon | Phosphor Icons (`regular`, `fill` khusus `PushPin` aktif) | Selaras hasil `ui-ux-pro-max` (`icon-context-accessibility`), satu keluarga konsisten tanpa emoji dan tanpa Sparkle/Star/Robot (R-04). |
| Motion | `MOTION 1` / Pro Max Subtle (`2/10`) | Lenis kanvas + GSAP reveal halus khusus section non-kritis + Motion overlay dengan guard `prefers-reduced-motion` (R-19). |

---

## 10. Tokens Code Block (`tokens.css`)

```css
/* AGY Skill Vault Design Tokens (Stage 3 Revision)
 * Synthesized from ui-ux-pro-max (Dark Mode OLED / Code Dark + Run Green),
 * hermesagent.com typography (Oswald + Mona Sans + JetBrains Mono),
 * and antislop DURING compliance (zero glow, verified WCAG 2.1 contrast).
 * All fonts MUST be bundled locally (.woff2) for 100% offline operation.
 */

:root {
  color-scheme: dark;

  /* Surfaces (OLED Slate) */
  --bg-canvas: #0F172A;
  --bg-sidebar: #0B1120;
  --bg-inset: #0A101E;
  --bg-surface: #162032;
  --bg-surface-hover: #1C2940;
  --bg-elevated: #1B2336;
  --bg-active: #24324A;
  --bg-code: #090E1A;
  --bg-scrim: rgba(6, 10, 18, 0.68);

  /* Borders */
  --border-subtle: #1E293B;   /* Structural divider only (non-interactive) */
  --border-default: #334155;  /* Secondary panel divider (non-interactive) */
  --border-control: #7C8CA4;  /* Interactive boundary >= 3.77:1 on all surfaces */

  /* Text */
  --text-primary: #F8FAFC;
  --text-secondary: #CBD5E1;
  --text-muted: #94A3B8;      /* >= 5.02:1 on all surfaces */
  --text-on-accent: #0F172A;  /* 7.83:1 on --accent, 10.25:1 on --accent-hover */

  /* Single Deliberate Accent (Signal Run-Green) */
  --accent: #22C55E;
  --accent-hover: #4ADE80;
  --accent-text: #4ADE80;
  --accent-subtle: #0C291B;
  --accent-border: #16A34A;

  /* Semantic Statuses (always paired with icon + text label; OK reuses --accent-*) */
  --status-warn-text: #FBBF24;
  --status-warn-bg: #291E08;
  --status-warn-border: #D97706;

  --status-err-text: #F87171;
  --status-err-bg: #2A1216;
  --status-err-border: #DC2626;

  --status-info-text: #93C5FD;
  --status-info-bg: #102238;
  --status-info-border: #3B82F6;

  /* Typography (hermesagent.com + ui-ux-pro-max) */
  --font-heading: "Oswald", "Segoe UI Condensed", "Arial Narrow", sans-serif;
  --font-body: "Mona Sans", "Segoe UI", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", "Cascadia Mono", ui-monospace, monospace;

  /* Spacing Scale (ui-ux-pro-max Density 8/10) */
  --space-xs: 2px;
  --space-sm: 4px;
  --space-md: 8px;
  --space-lg: 12px;
  --space-xl: 16px;
  --space-2xl: 24px;
  --space-3xl: 32px;

  /* Radius */
  --radius-xs: 2px;
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-xl: 10px;
  --radius-full: 9999px;

  /* Elevation */
  --shadow-none: none;
  --shadow-popover: 0 4px 12px rgba(2, 6, 23, 0.40);
  --shadow-drawer: -10px 0 28px rgba(2, 6, 23, 0.52);
  --shadow-modal: 0 20px 44px rgba(2, 6, 23, 0.65);

  /* Z-index layers */
  --z-base: 0;
  --z-sticky: 10;
  --z-sheet: 20;
  --z-drawer: 30;
  --z-modal: 40;
  --z-toast: 50;

  /* Shell Dimensions */
  --topbar-height: 52px;
  --statusbar-height: 32px;
  --sidebar-width: 244px;
  --sidebar-collapsed: 56px;
  --drawer-width: min(580px, 46vw);
  --drawer-width-expanded: min(820px, 68vw);
  --reader-max-ch: 72ch;

  /* Motion (MOTION 1 / Pro Max Subtle 2/10) */
  --ease-calm: cubic-bezier(0.22, 1, 0.36, 1);
  --duration-exit: 120ms;
  --duration-fast: 150ms;
  --duration-panel: 180ms;
  --duration-reveal: 300ms;
}

@theme inline {
  --color-canvas: var(--bg-canvas);
  --color-sidebar: var(--bg-sidebar);
  --color-inset: var(--bg-inset);
  --color-surface: var(--bg-surface);
  --color-surface-hover: var(--bg-surface-hover);
  --color-active: var(--bg-active);
  --color-elevated: var(--bg-elevated);
  --color-code: var(--bg-code);

  --color-border-subtle: var(--border-subtle);
  --color-border-default: var(--border-default);
  --color-border-control: var(--border-control);

  --color-ink-primary: var(--text-primary);
  --color-ink-secondary: var(--text-secondary);
  --color-ink-muted: var(--text-muted);
  --color-ink-on-accent: var(--text-on-accent);

  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-text: var(--accent-text);
  --color-accent-subtle: var(--accent-subtle);
  --color-accent-border: var(--accent-border);

  --color-warn: var(--status-warn-text);
  --color-warn-bg: var(--status-warn-bg);
  --color-warn-border: var(--status-warn-border);

  --color-err: var(--status-err-text);
  --color-err-bg: var(--status-err-bg);
  --color-err-border: var(--status-err-border);

  --color-info: var(--status-info-text);
  --color-info-bg: var(--status-info-bg);
  --color-info-border: var(--status-info-border);

  --font-heading: var(--font-heading);
  --font-sans: var(--font-body);
  --font-mono: var(--font-mono);

  --radius-sm: var(--radius-sm);
  --radius-md: var(--radius-md);
  --radius-lg: var(--radius-lg);
  --radius-xl: var(--radius-xl);
}

/* Base layer: affordances, focus-not-obscured & keyboard focus (R-32, R-39) */
@layer base {
  html {
    scroll-padding-top: calc(var(--topbar-height) + 12px);
    scroll-padding-bottom: calc(var(--statusbar-height) + 16px);
  }

  html,
  body {
    background-color: var(--bg-canvas);
    color: var(--text-primary);
    font-family: var(--font-body);
    -webkit-font-smoothing: antialiased;
  }

  a[href],
  button:not(:disabled),
  summary,
  select:not(:disabled),
  label[for],
  input[type="checkbox"]:not(:disabled),
  input[type="radio"]:not(:disabled),
  [role="button"]:not([aria-disabled="true"]),
  [role="tab"]:not([aria-disabled="true"]),
  [role="switch"]:not([aria-disabled="true"]) {
    cursor: pointer;
  }

  button:disabled,
  select:disabled,
  input:disabled,
  [aria-disabled="true"] {
    cursor: not-allowed;
    opacity: 0.56;
  }

  :focus-visible {
    outline: 2px solid var(--accent-hover);
    outline-offset: 2px;
  }

  .tabular-nums {
    font-variant-numeric: tabular-nums;
  }
}

/* Reduced motion guard (R-39) */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## 11. Catatan Kepatuhan Antislop & Sintesis `ui-ux-pro-max`

| Aspek | Sumber `ui-ux-pro-max` (`MASTER.md` / queries) | Keputusan Akhir di `Design.md` (Filter `antislop`) |
| --- | --- | --- |
| Style & Palette | Dark Mode OLED + Code Dark (`#0F172A`, `#1B2336`, `#22C55E`) | **Diadopsi** penuh sebagai satu netral dasar + 1 aksen Signal Run-Green (R-29). |
| Glow (`text-shadow`) | `MASTER.md` mencantumkan `text-shadow: 0 0 10px` | **Dihapus** sesuai antislop R-13 (nol glow dekoratif). |
| Border kontrol | `MASTER.md` memakai `#475569` (rasio 1,93:1 hingga 2,36:1, FAIL 3,0:1) | **Dinaikkan** ke `--border-control: #7C8CA4` (3,77:1 hingga 5,64:1, PASS). |
| Modal & Input | Snippet `MASTER.md` menyertakan modal putih & border `#E2E8F0` | **Disesuaikan** ke `--bg-elevated` (`#1B2336`) dan `--border-control` (`#7C8CA4`) agar konsisten tema gelap. |
| Tipografi | `MASTER.md` menyarankan `JetBrains Mono` heading + `IBM Plex Sans` body | **Diperbarui** mengikuti `hermesagent.com` (`Oswald` heading + `Mona Sans` body, keduanya terverifikasi di `google-fonts.csv`) + `JetBrains Mono` untuk slug/path/kode/keycap (R-06). |
| Layout & Density | `App Shell` (Density `8/10`: `2px` sampai `32px`) | **Diadopsi** dengan 3 ritme berbeda di `Beranda`, `Pack Card` bertumpuk (62 kartu default inkl. `ui-ux-pro-max`), dan `Reader Drawer` 3 tab. |
| Motion | `gsap` Scroll Reveal Subtle (`power1.out`, `y: 10-12px`, `0.3s`) | **Diadopsi** hanya pada kontainer section non-kritis; tidak diterapkan per-kartu agar filter instan, dipisah tegas dari Lenis & Motion, lengkap guard `prefers-reduced-motion`. |
| Icons | `icons` query: `icon-context-accessibility` (`Phosphor`) | **Diadopsi** (`@phosphor-icons/react`, `regular`, `fill` khusus `PushPin` aktif), tanpa emoji, tanpa Sparkle/Star/Robot (R-04). |
| Brand Logo | Placeholder awal `[LOGO]` (Tahap 3 v1) | **Diselesaikan** dengan `assets/logo.png` (`1024x1024` PNG dari Nano Banana atas instruksi pengguna, R-23). |
| WCAG & Hygiene | 4,5:1 text / 3,0:1 UI / `modal-dialog-focus` / `focus-not-obscured` | **70/70 pasangan PASS** (min teks 5,02:1, min UI 3,63:1); `0` em dash (`U+2014`), `0` en dash (`U+2013`), `0` buzzword AI, `0` data/timestamp fiktif. |
