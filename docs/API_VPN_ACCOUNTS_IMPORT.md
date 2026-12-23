# API_VPN_ACCOUNTS_IMPORT.md — Dokumentasi API Import Excel Akun VPN

Dokumentasi lengkap kontrak endpoint, format template `.xlsx`, aturan validasi, alur dua tahap (**Preview → Commit**), keamanan upload, dan contoh respons untuk fitur **Import Akun VPN Siswa** (`/dashboard/vpn-accounts/import`).

## Ringkasan Endpoint

| Method | Endpoint | Autentikasi | CSRF | Rate Limit | Fungsi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/vpn-accounts/import/template` | Admin (`vpn-accounts:write`) | Tidak | — | Unduh template `.xlsx` dinamis (2 sheet) |
| `GET` | `/templates/sample-import-akun-vpn.xlsx` | File statis `public/` | Tidak | — | Unduh file contoh 8 baris dummy siap uji |
| `POST` | `/api/vpn-accounts/import/preview` | Admin (`vpn-accounts:write`) | Wajib (`x-csrf-token`) | `20 req / 15 menit` | Validasi & dry-run tanpa menulis DB |
| `POST` | `/api/vpn-accounts/import` | Admin (`vpn-accounts:write`) | Wajib (`x-csrf-token`) | `10 req / 15 menit` | Eksekusi import batch (50 baris, *partial success*) |

---

## 1. `GET /api/vpn-accounts/import/template`

Menghasilkan file `.xlsx` secara dinamis di memori (*in-memory buffer*) yang berisi daftar grup VPN aktif langsung dari tabel `vpn_groups`.

### Response Headers
- `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- `Content-Disposition: attachment; filename="template-import-akun-vpn-smpn29.xlsx"`
- `X-Content-Type-Options: nosniff`
- `Cache-Control: no-store`

### Struktur Sheet Template
1. **Sheet `Data Akun`**: kolom `nis` & `password` otomatis diformat sebagai Text (`@`), dropdown validasi untuk `grup_vpn` dan `status`, serta 1 baris contoh.
2. **Sheet `Petunjuk & Referensi`**: aturan format tiap kolom dan daftar `vpn_groups` aktif (`name`, `defaultMaxSessions`, `description`).

### Spesifikasi Kolom (`Data Akun`)

| Kolom Header | Alias yang Diterima | Wajib / Opsional | Tipe / Format | Contoh |
| :--- | :--- | :--- | :--- | :--- |
| `nis` | `username`, `nis siswa`, `nis_siswa` | **Wajib** | Text (`@`), 4–20 digit angka tanpa notasi ilmiah | `20260001` |
| `nama_lengkap` | `nama`, `nama lengkap`, `nama siswa`, `fullname`, `full_name` | **Wajib** | Text, 2–120 karakter | `Ahmad Pratama` |
| `password` | `sandi`, `kata sandi`, `kata_sandi` | Wajib saat `CREATE` (kecuali `autoGeneratePassword=true`); opsional saat `UPDATE` | Text (`@`), 4–128 karakter | `ContohPassword01!` |
| `grup_vpn` | `grup`, `group`, `group_name`, `groupname` | Opsional (default `siswa_vpn`) | Text, wajib terdaftar di `vpn_groups` | `siswa_vpn` |
| `status` | `aktif`, `is_active` | Opsional (default `AKTIF`) | `AKTIF` / `NONAKTIF` (`TRUE`/`FALSE`, `1`/`0`) | `AKTIF` |
| `max_sesi` | `max sesi`, `batas sesi`, `batas_sesi`, `max_sessions` | Opsional (default mengikuti grup) | Integer `1`–`5` | `1` |
| `mulai_ujian` | `mulai ujian`, `waktu_mulai`, `exam_start_at` | Opsional | Tanggal/waktu WIB (`YYYY-MM-DD HH:mm` / `DD/MM/YYYY HH:mm`) | `2026-05-10 07:00` |
| `selesai_ujian` | `selesai ujian`, `waktu_selesai`, `exam_end_at` | Opsional (wajib `> mulai_ujian`) | Tanggal/waktu WIB | `2026-05-10 12:00` |

> **File Contoh Statis:** Tersedia di `public/templates/sample-import-akun-vpn.xlsx` (8 baris dummy mencakup *leading zero*, status `NONAKTIF`, `max_sesi = 2`, tanpa jadwal, password kosong, dan format tanggal Indonesia).

---

## 2. `POST /api/vpn-accounts/import/preview`

Melakukan parsing, validasi penuh, deteksi duplikat internal file, deteksi akun existing (`ACTIVE`/`INACTIVE` vs `soft-deleted`), dan pencocokan `vpn_groups` **tanpa menulis perubahan ke database**.

### Request (`multipart/form-data`)
| Field | Tipe | Wajib | Keterangan |
| :--- | :--- | :--- | :--- |
| `file` | `File` | **Ya** | File `.xlsx`, maks. `5 MB`, maks. `2.000` baris data, maks. `20` kolom |
| `duplicateMode` | `"SKIP"` \| `"UPDATE"` | Tidak | Default `"SKIP"` |
| `autoGeneratePassword` | `"true"` \| `"false"` | Tidak | Default `"false"`. Bila `"true"`, password kosong pada akun `CREATE` ditandai `GENERATED` |

> **Penting:** Jangan mengisi header `Content-Type` secara manual di klien `fetch`; biarkan browser menetapkan boundary `multipart/form-data`.

### Contoh Respons Sukses (`200 OK`)
```json
{
  "success": true,
  "message": "Preview import akun VPN selesai diproses",
  "data": {
    "fileName": "sample-import-akun-vpn.xlsx",
    "fileSize": 9138,
    "fileSha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "duplicateMode": "SKIP",
    "autoGeneratePassword": false,
    "summary": {
      "totalRows": 8,
      "validCount": 7,
      "createCount": 7,
      "updateCount": 0,
      "skipCount": 0,
      "softDeletedConflictCount": 0,
      "errorCount": 1
    },
    "rows": [
      {
        "rowNumber": 2,
        "username": "20260001",
        "fullName": "Ahmad Pratama",
        "groupName": "siswa_vpn",
        "isActive": true,
        "maxSessions": 1,
        "examStartAt": "2026-05-10T00:00:00.000Z",
        "examEndAt": "2026-05-10T05:00:00.000Z",
        "hasPassword": true,
        "passwordSource": "PROVIDED",
        "action": "CREATE",
        "errors": []
      }
    ]
  }
}
```

### Catatan Keamanan Preview
- Password plaintext **tidak pernah** dikembalikan pada respons preview. Hanya `hasPassword` (boolean) dan `passwordSource` (`"PROVIDED"` | `"GENERATED"` | `"UNCHANGED"`).
- Nilai `action` per baris: `CREATE`, `UPDATE`, `SKIP`, `CONFLICT_SOFT_DELETED`, atau `ERROR`.

---

## 3. `POST /api/vpn-accounts/import`

Mengeksekusi import setelah admin meninjau hasil preview. Server melakukan **re-validasi penuh** dari file yang dikirim ulang (tidak mempercayai JSON preview dari klien).

### Request (`multipart/form-data`)
| Field | Tipe | Wajib | Keterangan |
| :--- | :--- | :--- | :--- |
| `file` | `File` | **Ya** | File `.xlsx` yang sama persis dengan tahap preview |
| `duplicateMode` | `"SKIP"` \| `"UPDATE"` | Tidak | Default `"SKIP"` |
| `autoGeneratePassword` | `"true"` \| `"false"` | Tidak | Default `"false"` |
| `expectedFileSha256` | `string` (64 hex) | Disarankan | Dicocokkan dengan SHA-256 file saat commit; bila berbeda mengembalikan `409 CONFLICT` |

### Perilaku Eksekusi
- Diproses dalam **batch 50 baris** dengan isolasi error per baris (*partial success*).
- Mode `UPDATE` **tidak menimpa password lama** apabila kolom `password` kosong.
- Password di-hash ke **`NT-Password`** (MD4 UTF-16LE hex uppercase 32 karakter) via `computeNtPassword()`.
- Bila `autoGeneratePassword=true` pada baris `CREATE` kosong, password sementara dibuat memakai CSPRNG (tanpa karakter ambigu `0/O/l/1` dan tanpa awalan formula), lalu dikembalikan **sekali pakai** pada `generatedCredentials` (tidak disimpan di DB/disk/log).
- Mencatat **1 entri Audit Log imutabel** (`action: "VPN_ACCOUNT_IMPORT"`, `resource: "vpn_accounts"`) berisi `fileName` (tersanitasi), `fileSize`, `fileSha256`, `duplicateMode`, `autoGeneratePassword`, dan `summary`. **Tanpa** password, hash, maupun dump baris.

### Contoh Respons Sukses (`200 OK`)
```json
{
  "success": true,
  "message": "Proses import akun VPN siswa selesai",
  "data": {
    "fileName": "sample-import-akun-vpn.xlsx",
    "fileSize": 9138,
    "fileSha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "duplicateMode": "SKIP",
    "autoGeneratePassword": true,
    "summary": {
      "totalRows": 8,
      "createdCount": 8,
      "updatedCount": 0,
      "skippedCount": 0,
      "softDeletedConflictCount": 0,
      "failedCount": 0
    },
    "failures": [],
    "generatedCredentials": [
      {
        "rowNumber": 7,
        "username": "20260006",
        "fullName": "Putri Amelia",
        "groupName": "siswa_vpn",
        "temporaryPassword": "<GENERATED_ONCE>"
      }
    ]
  }
}
```

---

## 4. Validasi & Kode Error Standar

| HTTP | Kode | Kondisi |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Ekstensi bukan `.xlsx`, magic bytes bukan ZIP OOXML (`50 4B 03 04`), ukuran > 5 MB, baris > 2.000, kolom > 20, header wajib tidak ada, atau file corrupt/terproteksi password |
| `401` | `UNAUTHORIZED` | Cookie sesi tidak ada atau kedaluwarsa |
| `403` | `FORBIDDEN` | Role tidak memiliki izin `vpn-accounts:write` atau header `x-csrf-token` tidak valid |
| `409` | `CONFLICT` | Nilai `expectedFileSha256` tidak cocok dengan file yang diunggah saat commit |
| `429` | `RATE_LIMITED` | Melebihi batas `20/15m` (preview) atau `10/15m` (commit) |

## 5. Mitigasi Keamanan Spreadsheet
- **In-memory processing:** file unggahan tidak pernah disimpan ke disk (`/app/storage`).
- **Anti formula injection:** cell berisi formula Excel ditolak saat import; output template dan ekspor CSV menetralkan awalan `=`, `+`, `-`, `@`, `\t`, `\r` dengan prefiks `'`.
- **Anti prototype pollution:** header `__proto__`, `constructor`, dan `prototype` diabaikan.
- **Anti notasi ilmiah NIS:** NIS berformat notasi ilmiah (mis. `1.23E+09`) ditolak dengan instruksi agar kolom diformat Text (`@`).
