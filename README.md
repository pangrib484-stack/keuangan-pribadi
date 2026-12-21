# Keuangan pribadi

Pencatat keuangan pribadi (Next.js, Prisma, PostgreSQL) untuk satu pengguna.

## Jalankan di komputer

    cp .env.example .env    # isi APP_PASSWORD dan AUTH_SECRET
    npm install
    npm run db:up
    npm run db:migrate
    npm run dev

## Online lewat Vercel

1. Buat database PostgreSQL (misalnya Neon atau Supabase).
2. Push proyek ini ke repositori GitHub (privat), lalu impor di Vercel.
3. Isi Environment Variables: `DATABASE_URL` (pooled), `DIRECT_URL` (langsung),
   `APP_PASSWORD` (kata sandi baru yang kuat), `AUTH_SECRET` (`openssl rand -hex 32`).
4. Deploy. Skrip `vercel-build` menjalankan migrasi database secara otomatis.

Data lokal bisa dipindahkan lewat menu Data: Unduh cadangan, lalu Pulihkan di versi online.
