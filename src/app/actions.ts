"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { buatSesi, hapusSesi, sandiCocok, sudahMasuk } from "@/lib/auth";
import { db } from "@/lib/db";
import { muat, terapkan } from "@/lib/store";

const BATAS_GAGAL = 10;
const JENDELA_MS = 15 * 60 * 1000;

export async function masuk(_: string, form: FormData): Promise<string> {
  const sejak = new Date(Date.now() - JENDELA_MS);
  if ((await db.gagalMasuk.count({ where: { waktu: { gte: sejak } } })) >= BATAS_GAGAL) return "Terlalu banyak percobaan. Coba lagi 15 menit lagi.";
  if (!sandiCocok(String(form.get("sandi") ?? ""))) {
    await db.gagalMasuk.create({ data: {} });
    return "Kata sandi salah.";
  }
  await db.gagalMasuk.deleteMany();
  await buatSesi();
  redirect("/");
}

export async function keluar() {
  await hapusSesi();
  redirect("/login");
}

const teks = z.string().max(120);
const id = z.string().min(1).max(120);
const uang = z.number().int().min(0).max(1e13);
const urutan = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const ym = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const daftar = <T extends z.ZodType>(x: T) => z.object({ up: z.array(x), del: z.array(id) });
const perBulan = z.object({ up: z.array(z.object({ bulan: ym, data: z.record(teks, uang) })), del: z.array(ym) });
const patch = z.object({
  tx: daftar(z.object({ id, tgl: z.string().regex(/^\d{4}-\d\d-\d\d$/), jenis: z.enum(["keluar", "masuk", "tabung", "tarik"]), ref: teks, nominal: uang, ket: teks, dibuat: urutan })),
  kat: daftar(z.object({ id, jenis: z.enum(["keluar", "masuk"]), nama: teks, urutan })),
  pos: daftar(z.object({ id, nama: teks, target: uang, tenggat: z.union([ym, z.literal("")]), awal: uang, urutan })),
  anggaran: perBulan,
  target: perBulan,
  setelan: z.object({ awal: z.number().int().min(-1e13).max(1e13), contoh: z.boolean() }).optional(),
});

export async function simpan(input: unknown): Promise<boolean> {
  if (!(await sudahMasuk())) redirect("/login");
  const p = patch.safeParse(input);
  if (!p.success) return false;
  await terapkan(p.data);
  return true;
}

export async function ambil() {
  if (!(await sudahMasuk())) redirect("/login");
  return muat();
}
