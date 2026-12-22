# API_UI_INTEGRATION_AUDIT.md — Matriks Integrasi API ↔ UI

## 1. Pemetaan Halaman, Hook, dan Endpoint
| Rute Halaman | Hook Presentation | Endpoint API | Status | Catatan Keamanan / Scope |
| :--- | :--- | :--- | :--- | :--- |
| `/` (Portal Publik) | `usePublicDashboard` | `GET /api/public/dashboard`, `GET /api/public/directory` | Planned | Tanpa data pribadi atau kredensial |
| `/login` | `useAuthApi` | `POST /api/auth/login` | Planned | Rate limit + cookie `HttpOnly` |
| `/dashboard` | `useDashboardSummary` | `GET /api/vpn-accounts/summary`, `GET /api/active-sessions/summary` | Planned | Tampilan per role (`SuperAdminDashboard`, `ProktorDashboard`, `PengawasDashboard`) |
| `/dashboard/vpn-accounts` | `useVpnAccountApi` | `GET /api/vpn-accounts`, `DELETE /api/vpn-accounts/[id]` | Scaffolded | `PENGAWAS` otomatis terfilter `classroomId` |
| `/dashboard/vpn-accounts/create` | `useVpnAccountApi` | `POST /api/vpn-accounts` | Scaffolded | Hanya `SUPER_ADMIN` / `PROKTOR_UJIAN` |
| `/dashboard/vpn-accounts/[id]` | `useVpnAccountApi` | `GET /api/vpn-accounts/[id]`, `PATCH /[id]/restore` | Planned | Tanpa menampilkan `ntPassword` |
| `/dashboard/vpn-accounts/[id]/edit` | `useVpnAccountApi` | `PATCH /api/vpn-accounts/[id]` | Planned | Wajib kirim `version` (handle error `409`) |
| `/dashboard/exam-schedules` | `useExamScheduleApi` | `GET/POST/PATCH/DELETE /api/exam-schedules` | Planned | Validasi `examEndAt > examStartAt` |
| `/dashboard/vpn-groups` | `useVpnGroupApi` | `GET/POST/PATCH/DELETE /api/vpn-groups` | Planned | Validasi `defaultMaxSessions` 1–5 |
| `/dashboard/active-sessions` | `useActiveSessionApi` | `GET /api/active-sessions`, `PATCH /[id]` | Planned | Force close sesi macet mencatat `audit_logs` |
| `/dashboard/auth-logs` | `useAuthLogApi` | `GET /api/auth-logs` | Planned | Read-only `radpostauth` |
| `/dashboard/dns-whitelist` | `useDnsWhitelistApi` | `GET/POST/PATCH/DELETE /api/dns-whitelist` | Planned | Hanya `SUPER_ADMIN` |
| `/dashboard/classrooms` | `useClassroomApi` | `GET/POST/PATCH/DELETE /api/classrooms` | Planned | Master kelas |
| `/dashboard/documents` | `useDocumentApi` | `GET/POST /api/documents`, `GET /api/files/[documentId]` | Planned | RBAC + streaming aman |
| `/dashboard/audit-logs` | `useAuditLogApi` | `GET /api/audit-logs` | Planned | Khusus `SUPER_ADMIN`, read-only |
| `/dashboard/users` | `useUserApi` | `GET/POST/PATCH/DELETE /api/users` | Planned | Khusus `SUPER_ADMIN`, sembunyikan `passwordHash` |

## 2. Daftar Cek Audit Integrasi Sebelum Rilis
- [ ] Seluruh mutasi di `src/shared/lib/api/apiRequest.ts` menyertakan header CSRF (`apiCsrf.ts`).
- [ ] Respons `401` memicu refresh token satu kali via `apiRefresh.ts` dan antrean `apiQueue.ts` tanpa *infinite loop*.
- [ ] Request yang dibatalkan saat pindah halaman memakai `AbortController` (`apiAbort.ts`).
- [ ] Respons dibongkar konsisten melalui `unwrapApiResponse.ts` dan pesan error Indonesia ditampilkan via `AppToastProvider`.
- [ ] Komponen UI menyembunyikan aksi yang tidak diizinkan oleh `Permissions.ts` (namun otorisasi tetap ditegakkan di server).
- [ ] Tidak ada `console.log` berisi payload password, hash, atau cookie sesi.
