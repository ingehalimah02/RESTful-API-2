## Quick Start

1. Install dependencies:
```bash
   cd openjob_api && npm install
```
2. Salin `.env.example` menjadi `.env` dan sesuaikan konfigurasi database, Redis, RabbitMQ
3. Jalankan migrasi database:
```bash
   npm run migrate up
```
4. Jalankan server:
```bash
   npm start
```
5. Untuk consumer (terminal terpisah):
```bash
   cd openjob_consumer && npm install && node consumer.js
```

# OpenJob RESTful API V2 - Testing Tutorial & Documentation

Dokumentasi ini menjelaskan langkah-langkah setup dan pengujian untuk fitur-fitur baru yang ditambahkan pada versi V2: **Upload Dokumen PDF**, **Caching dengan Redis**, dan **Message Queue dengan RabbitMQ**.

---

## 1. PERSYARATAN & SETUP LOKAL

### Variabel Lingkungan (.env)
Pastikan file `.env` di root direktori Anda memiliki konfigurasi berikut:

```env
# Database PostgreSQL
PGUSER=postgres
PGPASSWORD=postgres
PGDATABASE=openjob
PGHOST=localhost
PGPORT=5432

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379

# RabbitMQ Configuration
RABBITMQ_HOST=localhost
RABBITMQ_PORT=5672
RABBITMQ_USER=guest
RABBITMQ_PASSWORD=guest

# Email Notification Configuration (Nodemailer)
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USER=emailkamu@gmail.com
MAIL_PASSWORD=app_password_gmail
```

### Jalankan Migrasi Database
Untuk menambahkan kolom `file_name` pada tabel `documents`, jalankan perintah migrasi berikut:
```bash
npm run migrate
```

---

## 2. PANDUAN PENGUJIAN FITUR

### FITUR 1: UPLOAD DOKUMEN PDF
Endpoint ini sekarang menerima `multipart/form-data` dengan field `file` berformat PDF dan field `title` opsional.

#### Langkah Pengujian (menggunakan Postman / Insomnia):
1. **Dapatkan Auth Token**: Lakukan login (`POST /authentications`) untuk mendapatkan access token. Masukkan token tersebut sebagai `Bearer Token` di tab Authorization.
2. **Kirim Request POST /documents**:
   - Method: `POST`
   - URL: `http://localhost:3000/documents`
   - Body: pilih `form-data`
   - Tambahkan key `file` dengan tipe `File` dan pilih file PDF berukuran **maksimal 5 MB**.
   - Tambahkan key `title` (tipe `Text`, opsional) berisi nama dokumen Anda.
   - Kirim request. Anda akan menerima response sukses:
     ```json
     {
       "status": "success",
       "message": "Dokumen berhasil disimpan",
       "data": {
         "id": "doc-xxxx-xxxx-xxxx",
         "fileUrl": "http://localhost:3000/documents/doc-xxxx-xxxx-xxxx",
         "fileName": "doc-17177728394-123456789.pdf"
       }
     }
     ```
3. **Kirim Request GET /documents/:id**:
   - Buka URL `fileUrl` di browser Anda (atau panggil `GET /documents/:id` di Postman).
   - Server akan men-stream file PDF tersebut secara langsung dengan header `Content-Type: application/pdf`.
4. **Validasi Error**:
   - Coba unggah file selain PDF (misal `.jpg` atau `.txt`). Server akan merespon dengan status `400` dan pesan `"Hanya file PDF yang diperbolehkan"`.
   - Coba unggah file PDF yang berukuran > 5 MB. Server akan merespon dengan status `400` dan pesan `"Ukuran file maksimal 5 MB"`.

---

### FITUR 2: CACHING DENGAN REDIS
Caching diintegrasikan pada beberapa endpoint pencarian/detail data untuk mempercepat respons dan menghemat beban database.

#### Langkah Pengujian:
1. Pastikan server Redis lokal Anda sudah berjalan.
2. Lakukan request `GET` ke salah satu endpoint berikut:
   - `GET /companies/:id`
   - `GET /users/:id`
   - `GET /applications/:id`
   - `GET /applications/user/:userId`
   - `GET /applications/job/:jobId`
   - `GET /bookmarks` (Memerlukan header Auth)
3. **Request Pertama (Miss Cache)**:
   - Data diambil dari database PostgreSQL.
   - Header respons tidak akan memiliki `X-Data-Source`.
4. **Request Kedua & Seterusnya (Hit Cache)**:
   - Panggil endpoint yang sama dalam durasi kurang dari 1 jam.
   - Data langsung disajikan dari Redis.
   - Periksa header respons, Anda akan melihat header: `X-Data-Source: cache`.
5. **Uji Invalidasi**:
   - Jika Anda melakukan pembaruan/penghapusan data (misal `PUT /companies/:id` atau `DELETE /companies/:id`), cache terkait akan otomatis terhapus dari Redis.
   - Request `GET` berikutnya setelah update akan mengambil data segar dari DB lagi (Miss Cache).

---

### FITUR 3: MESSAGE QUEUE (RABBITMQ & standalone CONSUMER)
Setiap lamaran yang dibuat (`POST /applications`) akan mengirimkan pesan notifikasi asinkron ke RabbitMQ, yang kemudian dibaca oleh consumer standalone untuk mengirim email pemberitahuan ke pemilik job.

#### Langkah Pengujian:
1. Pastikan RabbitMQ server lokal Anda berjalan.
2. Jalankan proses consumer standalone di terminal terpisah:
   ```bash
   node consumer.js
   ```
3. Melalui Postman (sebagai pelamar yang telah login), buat lamaran baru:
   - Method: `POST`
   - URL: `http://localhost:3000/applications`
   - Body JSON: `{ "job_id": "job-xxxx-xxxx", "cover_letter": "Saya tertarik..." }`
4. Jika response sukses, periksa terminal **consumer.js**:
   - Anda akan melihat log penerimaan pesan: `[MQ Consumer] Menerima pesan: { application_id: 'app-xxxx' }`.
   - Consumer akan melakukan query ke database secara otomatis untuk mencari detail pelamar serta pemilik lowongan kerja tersebut.
   - Periksa email pemilik job (atau log di terminal jika Anda menggunakan credential email sandbox/testing). Anda akan menerima email notifikasi dari transporter Nodemailer berisi informasi nama pelamar, email pelamar, tanggal melamar, dan nama lowongan kerja.
