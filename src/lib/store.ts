import "server-only";
import { db } from "./db";
import { katBawaan, type Data, type Jenis, type Kat, type Patch, type PerBulan } from "./model";

export async function muat(): Promise<Data> {
  if (!(await db.kategori.count())) await db.kategori.createMany({ data: katBawaan(), skipDuplicates: true });
  const [tx, kat, pos, anggaran, target, setelan] = await db.$transaction([
    db.transaksi.findMany({ orderBy: { dibuat: "asc" } }),
    db.kategori.findMany({ orderBy: { urutan: "asc" } }),
    db.tujuan.findMany({ orderBy: { urutan: "asc" } }),
    db.anggaran.findMany(),
    db.target.findMany(),
    db.pengaturan.findUnique({ where: { id: 1 } }),
  ]);
  const perBulan = (a: { bulan: string; data: unknown }[]): PerBulan => Object.fromEntries(a.map((x) => [x.bulan, x.data as Record<string, number>]));
  return {
    contoh: setelan?.contoh ?? false,
    awal: Number(setelan?.awal ?? 0),
    tx: tx.map((t) => ({ ...t, jenis: t.jenis as Jenis, nominal: Number(t.nominal), dibuat: Number(t.dibuat) })),
    kat: kat.map((k) => ({ ...k, jenis: k.jenis as Kat["jenis"], urutan: Number(k.urutan) })),
    pos: pos.map((p) => ({ ...p, target: Number(p.target), awal: Number(p.awal), urutan: Number(p.urutan) })),
    anggaran: perBulan(anggaran),
    target: perBulan(target),
  };
}

/** Ganti baris yang berubah dan hapus yang dibuang, semuanya dalam satu transaksi database. */
export async function terapkan(p: Patch) {
  const ids = (x: { up: { id: string }[]; del: string[] }) => ({ where: { id: { in: [...x.del, ...x.up.map((r) => r.id)] } } });
  const bulan = (x: Patch["anggaran"]) => ({ where: { bulan: { in: [...x.del, ...x.up.map((r) => r.bulan)] } } });
  await db.$transaction([
    db.transaksi.deleteMany(ids(p.tx)),
    db.transaksi.createMany({ data: p.tx.up }),
    db.kategori.deleteMany(ids(p.kat)),
    db.kategori.createMany({ data: p.kat.up }),
    db.tujuan.deleteMany(ids(p.pos)),
    db.tujuan.createMany({ data: p.pos.up }),
    db.anggaran.deleteMany(bulan(p.anggaran)),
    db.anggaran.createMany({ data: p.anggaran.up }),
    db.target.deleteMany(bulan(p.target)),
    db.target.createMany({ data: p.target.up }),
    ...(p.setelan ? [db.pengaturan.upsert({ where: { id: 1 }, create: { id: 1, ...p.setelan }, update: p.setelan })] : []),
  ]);
}
