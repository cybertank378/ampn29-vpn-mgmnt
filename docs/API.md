# API.md — Kontrak Lengkap REST API (`smpn29-vpn-mgmt`)

Dokumentasi lengkap seluruh **19 route aktif** di `src/app/api/` beserta parameter query, payload request, dan contoh respons JSON.

## 1. Standar Respons JSON & Kode Error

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

| HTTP | Kode | Penggunaan |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Payload, query, atau parameter gagal validasi Zod |
| `401` | `UNAUTHORIZED` | Token sesi tidak ada atau kedaluwarsa |
| `403` | `FORBIDDEN` | Role tidak berhak atau header `x-csrf-token` tidak valid |
| `404` | `NOT_FOUND` | Resource tidak ditemukan / sudah diarsipkan |
| `409` | `CONFLICT` / `OPTIMISTIC_LOCK_CONFLICT` | Konflik SHA-256 file import atau nilai `version` tidak cocok |
| `422` | `DOMAIN_ERROR` | Pelanggaran aturan bisnis / invariant entity |
| `429` | `RATE_LIMITED` | Melebihi batas percobaan request |

### Konvensi Global
- Semua pembaruan parsial menggunakan **`PATCH`** (bukan `PUT`).
- Mutasi cookie-authenticated wajib menyertakan header **`x-csrf-token`**.
- Field sensitif (`passwordHash`, `ntPassword`, `tokenHash`) selalu disaring oleh `fieldGuard.ts`.

---

## 2. Healthcheck

### `GET /api/health`
- **Akses:** Publik (tanpa auth / CSRF)
- **Header respons:** `Cache-Control: no-store`
- **Respons (`200 OK`):**
```json
{
  "status": "ok",
  "timestamp": "2026-12-23T05:00:00.000Z"
}
```

---

## 3. Autentikasi Admin (`/api/auth/*`)

### `POST /api/auth/login`
- **Akses:** Publik (rate limit login aktif)
- **Payload (`application/json`):**
```json
{
  "username": "admin_it",
  "password": "PasswordKuat123!"
}
```
  - `username`: string, 3–64 karakter, pola `/^[a-zA-Z0-9._-]+$/`
  - `password`: string, 1–200 karakter
- **Respons (`200 OK`):** menyetel cookie sesi `HttpOnly`, `SameSite=Lax`, `Secure` (produksi) + cookie CSRF.
```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "user": {
      "id": 1,
      "username": "admin_it",
      "email": "admin@smpn29jkt.sch.id",
      "fullName": "Super Admin IT SMPN 29",
      "role": "SUPER_ADMIN"
    }
  }
}
```

### `POST /api/auth/logout`
- **Akses:** Admin + CSRF (`x-csrf-token`)
- **Payload:** Kosong
- **Respons (`200 OK`):** mencabut refresh token aktif & menghapus cookie sesi.
```json
{
  "success": true,
  "message": "Logout berhasil",
  "data": null
}
```

### `POST /api/auth/refresh-token`
- **Akses:** Cookie refresh token + CSRF (`x-csrf-token`)
- **Payload:** Kosong
- **Respons (`200 OK`):** merotasi access token & refresh token SHA-256 pada cookie.
```json
{
  "success": true,
  "message": "Sesi berhasil diperbarui",
  "data": {
    "refreshed": true
  }
}
```

---

## 4. Manajemen Akun VPN Siswa (`/api/vpn-accounts/*`)

### `GET /api/vpn-accounts`
- **Akses:** Admin (`vpn-accounts:read`)
- **Query Params:**
  - `page` (default `1`), `limit` (1–100, default `20`)
  - `search` (opsional, cari NIS atau nama)
  - `groupName` (opsional)
  - `isActive` (`"true"` | `"false"`, opsional)
  - `includeDeleted` (`"true"` | `"false"`, opsional)
- **Respons (`200 OK`):**
```json
{
  "success": true,
  "message": "Daftar akun VPN siswa berhasil dimuat",
  "data": [
    {
      "id": "1",
      "username": "20260001",
      "fullName": "Ahmad Pratama",
      "groupName": "siswa_vpn",
      "groupId": 1,
      "isActive": true,
      "maxSessions": 1,
      "examStartAt": "2026-05-10T00:00:00.000Z",
      "examEndAt": "2026-05-10T05:00:00.000Z",
      "version": 1,
      "deletedAt": null,
      "createdAt": "2026-05-01T02:00:00.000Z",
      "updatedAt": "2026-05-01T02:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

### `GET /api/vpn-accounts/summary`
- **Akses:** Admin (`vpn-accounts:read`)
- **Respons (`200 OK`):**
```json
{
  "success": true,
  "message": "Ringkasan akun VPN siswa berhasil dimuat",
  "data": {
    "total": 120,
    "active": 95,
    "inactive": 25,
    "scheduled": 40,
    "deleted": 3
  }
}
```

### `GET /api/vpn-accounts/[id]`
- **Akses:** Admin (`vpn-accounts:read`)
- **Path Param:** `id` (BigInt positif numerik)
- **Respons (`200 OK`):** objek akun siswa tunggal (tanpa `ntPassword`).

### `POST /api/vpn-accounts`
- **Akses:** Admin (`vpn-accounts:write`) + CSRF
- **Payload (`application/json`):**
```json
{
  "username": "20260001",
  "fullName": "Ahmad Pratama",
  "plainPassword": "PasswordSiswa123!",
  "groupName": "siswa_vpn",
  "groupId": 1,
  "isActive": true,
  "maxSessions": 1,
  "examStartAt": "2026-05-10T00:00:00.000Z",
  "examEndAt": "2026-05-10T05:00:00.000Z"
}
```
  - `username`: wajib, 4–20 digit angka (NIS siswa)
  - `fullName`: wajib, 2–120 karakter
  - `plainPassword`: wajib, 4–128 karakter (otomatis di-hash ke `NT-Password`)
  - `maxSessions`: integer 1–5 (default `1`)
  - `examEndAt`: opsional, wajib `> examStartAt` jika keduanya diisi
- **Respons (`201 Created`):** objek akun baru tanpa `ntPassword` / `plainPassword`.

### `PATCH /api/vpn-accounts/[id]`
- **Akses:** Admin (`vpn-accounts:write`) + CSRF
- **Payload (`application/json`):**
```json
{
  "version": 1,
  "fullName": "Ahmad Pratama",
  "plainPassword": "PasswordBaru456!",
  "isActive": false,
  "maxSessions": 2
}
```
  - `version`: **wajib** (optimistic locking; konflik menghasilkan `409 OPTIMISTIC_LOCK_CONFLICT`)
  - Seluruh field lain opsional.
- **Respons (`200 OK`):** objek akun terbaru dengan `version` bertambah 1 (tanpa `ntPassword`).

### `DELETE /api/vpn-accounts/[id]`
- **Akses:** Admin (`vpn-accounts:delete`) + CSRF
- **Efek:** Soft-delete (`deleted_at = NOW()`, `is_active = false`).
- **Respons (`200 OK`):** objek akun yang telah diarsipkan.

### `PATCH /api/vpn-accounts/[id]/restore`
- **Akses:** Admin (`vpn-accounts:write`) + CSRF
- **Efek:** Memulihkan `deleted_at = null`, namun mempertahankan `is_active = false`.
- **Respons (`200 OK`):** objek akun hasil restore.

### `GET /api/vpn-accounts/[id]/config`
- **Akses:** Admin (`vpn-accounts:read`, cookie sesi `HttpOnly`)
- **Path Param:** `id` (BigInt positif numerik, divalidasi `vpnAccountIdParamSchema`)
- **Query Param:** `platform` = `"ios"` | `"windows"` | `"android"` | `"flutter"`
- **Header respons:** `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`
- **Audit Log:** mencatat `action: "VPN_CONFIG_DOWNLOAD"`, `resource: "vpn_accounts"`, `metadata: { platform }`
- **Respons sukses (`200 OK`):**
  - `platform=ios`: file `.mobileconfig` (`application/x-apple-aspen-config`, `attachment; filename="smpn29-<username>.mobileconfig"`) tanpa password.
  - `platform=windows`: skrip PowerShell `.ps1` (`text/plain; charset=utf-8`, `attachment; filename="smpn29-<username>.ps1"`) tanpa password.
  - `platform=android` atau `flutter`:
```json
{
  "success": true,
  "message": "Konfigurasi VPN client berhasil dimuat",
  "data": {
    "username": "20260001",
    "groupName": "siswa_vpn",
    "serverHost": "vpn.smpn29jkt.sch.id",
    "remoteId": "vpn.smpn29jkt.sch.id",
    "protocol": "IKEv2",
    "authMethod": "EAP-MSCHAPv2",
    "ports": { "ike": 500, "natT": 4500 },
    "caCertUrl": "/api/vpn-config/ca-cert",
    "requiresCaCert": true
  }
}
```
- **Respons error:** `400 VALIDATION_ERROR` (parameter `id`/`platform` tidak valid), `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND` (akun tidak ditemukan / sudah soft-deleted).

### `GET /api/vpn-config/ca-cert`
- **Akses:** Publik (tanpa auth/CSRF)
- **Header respons:** `Content-Type: application/x-x509-ca-cert`, `Content-Disposition: attachment; filename="smpn29-vpn-ca.crt"`, `Cache-Control: public, max-age=3600`, `X-Content-Type-Options: nosniff`
- **Query Param:** `format` = `"pem"` | `"der"` (default `"pem"`)
- **Respons sukses (`200 OK`):** byte sertifikat Root CA publik (PEM atau DER). Menolak path/isi private key.
- **Respons error:**
  - `400 VALIDATION_ERROR` — nilai `format` bukan `pem`/`der`.
  - `404 NOT_FOUND` — `VPN_CA_CERT_PATH` belum diset atau file sertifikat tidak ditemukan.
  - `422 DOMAIN_ERROR` — path/isi bukan sertifikat publik X.509 `.pem`/`.crt` yang valid (mis. mengandung `PRIVATE KEY`) atau gagal konversi DER.
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Sertifikat Root CA publik belum dikonfigurasi"
  }
}
```

### Import Excel Akun VPN (`/api/vpn-accounts/import/*`)
- `GET /api/vpn-accounts/import/template` — Unduh template `.xlsx` dinamis (2 sheet).
- `POST /api/vpn-accounts/import/preview` — Dry-run `multipart/form-data` tanpa tulis DB.
- `POST /api/vpn-accounts/import` — Eksekusi import batch 50 baris (*partial success*).
- **Dokumentasi lengkap payload, alias header, contoh respons JSON, dan keamanan:** [API_VPN_ACCOUNTS_IMPORT.md](./API_VPN_ACCOUNTS_IMPORT.md).

---

## 5. Grup VPN (`/api/vpn-groups/*`)

### `GET /api/vpn-groups`
- **Akses:** Admin (`vpn-groups:manage`)
- **Respons (`200 OK`):**
```json
{
  "success": true,
  "message": "Daftar grup VPN berhasil dimuat",
  "data": [
    {
      "id": 1,
      "name": "siswa_vpn",
      "description": "Akun VPN siswa SMPN 29 Jakarta (username = NIS)",
      "defaultMaxSessions": 1,
      "createdAt": "2026-05-01T00:00:00.000Z",
      "updatedAt": "2026-05-01T00:00:00.000Z"
    }
  ]
}
```

### `POST /api/vpn-groups`
- **Akses:** Admin (`vpn-groups:manage`) + CSRF
- **Payload (`application/json`):**
```json
{
  "name": "siswa_vpn",
  "description": "Grup default siswa ujian",
  "defaultMaxSessions": 1
}
```
  - `name`: 2–64 karakter, pola `/^[a-zA-Z0-9_-]+$/`
  - `defaultMaxSessions`: integer `1`–`5`
- **Respons (`201 Created`):** objek grup VPN baru.

### `GET /api/vpn-groups/[id]` · `PATCH /api/vpn-groups/[id]` · `DELETE /api/vpn-groups/[id]`
- **Akses:** Admin (`vpn-groups:manage`; CSRF wajib untuk `PATCH` & `DELETE`)
- **Payload `PATCH`:** parsial dari `POST` (`name`, `description`, `defaultMaxSessions`).
- **Respons (`200 OK`):** objek grup VPN (atau `null` pada `DELETE`).

---

## 6. Sesi Aktif RADIUS (`/api/active-sessions/*`)

### `GET /api/active-sessions`
- **Akses:** Admin (`active-sessions:read`)
- **Query Params:** `page` (default `1`), `limit` (1–100, default `20`), `search` (NIS/username), `clientIp`, `activeOnly` (`"true"` | `"false"`, default `"true"`).
- **Respons (`200 OK`):**
```json
{
  "success": true,
  "message": "Daftar sesi aktif berhasil dimuat",
  "data": [
    {
      "radAcctId": "101",
      "acctSessionId": "sess-001",
      "username": "20260001",
      "framedIpAddress": "10.10.0.15",
      "callingStationId": "203.0.113.10",
      "acctStartTime": "2026-05-10T00:05:00.000Z",
      "acctStopTime": null,
      "acctSessionTime": "360",
      "acctInputOctets": "102400",
      "acctOutputOctets": "512000",
      "acctTerminateCause": null
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

### `GET /api/active-sessions/summary`
- **Akses:** Admin (`active-sessions:read`)
- **Respons (`200 OK`):**
```json
{
  "success": true,
  "message": "Ringkasan sesi aktif berhasil dimuat",
  "data": {
    "activeCount": 42,
    "poolCapacity": 1022,
    "utilizationPercent": 4.11
  }
}
```

### `PATCH /api/active-sessions/[id]`
- **Akses:** Admin (`active-sessions:force-close`) + CSRF
- **Payload (`application/json`):**
```json
{
  "reason": "Sesi macet setelah perangkat siswa mati"
}
```
  - `reason`: opsional, maks. 255 karakter
- **Efek:** Menutup sesi `radacct` yang masih aktif (`acctstoptime = NOW()`, `acctterminatecause = 'Admin-Reset'`) dan mencatat ke `audit_logs`.
- **Respons (`200 OK`):** sesi yang berhasil ditutup (atau `404`/`422` bila sesi sudah berhenti/tidak ditemukan).

---

## 7. Log Autentikasi RADIUS (`/api/auth-logs/*`)

Read-only dari tabel `radpostauth`.

### `GET /api/auth-logs`
- **Akses:** Admin (`auth-logs:read`)
- **Query Params:** `page` (default `1`), `limit` (1–100, default `20`), `search` (NIS/username), `reply` (`"Access-Accept"` | `"Access-Reject"`), `dateFrom`, `dateTo`.
- **Respons (`200 OK`):**
```json
{
  "success": true,
  "message": "Log autentikasi berhasil dimuat",
  "data": [
    {
      "id": "501",
      "username": "20260001",
      "reply": "Access-Accept",
      "callingStationId": "203.0.113.10",
      "authDate": "2026-05-10T00:05:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

### `GET /api/auth-logs/summary`
- **Akses:** Admin (`auth-logs:read`)
- **Query Params:** `search`, `dateFrom`, `dateTo`.
- **Respons (`200 OK`):**
```json
{
  "success": true,
  "message": "Ringkasan log autentikasi berhasil dimuat",
  "data": {
    "total": 150,
    "accepted": 138,
    "rejected": 12
  }
}
```

---

## 8. Audit Log Admin (`/api/audit-logs`)

Read-only dan imutabel (hanya `GET`, tanpa `POST`/`PATCH`/`DELETE`).

### `GET /api/audit-logs`
- **Akses:** Admin (`audit-logs:read`)
- **Query Params:** `page` (default `1`), `limit` (1–100, default `20`), `action`, `resource`, `actorId`, `actorUsername`, `dateFrom`, `dateTo`.
- **Respons (`200 OK`):** metadata selalu disaring oleh `fieldGuard.ts` (tidak pernah berisi password, hash, atau token).
```json
{
  "success": true,
  "message": "Audit log berhasil dimuat",
  "data": [
    {
      "id": "77",
      "actorId": 1,
      "actorUsername": "admin_it",
      "action": "VPN_ACCOUNT_IMPORT",
      "resource": "vpn_accounts",
      "resourceId": null,
      "ipAddress": "203.0.113.5",
      "metadata": {
        "fileName": "sample-import-akun-vpn.xlsx",
        "fileSize": 9138,
        "duplicateMode": "SKIP",
        "summary": {
          "totalRows": 8,
          "createdCount": 8,
          "updatedCount": 0,
          "skippedCount": 0,
          "failedCount": 0
        }
      },
      "createdAt": "2026-12-23T05:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```
