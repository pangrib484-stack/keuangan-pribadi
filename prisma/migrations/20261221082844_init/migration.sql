-- CreateTable
CREATE TABLE "Transaksi" (
    "id" TEXT NOT NULL,
    "tgl" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "nominal" BIGINT NOT NULL,
    "ket" TEXT NOT NULL,
    "dibuat" BIGINT NOT NULL,

    CONSTRAINT "Transaksi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kategori" (
    "id" TEXT NOT NULL,
    "jenis" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "urutan" BIGINT NOT NULL,

    CONSTRAINT "Kategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tujuan" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "target" BIGINT NOT NULL,
    "tenggat" TEXT NOT NULL,
    "awal" BIGINT NOT NULL,
    "urutan" BIGINT NOT NULL,

    CONSTRAINT "Tujuan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Anggaran" (
    "bulan" TEXT NOT NULL,
    "data" JSONB NOT NULL,

    CONSTRAINT "Anggaran_pkey" PRIMARY KEY ("bulan")
);

-- CreateTable
CREATE TABLE "Target" (
    "bulan" TEXT NOT NULL,
    "data" JSONB NOT NULL,

    CONSTRAINT "Target_pkey" PRIMARY KEY ("bulan")
);

-- CreateTable
CREATE TABLE "Pengaturan" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "awal" BIGINT NOT NULL DEFAULT 0,
    "contoh" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Pengaturan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GagalMasuk" (
    "id" SERIAL NOT NULL,
    "waktu" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GagalMasuk_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Transaksi_tgl_idx" ON "Transaksi"("tgl");
