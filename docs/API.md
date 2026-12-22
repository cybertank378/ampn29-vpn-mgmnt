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
| `401` | `UNAUTHORIZED` | Token tidak ada atau kedaluwarsa |
| `403` | `FORBIDDEN` | Role atau scope kelas tidak berhak |
| `404` | `NOT_FOUND` | Resource tidak ditemukan / sudah soft-deleted |
| `409` | `OPTIMISTIC_LOCK_CONFLICT` | Nilai `version` tidak cocok dengan database |
| `422` | `DOMAIN_ERROR` | Pelanggaran aturan bisnis/invariant entity |
| `429` | `RATE_LIMITED` | Melebihi batas percobaan login/request |

## 2. Konvensi Global
- Semua pembaruan parsial wajib memakai **`PATCH`** (bukan `PUT`).
- Mutasi cookie-authenticated wajib menyertakan header CSRF dari `apiCsrf.ts`.
- Field sensitif (`passwordHash`, `ntPassword`, `tokenHash`) selalu difilter oleh `fieldGuard.ts`.

## 3. Autentikasi & Sistem Publik
| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Publik | Autentikasi email + password (Argon2id), set cookie `HttpOnly` |
| `POST` | `/api/auth/logout` | Auth | Cabut refresh token aktif & hapus cookie |
| `POST` | `/api/auth/refresh-token` | Cookie | Rotasi access & refresh token |
| `POST` | `/api/auth/register` | Dibatasi | Nonaktif di produksi kecuali undangan admin |
| `POST` | `/api/auth/verify-email` | Publik | Verifikasi email akun operator |
| `POST` | `/api/auth/forgot-password` | Publik | Pengajuan reset password operator |
| `POST` | `/api/auth/reset-password` | Token | Reset password operator via token sekali pakai |
| `GET` | `/api/public/dashboard` | Publik | Ringkasan status layanan VPN & jadwal ujian aktif (tanpa kredensial) |
| `GET` | `/api/public/directory` | Publik | Panduan setup perangkat IKEv2 |
| `GET` | `/api/public/export` | Publik | Template CSV import akun peserta (UTF-8 BOM) |
| `GET` | `/api/files/[documentId]` | Auth + RBAC | Streaming file privat dengan `Content-Disposition: attachment` |

## 4. Modul `vpn-accounts`
| Method | Endpoint | Role | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/vpn-accounts` | Semua (scoped) | List paginasi; query `page`, `limit`, `search`, `classroomId`, `isActive`, `scheduleId` |
| `POST` | `/api/vpn-accounts` | `SUPER_ADMIN`, `PROKTOR_UJIAN` | Buat akun VPN baru; hitung `NT-Password` otomatis |
| `GET` | `/api/vpn-accounts/summary` | Semua (scoped) | Metrik total, aktif, nonaktif, terjadwal, kedaluwarsa |
| `GET` | `/api/vpn-accounts/[id]` | Semua (scoped) | Detail akun tanpa mengekspos `ntPassword` |
| `PATCH` | `/api/vpn-accounts/[id]` | `SUPER_ADMIN`, `PROKTOR_UJIAN` (`PENGAWAS`: reset password terbatas) | Update parsial (wajib kirim `version`) |
| `DELETE` | `/api/vpn-accounts/[id]` | `SUPER_ADMIN`, `PROKTOR_UJIAN` | Soft-delete (`deleted_at = NOW()`, `is_active = false`) |
| `PATCH` | `/api/vpn-accounts/[id]/restore` | `SUPER_ADMIN`, `PROKTOR_UJIAN` | Restore akun soft-deleted (tetap nonaktif hingga diaktifkan manual) |

Contoh payload `POST /api/vpn-accounts`:
```json
{
  "username": "9a.001",
  "fullName": "Budi Santoso",
  "plainPassword": "PasswordKuat123!",
  "groupName": "siswa_ujian",
  "classroomId": "cls_9a",
  "scheduleId": "sch_pas_2026_s1",
  "maxSessions": 1,
  "examStartAt": "2026-12-23T00:30:00.000Z",
  "examEndAt": "2026-12-23T03:00:00.000Z",
  "notes": "Sesi 1 Lab 1"
}
```

## 5. Modul Operasional Lainnya
| Modul | Endpoint Utama | Catatan |
| :--- | :--- | :--- |
| `exam-schedules` | `GET/POST /api/exam-schedules`, `GET/PATCH/DELETE /[id]`, `GET /summary` | Sinkronisasi jadwal ke `vpn_accounts` bila diterapkan massal |
| `vpn-groups` | `GET/POST /api/vpn-groups`, `GET/PATCH/DELETE /[id]` | Master grup & batas sesi default |
| `active-sessions` | `GET /api/active-sessions`, `GET /summary`, `PATCH /[id]` | Baca `radacct` aktif (`acctstoptime IS NULL`); `PATCH` menutup sesi macet (`Admin-Reset`) |
| `auth-logs` | `GET /api/auth-logs`, `GET /summary` | Read-only dari `radpostauth` |
| `dns-whitelist` | `GET/POST /api/dns-whitelist`, `PATCH/DELETE /[id]`, `GET /summary` | Khusus `SUPER_ADMIN`; `/summary` mengekspor blok `dnsmasq.conf` |
| `classrooms` | `GET/POST /api/classrooms`, `GET/PATCH/DELETE /[id]` | Master rombel/kelas |
| `documents` | `GET/POST /api/documents`, `DELETE /[id]` | Metadata berkas CSV import & berita acara |
| `audit-logs` | `GET /api/audit-logs`, `GET /summary` | Imutabel; tidak menyediakan `PATCH` atau `DELETE` |
| `users` | `GET/POST /api/users`, `GET/PATCH/DELETE /[id]` | Manajemen akun dashboard (khusus `SUPER_ADMIN`) |
