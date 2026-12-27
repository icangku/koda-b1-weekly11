# KodaDesk Frontend

Aplikasi web untuk KodaDesk, dibuat dengan React, TypeScript, Vite, dan Tailwind CSS. Semua data berasal dari REST API di folder `backend`.

## Menjalankan

1. Jalankan backend (lihat `../backend/README.md`). Alamat default-nya `http://localhost:8080`.
2. Di folder ini:

```sh
pnpm install
pnpm dev
```

Buka `http://localhost:5173`. Origin lain harus ditambahkan ke `app.cors.allowed-origins` di backend.

| Perintah | Fungsi |
| --- | --- |
| `pnpm dev` | Server development |
| `pnpm build` | Type check dan build ke `dist/` |
| `pnpm lint` | ESLint |

### Konfigurasi

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Alamat REST API |

Salin `.env.example` menjadi `.env` untuk mengubahnya. Nilai ini dibaca saat build dan terlihat oleh pengguna, jadi jangan isi dengan rahasia.

### Akun development

`admin`, `sup.it`, `sup.net`, `agent.andi`, `agent.sari`, `req.budi`, dan `req.dewi` dengan password `Password123!`.

## Struktur

| Folder | Isi |
| --- | --- |
| `src/api` | API service; `client.ts` mengirim cookie dan mengubah error backend menjadi `ApiError` |
| `src/auth` | Session, authentication state, dan protected route |
| `src/hooks` | Data dari API (TanStack Query), pagination, dan aksi yang mencegah submit ganda |
| `src/layouts` | Kerangka halaman |
| `src/pages` | Satu file per halaman atau kelompok halaman |
| `src/components` | Komponen yang dipakai bersama |
| `src/lib` | Format, label, dan aturan kecil tanpa state |

Routing memakai `HashRouter` (`/#/tickets`), sehingga hasil build dapat disajikan server statis tanpa aturan rewrite.

## Authentication

- **Penyimpanan token:** Backend menyimpan JWT di cookie `HttpOnly` dengan `SameSite=Strict` (dan `Secure` di production). Browser mengirimnya otomatis, dan JavaScript tidak dapat membacanya, sehingga celah XSS tidak dapat mencuri token dari cookie.
- **Yang disimpan frontend:** `localStorage` hanya berisi id user, waktu berakhir session, dan role yang sedang dipakai. Data ini bukan bukti login; backend tetap memeriksa cookie.
- **CSRF:** Cookie tidak dikirim dari site lain, dan backend menolak request dari origin yang tidak terdaftar.
- **Session:** Berlaku di semua tab dan bertahan saat browser ditutup, sampai token kedaluwarsa atau user logout. Login atau logout di satu tab juga berlaku di tab lain.
- **Token kedaluwarsa:** Session berakhir saat waktu token habis atau saat backend menjawab `401`. Setelah login ulang, pengguna kembali ke halaman sebelumnya.
- **Logout:** Backend menghapus cookie, lalu frontend menghapus authentication state dan seluruh data API di memori.
- **Role:** Halaman dan tombol mengikuti role, tetapi backend tetap memeriksa setiap akses. Role ada di dalam JWT, jadi perubahan role berlaku setelah user login ulang.
