# API_UI_INTEGRATION_AUDIT.md — Matriks Integrasi API ↔ UI

## 1. Pemetaan Halaman, Hook, dan Endpoint
| Rute Halaman | Hook Presentation | Endpoint API | Status | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| `/login` | `useAuthApi` | `POST /api/auth/login` | Implemented | Atomic Design `src/sections/auth/`, Zod klien, sanitasi `next`, rate limit + cookie `HttpOnly` |
| `/dashboard` | `useDashboardSummary` | `GET /api/vpn-accounts/summary`, `GET /api/active-sessions/summary` | Implemented | Ringkasan akun VPN siswa & sesi aktif |
| `/dashboard/vpn-accounts` | `useVpnAccountApi` | `GET /api/vpn-accounts`, `DELETE /api/vpn-accounts/[id]` | Implemented | `username` = NIS siswa; toggle aktif/nonaktif & reset password |
| `/dashboard/vpn-accounts/create` | `useVpnAccountApi` | `POST /api/vpn-accounts` | Implemented | Hitung `NT-Password` otomatis |
| `/dashboard/vpn-accounts/[id]` | `useVpnAccountApi` | `GET /api/vpn-accounts/[id]`, `PATCH /[id]/restore` | Implemented | Tanpa mengekspos `ntPassword` |
| `/dashboard/vpn-accounts/[id]/edit` | `useVpnAccountApi` | `PATCH /api/vpn-accounts/[id]` | Implemented | Wajib kirim `version` (handle `409`) |
| `/dashboard/vpn-groups` | `useVpnGroupApi` | `GET/POST/PATCH/DELETE /api/vpn-groups` | Implemented | Validasi `defaultMaxSessions` 1–5 |
| `/dashboard/active-sessions` | `useActiveSessionApi` | `GET /api/active-sessions`, `PATCH /[id]` | Implemented | Read `radacct` & force close sesi macet |
| `/dashboard/auth-logs` | `useAuthLogApi` | `GET /api/auth-logs` | Implemented | Read-only `radpostauth` |
| `/dashboard/audit-logs` | `useAuditLogApi` | `GET /api/audit-logs` | Implemented | Read-only jejak mutasi admin |

## 2. Daftar Cek Audit Integrasi
- [x] Seluruh mutasi di `src/shared/lib/api/apiRequest.ts` menyertakan header CSRF (`apiCsrf.ts`).
- [x] Respons `401` memicu refresh token satu kali via `apiRefresh.ts` dan antrean `apiQueue.ts` tanpa *infinite loop*.
- [x] Request yang dibatalkan saat pindah halaman memakai `AbortController` (`apiAbort.ts`).
- [x] Seluruh respons dibongkar konsisten melalui `unwrapApiResponse.ts` di seluruh modul.
- [x] Tidak ada `console.log` berisi payload password, hash, atau cookie sesi.
