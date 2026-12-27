Application Overview: Deskripsi sistem Helpdesk Management System (KodaDesk) berbasis Java & Spring Boot tanpa ketergantungan database (In-Memory Repository).

Features: CRUD Category & Ticket, Unique Ticket Number, Searching/Filtering/Sorting/Pagination berbasis Java Stream API, Secure File Upload/Download (Apache Tika MIME & signature inspection, Path Traversal protection), CSV Export dengan proteksi Formula Injection, Middleware (CorrelationIdFilter, SecurityHeadersFilter, HandlerLoggingInterceptor), Spring AOP Execution Time Monitoring, Actuator Health & Metrics, dan OpenAPI/Scalar UI.

Project Structure: Pohon direktori src/main/java/koda/helpdesk/... dan src/test/java/koda/helpdesk/....

Configuration & Profiles: Penjelasan application.yml, application-dev.yml, application-prod.yml, application-test.yml, serta variabel environment (SPRING_PROFILES_ACTIVE, SERVER_PORT, UPLOAD_DIR, FRONTEND_ORIGIN).

How to Run & Test:

Menjalankan aplikasi: ./mvnw spring-boot:run

Dokumentasi API interaktif: http://localhost:8080/scalar

Menjalankan seluruh Automated Test: ./mvnw test

## Weekly 11

Membutuhkan PostgreSQL. Migration `V3` dijalankan otomatis oleh Flyway saat aplikasi dimulai.

### Endpoint baru

| Endpoint | Akses | Keterangan |
| --- | --- | --- |
| `GET /api/approvals`, `GET /api/approvals/{id}` | Supervisor (timnya), Admin | Daftar dan detail approval request |
| `POST /api/approvals/{id}/approve` | Supervisor tim | Body: `version` dari approval |
| `POST /api/approvals/{id}/reject` | Supervisor tim | Body: `version` dan `reason` |
| `GET /api/notifications`, `GET /api/notifications/unread-count` | Pemilik | Parameter `unreadOnly=true` untuk yang belum dibaca |
| `PATCH /api/notifications/{id}/read`, `PATCH /api/notifications/read-all` | Pemilik | Menandai sudah dibaca |
| `GET /api/admin/audit-logs` | Admin | Search, filter, sort, dan pagination |
| `GET /api/tickets/export`, `GET /api/approvals/export` | Supervisor (timnya), Admin | Report CSV sesuai filter |
| `GET /api/support-teams/mine` | Semua | Tim tempat user aktif |
| `GET /api/support-teams/{id}/members` | Supervisor tim, Admin | Untuk memilih assignee |
| `PUT /api/admin/users/{id}/roles` | Admin | Mengganti seluruh role user |
| `PUT /api/admin/teams/{id}`, `PATCH /api/admin/teams/{id}/members/{userId}/status` | Admin | Mengubah tim dan status anggota |

`GET /api/tickets` juga menerima `view` (`REQUESTED`, `ASSIGNED`, `SUPERVISED`), `approvalStatus` (`NOT_REQUIRED`, `PENDING`, `APPROVED`, `REJECTED`), dan `unassigned=true`.

### Authentication

- `POST /api/auth/login` menyimpan JWT di cookie `kodadesk_token` (`HttpOnly`, `SameSite=Strict`, dan `Secure` di production), sehingga JavaScript tidak dapat membacanya. `POST /api/auth/logout` menghapus cookie tersebut.
- Client selain browser tetap dapat memakai `accessToken` dari response login di header `Authorization: Bearer`.
- Perlindungan CSRF: cookie tidak dikirim dari site lain, dan request dari origin yang tidak terdaftar di `app.cors.allowed-origins` ditolak dengan `403`.
- Frontend dan API harus berada di site yang sama, misalnya `app.example.com` dan `api.example.com`. Jika berbeda, gunakan `AUTH_COOKIE_SAME_SITE=None` dengan HTTPS.

### Approval

- Category dengan `requiresApproval = true` membuat ticket baru memiliki approval `PENDING`. Ticket tetap `OPEN` dan baru bisa dikerjakan setelah `APPROVED`.
- Supervisor tidak dapat memproses request miliknya sendiri. Keputusan kedua pada request yang sama mendapat `409`.
- Category pada ticket yang sudah memiliki approval tidak dapat diganti, dan ticket tersebut dibatalkan, bukan dihapus.

### Email

Email dikirim di background saat ticket di-assign, di-reassign, atau resolved melalui API dengan format [Resend](https://resend.com/docs/api-reference/emails). Kegagalan hanya dicatat di log dan tidak membatalkan perubahan ticket. Aktifkan dengan `EMAIL_ENABLED=true` dan isi `EMAIL_API_KEY` serta `EMAIL_FROM`; variabel lainnya ada di `.env.example`.

### Test

`./mvnw test` tidak membutuhkan Docker, database lokal, atau file `.env`. PostgreSQL untuk test diunduh oleh Maven, dan External API diganti dengan server lokal.

### Akun development

`admin`, `sup.it`, `sup.net`, `agent.andi`, `agent.sari`, `req.budi`, dan `req.dewi` dengan password `Password123!`.
