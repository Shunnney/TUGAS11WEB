# Us Homie — Laporan Deployment & Produksi

Aplikasi web **Us Homie** (*our little universe*) adalah ruang digital privat untuk dua sahabat jarak jauh yang dikembangkan sejak pekan 11 (autentikasi JWT + Bestie Coupons) dan disempurnakan di tugas 13 dengan fitur **Our Memories** (album scrapbook & upload foto), **Wishlist**, **Open When Letters**, **Calendar & Countdown**, serta **Bestie AI Planner** (terintegrasi Google Gemini API).

- **Stack**: React 19 (Vite 6) + NestJS 11 (TypeORM) + Neon Serverless PostgreSQL + Neon Object Storage (S3-compatible) + Google Gemini API
- **Repositori**: `https://github.com/Shunnney/TUGAS11WEB`

---

## 1. Deploy Proyek

Aplikasi dideploy penuh (frontend, backend, basis data, dan penyimpanan objek media) ke layanan cloud berikut:

| Komponen | Layanan Hosting | Keterangan |
| :--- | :--- | :--- |
| **Frontend** | Vercel (Vercel Services — Vite) | SPA React di-build menjadi aset statis & dilayani lewat CDN global |
| **Backend API** | Vercel (Vercel Services — NestJS) | Berjalan sebagai Vercel Serverless Function (region `sin1` — Singapura) |
| **Basis Data** | Neon Serverless PostgreSQL (PG 18) | Managed PostgreSQL region `aws-ap-southeast-1` (Singapura) |
| **Penyimpanan Foto** | Neon Object Storage (S3-compatible) | Bucket `media` (`public_read`) untuk foto album, avatar, wishlist, & countdown |
| **AI Provider** | Google Gemini API (`@google/genai`) | Dipanggil secara eksklusif dari backend NestJS (API key tidak pernah diekspos ke browser) |

### URL Aktif di Production
- **Frontend (Domain Publik)**: https://ushomie.vercel.app
- **Backend API Base URL**: https://ushomie.vercel.app/api
  - Contoh endpoint privat terproteksi JWT: `GET https://ushomie.vercel.app/api/coupons` (mengembalikan `401 Unauthorized` tanpa Bearer token)
  - Endpoint Autentikasi: `POST https://ushomie.vercel.app/api/auth/register` & `POST https://ushomie.vercel.app/api/auth/login`
  - Endpoint AI Planner: `GET https://ushomie.vercel.app/api/ai/status` & `POST https://ushomie.vercel.app/api/ai/plan`

### Tangkapan Layar Aplikasi di Production

1. **Aplikasi berjalan di domain publik (`https://ushomie.vercel.app`)**

   ![Aplikasi Us Homie di Production](SS/01-app-production.png)

2. **Fitur Bestie AI Planner berfungsi di production**

   ![Fitur Bestie AI Planner di Production](SS/02-ai-production.png)

---

## 2. Audit Konfigurasi

Seluruh nilai sensitif dan konfigurasi spesifik lingkungan (port, secret JWT, connection string database, API key AI, kredensial object storage, hingga URL API frontend) telah diaudit dan dipindahkan ke **Environment Variables** agar tidak ada satu pun rahasia atau konfigurasi lokal yang tertinggal secara *hard-coded* di kode sumber.

### Daftar Variabel Konfigurasi yang Diaudit

| Variabel | Lokasi Kode | Fungsi |
| :--- | :--- | :--- |
| `DATABASE_URL` | `backend/src/app.module.ts` | Connection string PostgreSQL (lokal vs Neon production) |
| `JWT_SECRET` | `backend/src/auth/auth.module.ts` | Kunci penandatanganan & verifikasi token JWT |
| `PORT`, `FRONTEND_URL`, `VERCEL` | `backend/src/main.ts` | Port server HTTP & konfigurasi origin CORS |
| `AI_PROVIDER`, `GEMINI_API_KEY`, `AI_MODEL`, `GOOGLE_PLACES_API_KEY`, `OPENAI_API_KEY` | `backend/src/ai/ai.service.ts` | Pemilihan provider AI dan API key (hanya di backend) |
| `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `NEON_STORAGE_BUCKET` | `backend/src/uploads/storage.service.ts` | Kredensial S3-compatible untuk Neon Object Storage |
| `VITE_API_URL` | `frontend/src/api.js` | Base URL backend API untuk frontend |

File `.env`, `.env.local`, dan `.neon` dimasukkan ke `.gitignore`, sementara template non-sensitif disediakan di `backend/.env.example`. Di production, seluruh nilai tersebut disimpan terenkripsi pada **Vercel Project Settings → Environment Variables**.

### Perbandingan Kode (Sebelum vs Sesudah)

#### a. Connection String Basis Data (`backend/src/app.module.ts`)

**Sebelum (hard-coded):**
```ts
TypeOrmModule.forRoot({
  type: 'postgres',
  url: 'postgres://postgres:password123@localhost:5432/bestie_coupons',
  autoLoadEntities: true,
  synchronize: true,
})
```

**Sesudah (environment variable + auto-SSL untuk Neon):**
```ts
TypeOrmModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (c: ConfigService) => {
    const url = c.getOrThrow<string>('DATABASE_URL').trim().replace(/^["']|["']$/g, '');
    const useSsl = url.includes('neon.tech') || url.includes('sslmode=require');
    return {
      type: 'postgres' as const,
      url,
      ...(useSsl ? { ssl: true } : {}),
      autoLoadEntities: true,
      synchronize: true,
    };
  },
})
```

#### b. JWT Secret (`backend/src/auth/auth.module.ts`)

**Sebelum (hard-coded):**
```ts
JwtModule.register({
  global: true,
  secret: 'super-secret-jwt-key',
  signOptions: { expiresIn: '1h' },
})
```

**Sesudah (environment variable):**
```ts
JwtModule.registerAsync({
  global: true,
  inject: [ConfigService],
  useFactory: (c: ConfigService) => ({
    secret: c.getOrThrow<string>('JWT_SECRET'),
    signOptions: { expiresIn: '1h' },
  }),
})
```

#### c. Port & CORS Origin (`backend/src/main.ts`)

**Sebelum (hard-coded):**
```ts
app.enableCors({ origin: 'http://localhost:5173' });
await app.listen(3000);
```

**Sesudah (environment variable):**
```ts
const corsOrigin = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',').map((s) => s.trim())
  : process.env.VERCEL
    ? true
    : 'http://localhost:5173';
app.enableCors({ origin: corsOrigin });
await app.listen(process.env.PORT ?? 3000);
```

#### d. API Key Fitur AI (`backend/src/ai/ai.service.ts`)

**Sebelum (hard-coded):**
```ts
const ai = new GoogleGenAI({ apiKey: 'AIzaSy-hardcoded-key-contoh' });
```

**Sesudah (environment variable di backend via `ConfigService`):**
```ts
const preferred = (this.config.get<string>('AI_PROVIDER') ?? '').trim().toLowerCase();
const geminiKey = (this.config.get<string>('GEMINI_API_KEY') ?? '').trim();
const openaiKey = (this.config.get<string>('OPENAI_API_KEY') ?? '').trim();
const configuredModel = (this.config.get<string>('AI_MODEL') ?? '').trim();
```

#### e. Kredensial Object Storage (`backend/src/uploads/storage.service.ts`)

**Sebelum (local disk hard-coded):**
```ts
export const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
```

**Sesudah (Neon Object Storage via environment variable):**
```ts
const clean = (key: string, fallback = '') =>
  (this.config.get<string>(key) ?? fallback).trim().replace(/^["']|["']$/g, '');

this.endpoint = clean('AWS_ENDPOINT_URL_S3').replace(/\/$/, '');
this.bucket = clean('NEON_STORAGE_BUCKET', 'media');
const region = clean('AWS_REGION', 'us-east-1');
const accessKeyId = clean('AWS_ACCESS_KEY_ID');
const secretAccessKey = clean('AWS_SECRET_ACCESS_KEY');
```

#### f. Base URL API di Frontend (`frontend/src/api.js`)

**Sebelum (hard-coded):**
```js
export const API_BASE = 'http://localhost:3000';
```

**Sesudah (environment-aware):**
```js
export const API_BASE = (
  import.meta.env.VITE_API_URL ??
  (import.meta.env.PROD ? '/api' : 'http://localhost:3000')
).replace(/\/$/, '');
```

### Risiko Jika Nilai Sensitif Tertinggal di Kode & Di-push ke Repositori Publik
1. **Kebocoran `DATABASE_URL`**: Siapa pun di internet (termasuk bot pemindai GitHub otomatis) dapat langsung terhubung ke basis data production untuk mencuri data pengguna, mengubah isi tabel, atau menghapus seluruh database.
2. **Kebocoran `JWT_SECRET`**: Penyerang dapat memalsukan (*forge*) token JWT untuk akun mana pun tanpa perlu mengetahui password pengguna, sehingga melewati seluruh mekanisme autentikasi (`AuthGuard`).
3. **Kebocoran `GEMINI_API_KEY` / `OPENAI_API_KEY` / `GOOGLE_PLACES_API_KEY`**: API key akan cepat disalahgunakan pihak ketiga untuk mengirim ribuan request AI, menyebabkan kuota habis seketika atau tagihan membengkak tidak terkendali, serta berisiko diblokir otomatis oleh Google/OpenAI.
4. **Kebocoran `AWS_ACCESS_KEY_ID` & `AWS_SECRET_ACCESS_KEY`**: Penyerang dapat mengunggah konten ilegal, menimpa, atau menghapus seluruh foto kenangan di bucket Neon Object Storage, serta memicu lonjakan biaya transfer/egress.
5. **Hard-coded `localhost` / `PORT`**: Aplikasi gagal berjalan di production (CORS error, koneksi ditolak ke `localhost:3000`, atau gagal bind ke port dinamis platform) dan memaksa perubahan kode hanya untuk berpindah lingkungan (*dev* / *staging* / *production*).

---

## 3. Database Production

### Basis Data Terkelola yang Digunakan
Untuk lingkungan production, proyek ini menggunakan **Neon Serverless PostgreSQL** (PostgreSQL 18) pada region **AWS Asia Pacific — Singapore (`aws-ap-southeast-1`)** yang berdekatan secara geografis dengan Vercel Serverless Function (`sin1`) untuk meminimalkan latensi query. Selain database, penyimpanan media juga menggunakan **Neon Object Storage** (bucket `media`) yang dikelola secara *infrastructure-as-code* melalui `neon.ts` dan mendukung *copy-on-write branching* bersama database.

### Perbedaan Perlakuan Migrasi & Koneksi: Lokal vs Production

| Aspek | Pengembangan Lokal | Production (Neon PostgreSQL) |
| :--- | :--- | :--- |
| **Instance & Enkripsi** | PostgreSQL lokal di `localhost:5432` tanpa TLS/SSL | Managed Neon PostgreSQL dengan enkripsi **TLS wajib** (`sslmode=require`, `ssl: true` di TypeORM) |
| **Connection Pooling** | Koneksi direct langsung ke server lokal | Aplikasi memakai **pooled connection** (`-pooler` via PgBouncer) agar aman terhadap lonjakan koneksi paralel di serverless; migrasi/dump memakai **direct connection** (`DATABASE_URL_UNPOOLED`) karena PgBouncer mode transaksi tidak mendukung state sesi DDL tertentu |
| **Perlakuan Migrasi Skema** | Menggunakan TypeORM `synchronize: true` untuk iterasi cepat saat menambah/mengubah entitas lokal tanpa membuat file migrasi manual | Pada tahap inisialisasi awal coursework, tabel dibuat saat startup pertama. Namun untuk operasional production yang aman, perubahan skema **tidak boleh** mengandalkan `synchronize: true` terus-menerus karena TypeORM dapat otomatis menjalankan `DROP COLUMN` / `ALTER TABLE` yang berisiko menghilangkan data production serta menambah *cold-start overhead* setiap serverless boot. Praktik production yang diterapkan/direkomendasikan adalah: (1) membuat **branch uji** di Neon (`neon checkout dev --create`), (2) men-generate & menguji file migrasi eksplisit (`typeorm migration:run`) via `DATABASE_URL_UNPOOLED` di branch uji, (3) memverifikasi data tetap utuh, baru (4) menerapkan migrasi ke branch `production` dengan `synchronize: false`. |

---

## 4. CORS di Aplikasi

### Konfigurasi Spesifik di Proyek
1. **Konfigurasi CORS & Security Header di Backend (`backend/src/main.ts`)**:
   ```ts
   app.set('trust proxy', 1);
   app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

   const corsOrigin = process.env.FRONTEND_URL
     ? process.env.FRONTEND_URL.split(',').map((s) => s.trim())
     : process.env.VERCEL
       ? true
       : 'http://localhost:5173';
   app.enableCors({ origin: corsOrigin });
   ```
   - `app.enableCors(...)` secara eksplisit mengizinkan origin frontend (baik `http://localhost:5173` saat pengembangan lokal lintas-origin ke `http://localhost:3000`, maupun daftar domain di `FRONTEND_URL` / origin Vercel di production), termasuk header `Authorization` untuk Bearer JWT dan method `GET, POST, PATCH, DELETE`.
   - `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })` menjaga seluruh header keamanan aktif (CSP, `X-Content-Type-Options`, HSTS) sekaligus memastikan gambar dari origin berbeda (seperti URL publik Neon Object Storage) tidak diblokir oleh kebijakan CORP browser.
   - `app.set('trust proxy', 1)` memastikan rate limiter (`@nestjs/throttler`) membaca IP asli klien di balik reverse proxy Vercel.

2. **Routing Terpadu di Production (`vercel.json` + Middleware `/api`)**:
   Pada production, `vercel.json` menyatukan service `frontend` (Vite) dan `backend` (NestJS) di bawah domain `https://ushomie.vercel.app` melalui rewrite `/api/(.*)` → service `backend` dan `/(.*)` → service `frontend`. Di backend (`backend/src/main.ts`), middleware ringan menghapus prefix `/api` sebelum masuk ke router NestJS, sehingga request dari browser ke `/api/auth/login`, `/api/coupons`, `/api/memories`, dan `/api/ai/plan` berjalan mulus tanpa CORS error, sekaligus tetap mendukung pemanggilan lintas-origin ke media Neon Object Storage.

### Bukti Tab Network Tanpa CORS Error

![Bukti Komunikasi Frontend-Backend di Tab Network](SS/03-network-cors.png)

---

## 5. Laporan Akhir — Kendala Nyata Saat Deploy

Berikut kendala nyata yang benar-benar dialami selama proses deployment **Us Homie** ke Vercel + Neon:

### Kendala 1: Gagal Registrasi & Login di Production (`ECONNREFUSED 127.0.0.1:5432`)
- **Kategori Akar Penyebab**: **Config & Koneksi DB**
- **Gejala**: Setelah deployment pertama berstatus `READY` di `https://ushomie.vercel.app`, halaman frontend terbuka normal, tetapi setiap percobaan membuat akun (`POST /api/auth/register`) maupun login (`POST /api/auth/login`) selalu gagal dengan pesan `"Something went wrong"`.
- **Proses Diagnosis**:
  1. Memeriksa **Vercel Runtime Logs** untuk deployment `dpl_5VbHDQgHztqdm4PXCMt9xFA2EAWk` pada fungsi `backend`.
  2. Ditemukan log error berulang:
     ```text
     ERROR [TypeOrmModule] Unable to connect to the database. Retrying (1)...
     Error: connect ECONNREFUSED 127.0.0.1:5432
     ```
  3. Diperiksa kembali file lokal `.env.local` hasil `neon env pull` dan konfigurasi Environment Variables di Vercel. Ternyata `.env.local` membungkus nilai dengan tanda kutip ganda (`DATABASE_URL="postgresql://..."`). Saat disalin beserta tanda kutip (atau tertukar dengan nilai lokal di `backend/.env`), parser `pg-connection-string` gagal membaca host Neon dan otomatis fallback ke default PostgreSQL `127.0.0.1:5432`, menyebabkan `NestFactory.create()` tertahan mencoba koneksi dan tidak sempat menyelesaikan `app.listen()`.
- **Solusi**:
  1. Memperbarui variabel `DATABASE_URL` di Vercel Environment Variables dengan URL pooled Neon (`neon.tech`) tanpa tanda kutip.
  2. Menambahkan sanitasi defensif `.trim().replace(/^["']|["']$/g, '')` pada pembacaan `DATABASE_URL` di `backend/src/app.module.ts` dan kredensial `AWS_*` di `backend/src/uploads/storage.service.ts` agar kebal terhadap tanda kutip tak sengaja.

### Kendala 2: Penyimpanan Upload Foto ke Local Disk Tidak Kompatibel dengan Serverless
- **Kategori Akar Penyebab**: **Karakteristik Platform**
- **Gejala / Diagnosis**: Sebelum deploy, modul upload (`backend/src/uploads/uploads.controller.ts`) memakai `multer.diskStorage` ke folder `process.cwd()/uploads` dengan `fs.mkdirSync()`, dan mengirim hingga 15 foto dalam satu request. Pada Vercel Serverless Functions, filesystem di luar `/tmp` bersifat **read-only** (sehingga `fs.mkdirSync` gagal saat runtime), file di `/tmp` bersifat sementara, dan batas payload request adalah **4.5 MB**.
- **Solusi**:
  1. Mengaktifkan **Neon Object Storage** (bucket `media`, `public_read`) melalui `neon.ts` + `neon deploy`.
  2. Mengganti `multer.diskStorage` menjadi `multer.memoryStorage()` dan mengunggah buffer langsung ke Neon Object Storage lewat `@aws-sdk/client-s3` (`forcePathStyle: true`) dengan penghapusan objek otomatis saat foto/album dihapus.
  3. Memecah multi-upload album di `frontend/src/api.js` menjadi batch kecil (3 foto per batch melalui `POST /uploads/image`) agar selalu berada di bawah batas 4.5 MB per request.

### Kendala 3: Deteksi Multi-Service `backend` Hilang pada Layar Import Vercel
- **Kategori Akar Penyebab**: **Config / Build Platform**
- **Gejala / Diagnosis**: Saat pertama kali menambahkan `vercel.json` tanpa properti `"framework"` eksplisit di dalam `services` (dan dengan nested service `rewrites`), layar import Vercel hanya menampilkan service `frontend` (Vite) dan menyembunyikan `backend` (NestJS).
- **Solusi**: Menetapkan `"framework": "nestjs"` dan `"framework": "vite"` secara eksplisit di bawah `services` pada `vercel.json` sesuai spesifikasi Vercel Services, serta memindahkan normalisasi prefix `/api` ke middleware Express di `backend/src/main.ts` sehingga kedua service terdeteksi, ter-build, dan ter-deploy bersama di satu domain.

### Bukti Diagnosis di Vercel

![Bukti Log Diagnosis di Vercel](SS/04-vercel-logs-troubleshoot.png)