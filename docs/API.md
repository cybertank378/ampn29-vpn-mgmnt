# API.md — Kontrak REST API

## 1. Standar Respons JSON
Respons sukses:
```json
{
  "success": true,
  "message": "Data berhasil dimuat",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 120,
    "totalPages": 6
  }
}
```
Respons gagal:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input tidak valid",
    "details": {}
  }
}
```

### Kode Error Standar
| HTTP | Kode | Penggunaan |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Payload, query, atau parameter gagal validasi Zod |
| `401` | `UNAUTHORIZED` | Token sesi tidak ada atau kedaluwarsa |
| `403` | `FORBIDDEN` | Sesi tidak berhak atau token CSRF tidak valid |
| `404` | `NOT_FOUND` | Resource tidak ditemukan / sudah soft-deleted |
| `409` | `OPTIMISTIC_LOCK_CONFLICT` | Nilai `version` tidak cocok dengan database |
| `422` | `DOMAIN_ERROR` | Pelanggaran aturan bisnis/invariant entity |
| `429` | `RATE_LIMITED` | Melebihi batas percobaan login |

## 2. Konvensi Global
- Semua pembaruan parsial wajib memakai **`PATCH`** (bukan `PUT`).
- Mutasi cookie-authenticated wajib menyertakan header CSRF (`x-csrf-token`).
- Field sensitif (`passwordHash`, `ntPassword`, `tokenHash`) selalu disaring oleh `fieldGuard.ts`.

## 3. Autentikasi Admin Dashboard
Login hanya memakai **`username` + `password`** (tanpa registrasi, `verify-email`, `forgot-password`, dan `reset-password` publik).

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Publik | Liveness probe ringan (`{ status: "ok", timestamp }`, `Cache-Control: no-store`, tanpa detail internal/env) |
| `POST` | `/api/auth/login` | Publik | Login admin via `username` + password (Argon2id), set cookie `HttpOnly` |
| `POST` | `/api/auth/logout` | Admin | Cabut refresh token aktif & hapus cookie sesi |
| `POST` | `/api/auth/refresh-token` | Cookie + CSRF | Rotasi access & refresh token SHA-256 |

## 4. Manajemen Akun VPN Siswa (`vpn-accounts`)
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/vpn-accounts` | Admin | List paginasi akun VPN siswa; query `page`, `limit`, `search`, `classroomId`, `isActive`, `scheduleId` |
| `POST` | `/api/vpn-accounts` | Admin | Tambah akun VPN siswa (`username` = **NIS**); hitung `NT-Password` otomatis |
| `GET` | `/api/vpn-accounts/summary` | Admin | Ringkasan total, aktif, nonaktif, terjadwal |
| `GET` | `/api/vpn-accounts/[id]` | Admin | Detail akun siswa tanpa `ntPassword` |
| `PATCH` | `/api/vpn-accounts/[id]` | Admin | Update parsial, toggle aktif/nonaktif, atau reset password (wajib kirim `version`) |
| `DELETE` | `/api/vpn-accounts/[id]` | Admin | Soft-delete (`deleted_at = NOW()`, `is_active = false`) |
| `PATCH` | `/api/vpn-accounts/[id]/restore` | Admin | Restore akun soft-deleted (tetap nonaktif sampai diaktifkan manual) |
| `GET` | `/api/vpn-accounts/import/template` | Admin (`vpn-accounts:write`) | Unduh template `.xlsx` 2 sheet (`Data Akun` + `Petunjuk & Referensi` daftar `vpn_groups` aktif), header `nosniff` & `no-store` |
| `POST` | `/api/vpn-accounts/import/preview` | Admin + CSRF | Validasi & dry-run `multipart/form-data` (`file`, `duplicateMode`: `SKIP`/`UPDATE`, `autoGeneratePassword`), tanpa menulis DB atau mengembalikan plaintext password |
| `POST` | `/api/vpn-accounts/import` | Admin + CSRF | Eksekusi import dua tahap (re-validasi penuh di server, cek `expectedFileSha256`, batch 50 baris *partial success*, hash `NT-Password`, 1 audit log imutabel tanpa secret) |

> Dokumentasi lengkap format kolom, contoh payload, kode error, dan mitigasi keamanan Import Excel tersedia di [API_VPN_ACCOUNTS_IMPORT.md](./API_VPN_ACCOUNTS_IMPORT.md).

## 5. Modul Pendukung & Monitoring RADIUS
| Modul | Endpoint Utama | Catatan |
| :--- | :--- | :--- |
| `vpn-groups` | `GET/POST /api/vpn-groups`, `GET/PATCH/DELETE /[id]` | Grup akses & `defaultMaxSessions` (1–5) |
| `exam-schedules` | `GET/POST /api/exam-schedules`, `GET/PATCH/DELETE /[id]` | Jendela akses (`examEndAt > examStartAt`) |
| `classrooms` | `GET/POST /api/classrooms`, `GET/PATCH/DELETE /[id]` | Pengelompokan kelas siswa |
| `active-sessions` | `GET /api/active-sessions`, `GET /summary`, `PATCH /[id]` | Baca `radacct` aktif (`acctstoptime IS NULL`); `PATCH` menutup sesi macet (`Admin-Reset`) |
| `auth-logs` | `GET /api/auth-logs`, `GET /summary` | Read-only dari `radpostauth` (`Access-Accept` / `Access-Reject`) |
| `audit-logs` | `GET /api/audit-logs` | Read-only, imutabel |
