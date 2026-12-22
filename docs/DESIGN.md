# DESIGN.md — Sistem Desain & Atomic Design

## 1. Prinsip Antarmuka
- **Zero Layout Shift (Antislop UI)**: Semua tabel, KPI card, badge status, dan skeleton memiliki ukuran minimum tetap agar tampilan tidak bergeser saat data selesai dimuat.
- **Modular UI Primitives**: Semua feature section di `src/sections/<module>/` **wajib** memakai komponen dari `src/shared-ui/components/` (`PageShell`, `Stack`, `Card`, `Button`, `DataTable`, `Badge`, `TextField`, `SelectField`, `Modal`, `Heading`, `Text`, `EmptyState`). Dilarang menulis tag HTML native mentah (`<div>`, `<button>`, `<input>`, `<table>`) langsung di dalam feature section.
- **Kejelasan Operasional Ujian**: Status aktif/nonaktif, sesi berjalan, dan peringatan konflik versi harus mudah terbaca cepat oleh proktor saat hari ujian.

## 2. Token Warna & Status Semantik
| Token | Nilai | Penggunaan |
| :--- | :--- | :--- |
| Background Utama | `#F8FAFC` | Latar area konten dashboard |
| Surface Kartu | `#FFFFFF` | Card, modal, tabel |
| Sidebar Dark | `#0F172A` | Navigasi utama (`AppSidebar`) |
| Accent Primary | `#0F766E` | Tombol utama, tautan aktif, brand SMPN 29 |
| Status Aktif / `Access-Accept` | `emerald` (`#059669`) | Badge akun aktif & login berhasil |
| Status Terjadwal / Pending | `sky` (`#0284C7`) | Jadwal sesi yang belum dimulai |
| Status Nonaktif / Kedaluwarsa | `slate` (`#64748B`) | Akun nonaktif atau di luar jadwal |
| Status Error / `Access-Reject` | `rose` (`#E11D48`) | Login ditolak, force close, alert error |
| Status Peringatan | `amber` (`#D97706`) | Optimistic lock conflict, mendekati batas pool |

## 3. Tipografi
- **UI & Paragraf**: `Inter` (ukuran dasar 14px untuk kepadatan tabel operasional yang nyaman).
- **Data Teknis (Monospace)**: `JetBrains Mono` / system monospace untuk `username`, IP address (`10.10.x.x`), ID sesi `radacct`, dan timestamp WIB (`tabular-nums`).

## 4. Konvensi Atomic Design (`src/sections/<module>/`)
- **`atoms/`**: Elemen terkecil khusus modul (mis. `VpnAccountStatusBadge.tsx`, `VpnAccountDetailField.tsx`, `VpnAccountHeroCard.tsx`).
- **`molecules/`**: Gabungan atoms (mis. `VpnAccountFormView.tsx`, `VpnAccountTableView.tsx`, `VpnAccountDetailCard.tsx`, `VpnAccountHeroView.tsx`).
- **`organisms/`**: Alur lengkap CRUD/tampilan (mis. `CreateVpnAccountView.tsx`, `EditVpnAccountView.tsx`, `VpnAccountDetailView.tsx`, `VpnAccountView.tsx`).
- **`pages/`**: Komponen `*Section.tsx` yang menghubungkan hook `src/modules/<module>/presentation/hooks/` dengan organisms untuk dirender oleh `src/app/(protected)/dashboard/<module>/.../page.tsx`.

## 5. Layout Global (`src/shared-ui/layout/`)
- `AppLayout.tsx`: Shell dashboard responsif (sidebar + topbar + konten utama).
- `AppSidebar.tsx` + `RecursiveSidebarItem.tsx`: Menu dinamis berdasarkan `src/security/sidebar/getSidebarMenu.ts`.
- `AppTopbar.tsx`: Judul halaman, indikator jam WIB server, dan menu akun pengguna.

## 6. Standar Bahasa & Aksesibilitas
- Seluruh label UI, validasi form, toast, dan empty state menggunakan **Bahasa Indonesia** yang ringkas dan profesional.
- Pastikan kontras teks minimal WCAG AA, fokus keyboard terlihat, dan setiap ikon tombol memiliki `aria-label`.
