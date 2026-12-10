# Evaluasi Upgrade Go Fiber `v3.4.0` → `v3.7.0`

Dokumen ini merangkum perubahan Go Fiber dari `v3.4.0` hingga `v3.7.0`, dampaknya terhadap seluruh service Go di workspace (`/home/pangestu/data`), serta daftar file yang terdampak jika upgrade dilakukan pada siklus rilis berikutnya.

---

## 1. Status Saat Ini

Keempat Go module saat ini menggunakan `go 1.26.0` dan `github.com/gofiber/fiber/v3 v3.4.0`:

| Repository | File `go.mod` | Versi Fiber | Versi `fasthttp` eksplisit |
| :--- | :--- | :--- | :--- |
| `app-core` | `go/go.mod` | `v3.4.0` | *(mengikuti Fiber)* |
| `sanautocars` | `api/go.mod` | `v3.4.0` | `v1.72.0` |
| `putrajaya` | `api/go.mod` | `v3.4.0` | `v1.72.0` |
| `kingmobilindo` | `api/go.mod` | `v3.4.0` | `v1.72.0` |

---

## 2. Ringkasan Perubahan Fiber (`v3.4.0` → `v3.7.0`)

### A. Bug Fix & Security Hardening
- **Tidak ada CVE kritis baru** yang diterbitkan khusus untuk Fiber `v3.5.0`–`v3.7.0` (CVE Fiber v3 sebelumnya telah ditambal di `v3.1.0`–`v3.3.0`).
- **Static Middleware Symlink Confinement (`v3.7.0`)**: Penambahan `AllowSymlinksOutsideRoot` (default `false`) pada `middleware/static` untuk memperlakukan symlink atau path absolut yang keluar dari root direktori sebagai file tidak ditemukan.
- **Graceful Shutdown & Streaming (`fasthttp v1.78.0` di `v3.7.0`)**: Memperbaiki response yang dapat hilang saat *graceful shutdown* dan memastikan streamed body melaporkan truncation dengan benar.
- **HTTP Parser & File Server Hardening (`fasthttp v1.75.0`–`v1.78.0`)**:
  - Mencegah *connection desynchronization* pada keep-alive setelah response body dilewati (mis. `HEAD` request).
  - Perbaikan penanganan header `Range` / `If-Modified-Since` pada file server, request framing, dan multipart parsing.
- **Routing, Path & Forwarded Headers (`v3.5.0`–`v3.7.0`)**:
  - Normalisasi path sesuai RFC 3986 sebelum routing dan perbaikan optional path parameter agar tidak menelan `/`.
  - Melewati elemen kosong pada header `Forwarded` (`host`/`proto`) dan perbaikan loop `Next` pada middleware.

### B. Performa & Fitur Baru
- **Performa `fasthttp v1.75.0`–`v1.78.0` + Router `v3.6.0`**:
  - Parsing & validasi header dalam *single-pass*, pengurangan alokasi/memory copy saat menulis response, *in-memory cache* untuk file statis kecil (≤ 8 KiB), serta *precomputed probe-constant filter* pada router.
  - Membawa throughput Fiber v3 kembali setara/lebih cepat dari v2 tanpa perlu ubah kode aplikasi.
- **`DisableFlashMessages` di `fiber.Config` (`v3.6.0`)**: Mematikan scanning cookie `fiber_flash` pada setiap request.
- **Tokenless Cross-Origin Protection (`csrf.NewCrossOriginProtection`, `v3.6.0`)**: Proteksi cross-origin berbasis `Sec-Fetch-Site` dan `Origin` tanpa token/cookie/storage (opsional).
- **Binding `map[string]T` di Query/Form (`v3.7.0`)**: Mendukung binding parameter dinamis seperti `?filter[brand]=toyota` ke struct field `map[string]string` (berguna untuk fitur baru ke depan).

---

## 3. Penilaian: Kenaikan vs Effort

- **Urgensi:** **Tidak mendesak (bukan urgent bug fix).** Tidak ada CVE kritis yang mengharuskan patch darurat di production.
- **Effort:**
  - *Kode:* Hampir nol (tidak ada breaking change API dari `v3.4.0` → `v3.7.0`).
  - *Operasional:* Sedang, karena harus rilis berurutan di 4 repository (`app-core/go` dulu, lalu tag versi baru, kemudian bump di 3 repo API + test/build di CachyOS + deploy 3 service).
- **Rekomendasi:** Tidak perlu dilakukan terpisah sekarang; **gabungkan saat siklus update `app-core/go` atau rilis fitur berikutnya**.

---

## 4. Temuan dari Infra & Nginx (`/code/deployment/conf/nginx/conf.d`)

Pengecekan konfigurasi `webserver_nginx` dan Docker Swarm `UpdateConfig` menunjukkan beberapa hal yang sudah ditangani di layer infra:

1. **Kompresi (`gzip`) sudah dihandle oleh Nginx (`performance.conf`)**
   - Nginx mengaktifkan `gzip on`, `gzip_vary on`, `gzip_proxied any`, `gzip_comp_level 5`, `gzip_min_length 256` (termasuk `application/json`, tanpa file binary/media).
   - Di `app-core/go/serverbase/serverbase.go`, Fiber juga memasang `compress.New(compress.Config{Level: compress.LevelBestSpeed})` secara global.
   - **Peluang optimasi kode:** middleware `compress.New` di `serverbase.go` bisa dipertimbangkan untuk **dihapus** agar kompresi cukup dilakukan sekali di Nginx (menghemat CPU container Go sekaligus otomatis tidak mengompresi `/media/*`), *atau* dibiarkan jika tetap ingin kompresi tersedia saat hit langsung tanpa Nginx.
2. **Routing `/media/*` tetap lewat Go (`api.*.com.conf`)**
   - `api.sanautocars.com.conf`, `api.putrajayaps.com.conf`, dan `api.kingmobilindo.com.conf` mem-`proxy_pass` seluruh `/` ke upstream `*_api` (karena `/media/*` diproteksi JWT). Jadi perilaku `AllowSymlinksOutsideRoot: false` di Fiber `v3.7.0` tetap berlaku.
3. **Keepalive Nginx → Go (`performance.conf`)**
   - Upstream Nginx memakai `keepalive 32`, `keepalive_requests 1000`, `keepalive_timeout 60s` dengan `proxy_http_version 1.1`. Ini selaras dengan perbaikan keep-alive & *graceful shutdown* di `fasthttp v1.75.0`–`v1.78.0`.
4. **Zero-Downtime Deploy (`UpdateConfig` Docker Swarm)**
   - Service API memakai `Order: "start-first"` (`Parallelism: 1`, `FailureAction: "rollback"`). Container baru naik dan lolos healthcheck sebelum container lama dimatikan, sehingga deploy upgrade nanti **zero downtime**.

---

## 5. Daftar Perubahan File & Lokasi (Jika Upgrade Dilakukan)

### Tahap 1 — `app-core` (`ajiepangestu/app-core`)
1. **`go/go.mod`**
   - Bump `github.com/gofiber/fiber/v3` dari `v3.4.0` → `v3.7.0` (lalu `go mod tidy` di CachyOS, otomatis memperbarui `go/go.sum`).
2. **`go/serverbase/serverbase.go`** (di fungsi `NewApp`, sekitar baris `87–102`)
   - Tambahkan `DisableFlashMessages: true` pada `fiber.Config` untuk melewati scanning cookie `fiber_flash` di setiap request API stateless.
   - *(Opsional)* Pertimbangkan menghapus `compress.New(...)` karena `gzip` sudah dihandle oleh Nginx (`performance.conf`).
3. **Tag & release versi baru `github.com/ajiepangestu/app-core/go`** (saat ini `v0.12.6`).

### Tahap 2 — `sanautocars`, `putrajaya`, `kingmobilindo`
Dilakukan di ketiga repo berikut setelah `app-core/go` dirilis:

1. **`sanautocars`**
   - `api/go.mod` (+ `api/go.sum`): bump `github.com/ajiepangestu/app-core/go`, `github.com/gofiber/fiber/v3` (`v3.7.0`), dan `github.com/valyala/fasthttp` (`v1.78.0`).
   - `api/internal/server/server.go` (sekitar baris `163`, `mediaGroup.Get("/*", static.New(cfg.MediaDir))`):
     - **Verifikasi** bahwa `cfg.MediaDir` di production tidak mengandalkan symlink keluar root; jika ada symlink ke luar `MediaDir` yang disengaja, ubah menjadi `static.New(cfg.MediaDir, static.Config{AllowSymlinksOutsideRoot: true})`.

2. **`putrajaya`**
   - `api/go.mod` (+ `api/go.sum`): bump `github.com/ajiepangestu/app-core/go`, `github.com/gofiber/fiber/v3` (`v3.7.0`), dan `github.com/valyala/fasthttp` (`v1.78.0`).
   - `api/internal/server/server.go` (sekitar baris `187`, `mediaGroup.Get("/*", static.New(cfg.MediaDir))`):
     - **Verifikasi** symlink pada `cfg.MediaDir` dengan aturan yang sama.

3. **`kingmobilindo`**
   - `api/go.mod` (+ `api/go.sum`): bump `github.com/ajiepangestu/app-core/go`, `github.com/gofiber/fiber/v3` (`v3.7.0`), dan `github.com/valyala/fasthttp` (`v1.78.0`).
   - `api/internal/server/server.go` (sekitar baris `208`, `mediaGroup.Get("/*", static.New(cfg.MediaDir))`):
     - **Verifikasi** symlink pada `cfg.MediaDir` dengan aturan yang sama.

### Tahap 3 — Verifikasi & Deploy (CachyOS)
Seluruh `go test ./...`, build binary/image, dan `make deploy` dijalankan dari CachyOS (`~/data/<project>`) sesuai workflow deployment.
