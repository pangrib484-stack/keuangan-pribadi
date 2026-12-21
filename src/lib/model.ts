export type Jenis = "keluar" | "masuk" | "tabung" | "tarik";
export type Tx = { id: string; tgl: string; jenis: Jenis; ref: string; nominal: number; ket: string; dibuat: number };
export type Kat = { id: string; jenis: "keluar" | "masuk"; nama: string; urutan: number };
export type Pos = { id: string; nama: string; target: number; tenggat: string; awal: number; urutan: number };
export type PerBulan = Record<string, Record<string, number>>;
export type Data = { contoh: boolean; awal: number; kat: Kat[]; tx: Tx[]; pos: Pos[]; anggaran: PerBulan; target: PerBulan };

export const JENIS: Record<Jenis, string> = { keluar: "Pengeluaran", masuk: "Pemasukan", tabung: "Menabung", tarik: "Ambil tabungan" };
const AWALAN_CONTOH = "contoh-";

/* ---------- tanggal & angka ---------- */
const p2 = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const today = () => iso(new Date());
export const nowYm = () => today().slice(0, 7);
export const geser = (ym: string, n: number) => {
  const [y, m] = ym.split("-").map(Number);
  return iso(new Date(y, m - 1 + n, 1)).slice(0, 7);
};
export const tglD = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d || 1);
};
export const hariBln = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m, 0).getDate();
};
export const fm = (s: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", o).format(tglD(s));
export const nmBln = (ym: string) => fm(ym, { month: "long", year: "numeric" });
export const blnSaja = (ym: string) => fm(ym, { month: "long" });
export const angka = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
export const satu = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
export const rp = (n: number) => (n < 0 ? "−" : "") + "Rp\u00a0" + angka.format(Math.abs(Math.round(n)));
export const rk = (n: number) => {
  const a = Math.abs(n);
  return (n < 0 ? "−" : "") + "Rp\u00a0" + (a >= 999500 ? satu.format(a / 1e6) + "\u00a0jt" : a >= 1000 ? angka.format(a / 1e3) + "\u00a0rb" : angka.format(a));
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
export const num = (s: string) => Number(s.replace(/\D/g, "").slice(0, 13)) || 0;
export const jml = <T,>(a: T[], f: (x: T) => number) => a.reduce((t, x) => t + f(x), 0);
export const persen = (a: number, b: number) => (b > 0 ? Math.max(0, Math.min(100, (a / b) * 100)) : 0);

/* ---------- hitungan ---------- */
export function warisan(o: PerBulan, m: string): Record<string, number> {
  const k = Object.keys(o).filter((x) => x <= m).sort().pop();
  return k ? o[k] : {};
}
/** Berlaku mulai bulan m; bulan sesudahnya yang punya pengaturan sendiri ikut diubah pada isian yang sama. */
export function setBulan(o: PerBulan, m: string, x: Record<string, number>) {
  o[m] = { ...warisan(o, m), ...x };
  for (const k in o) if (k > m) o[k] = { ...o[k], ...x };
}
export const targetB = (d: Data, m: string) => ({ masuk: 0, keluar: 0, tabung: 0, ...warisan(d.target, m) });
export const urut = (a: Tx, b: Tx) => b.tgl.localeCompare(a.tgl) || b.dibuat - a.dibuat;
export function hitung(d: Data, m: string, sd = "99") {
  const t = d.tx.filter((x) => x.tgl.startsWith(m) && x.tgl.slice(8) <= sd);
  const j = (k: Jenis) => jml(t.filter((x) => x.jenis === k), (x) => x.nominal);
  const masuk = j("masuk"), keluar = j("keluar"), tabung = j("tabung") - j("tarik");
  return { t, masuk, keluar, tabung, sisa: masuk - keluar - tabung };
}
export const saldoKas = (d: Data, m: string) =>
  d.awal + jml(d.tx.filter((x) => x.tgl.slice(0, 7) <= m), (x) => (x.jenis === "masuk" || x.jenis === "tarik" ? x.nominal : -x.nominal));
const arah = (t: Tx) => (t.jenis === "tabung" ? t.nominal : t.jenis === "tarik" ? -t.nominal : 0);
export const saldoPos = (d: Data, id: string, m = "9999-99") =>
  (d.pos.find((p) => p.id === id)?.awal ?? 0) + jml(d.tx.filter((x) => x.ref === id && x.tgl.slice(0, 7) <= m), arah);
/** Tujuan yang saldonya jadi (atau makin) minus karena suatu perubahan. */
export const posMinus = (lama: Data, baru: Data) =>
  baru.pos.find((p) => {
    const s = saldoPos(baru, p.id);
    return s < 0 && s < saldoPos(lama, p.id);
  });
export const namaRef = (d: Data, t: Tx) =>
  t.jenis === "tabung" || t.jenis === "tarik"
    ? d.pos.find((p) => p.id === t.ref)?.nama ?? "Tujuan dihapus"
    : d.kat.find((k) => k.id === t.ref)?.nama ?? "Lainnya";
export function perKat(d: Data, m: string) {
  const a = warisan(d.anggaran, m), t = hitung(d, m).t.filter((x) => x.jenis === "keluar");
  return d.kat.filter((k) => k.jenis === "keluar").map((k) => ({ ...k, pakai: jml(t.filter((x) => x.ref === k.id), (x) => x.nominal), batas: a[k.id] ?? 0 }));
}
export function capai(d: Data, m: string) {
  const s = hitung(d, m), t = targetB(d, m);
  const c = ([[t.masuk, s.masuk >= t.masuk], [t.keluar, s.keluar <= t.keluar], [t.tabung, s.tabung >= t.tabung]] as const).filter((x) => x[0] > 0);
  return { ok: c.filter((x) => x[1]).length, dari: c.length };
}

/* ---------- data awal & contoh ---------- */
const KAT: [Kat["jenis"], string, string][] = [
  ["keluar", "tinggal", "Tempat tinggal"], ["keluar", "makan", "Makan & minum"], ["keluar", "transport", "Transportasi"],
  ["keluar", "tagihan", "Tagihan"], ["keluar", "belanja", "Belanja harian"], ["keluar", "hiburan", "Hiburan"],
  ["keluar", "sehat", "Kesehatan"], ["keluar", "keluarga", "Keluarga"], ["keluar", "lain", "Lainnya"],
  ["masuk", "gaji", "Gaji"], ["masuk", "sampingan", "Kerja sampingan"], ["masuk", "bonus", "Bonus & hadiah"], ["masuk", "lainm", "Lainnya"],
];
export const katBawaan = (): Kat[] => KAT.map(([jenis, id, nama], urutan) => ({ id, jenis, nama, urutan }));
export const kosong = (): Data => ({ contoh: false, awal: 0, kat: katBawaan(), tx: [], pos: [], anggaran: {}, target: {} });

export function contoh(): Data {
  const s = kosong(), kini = nowYm(), hr = today();
  s.contoh = true;
  s.awal = 2350000;
  let sd = 7;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const ac = (a: number, b: number) => Math.round((a + rnd() * (b - a)) / 500) * 500;
  const pos = (id: string, nama: string, target: number, bulan: number, awal: number, urutan: number) =>
    s.pos.push({ id: AWALAN_CONTOH + id, nama, target, tenggat: geser(kini, bulan), awal, urutan });
  pos("darurat", "Dana darurat", 30000000, 14, 9500000, 0);
  pos("liburan", "Liburan ke Labuan Bajo", 7500000, 7, 1200000, 1);
  pos("laptop", "Ganti laptop", 12000000, 9, 2000000, 2);
  const mkn = ["Sarapan bubur ayam", "Makan siang kantor", "Warteg dekat kantor", "Kopi susu", "Nasi goreng malam", "Soto dan es teh", "Makan bareng teman", "Pesan antar makan malam"];
  const trn = ["Ojek online", "Isi bensin", "KRL dan TransJakarta", "Parkir"];
  for (let i = 5; i >= 0; i--) {
    const ym = geser(kini, -i), n = hariBln(ym);
    const t = (d: number, jenis: Jenis, ref: string, nominal: number, ket: string) => {
      const tgl = ym + "-" + p2(Math.min(d, n));
      const r = jenis === "tabung" ? AWALAN_CONTOH + ref : ref;
      if (tgl <= hr) s.tx.push({ id: AWALAN_CONTOH + s.tx.length, tgl, jenis, ref: r, nominal, ket, dibuat: s.tx.length });
    };
    t(1, "masuk", "gaji", 8500000, "Gaji bulanan");
    t(12, "masuk", "sampingan", ac(700, 1500) * 1000, "Proyek desain lepas");
    t(2, "keluar", "tinggal", 1800000, "Sewa kos");
    t(5, "keluar", "tagihan", 315000, "Internet rumah");
    t(6, "keluar", "tagihan", ac(140, 205) * 1000, "Token listrik");
    t(7, "keluar", "keluarga", 300000, "Kirim ke orang tua");
    t(3, "tabung", "darurat", 1000000, "Setoran rutin");
    t(3, "tabung", "liburan", 500000, "Setoran rutin");
    t(4, "tabung", "laptop", i % 3 === 1 ? 700000 : 500000, "Setoran rutin");
    for (let d = 1; d <= n; d++) {
      if (rnd() < 0.86) t(d, "keluar", "makan", ac(18000, 64000), mkn[(rnd() * 8) | 0]);
      if (d % 3 === 2) t(d, "keluar", "transport", ac(12000, 62000), trn[(rnd() * 4) | 0]);
    }
    t(4, "keluar", "belanja", ac(180000, 260000), "Belanja mingguan");
    t(18, "keluar", "belanja", ac(150000, 240000), "Sabun, beras, telur");
    t(9, "keluar", "hiburan", ac(45000, 60000), "Langganan streaming");
    t(14, "keluar", "hiburan", i ? ac(80000, 150000) : 215000, "Nonton bioskop");
    t(19, "keluar", "hiburan", i ? ac(60000, 130000) : 185000, i ? "Beli buku" : "Kado akhir tahun");
    if (i % 2 === 0) t(11, "keluar", "sehat", ac(70000, 160000), "Obat dan vitamin");
  }
  const m0 = geser(kini, -5);
  s.anggaran[m0] = { tinggal: 1800000, makan: 1300000, transport: 450000, tagihan: 550000, belanja: 550000, hiburan: 350000, sehat: 200000, keluarga: 300000, lain: 200000 };
  s.target[m0] = { masuk: 9500000, keluar: 5700000, tabung: 2000000 };
  return s;
}

/** Buang baris contoh, pertahankan yang dicatat sendiri beserta tujuan yang dipakainya. */
export function tanpaContoh(d: Data): Data {
  const tx = d.tx.filter((t) => !t.id.startsWith(AWALAN_CONTOH));
  const pos = d.pos.filter((p) => !p.id.startsWith(AWALAN_CONTOH) || tx.some((t) => t.ref === p.id)).map((p) => (p.id.startsWith(AWALAN_CONTOH) ? { ...p, awal: 0 } : p));
  return { contoh: false, awal: 0, kat: d.kat, tx, pos, anggaran: {}, target: {} };
}

/* ---------- cadangan ---------- */
/** Berkas cadangan (format aplikasi ini atau prototipe) dibersihkan sebelum dipakai. */
export function rapikan(input: unknown): Data {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const x = input as any;
  if (!x || typeof x !== "object" || !Array.isArray(x.tx) || !x.kat) throw new Error("format");
  const str = (v: unknown) => String(v ?? "").slice(0, 120);
  const nn = (v: unknown) => Math.min(1e13, Math.max(0, Math.round(Number(v) || 0)));
  const ym = /^\d{4}-(0[1-9]|1[0-2])$/;
  const katLama = Array.isArray(x.kat) ? x.kat : (["keluar", "masuk"] as const).flatMap((jenis) => (x.kat[jenis] ?? []).map((k: any) => ({ ...k, jenis })));
  const s = kosong();
  s.contoh = !!x.contoh;
  s.awal = Math.max(-1e13, Math.min(1e13, Math.round(Number(x.awal) || 0)));
  if (katLama.length) s.kat = katLama.map((k: any, i: number) => ({ id: str(k.id), jenis: k.jenis === "masuk" ? "masuk" : "keluar", nama: str(k.nama), urutan: i }));
  for (const k of katBawaan()) if ((k.id === "lain" || k.id === "lainm") && !s.kat.some((a) => a.id === k.id)) s.kat.push(k);
  s.pos = (Array.isArray(x.pos) ? x.pos : []).map((p: any, i: number) => ({ id: str(p.id), nama: str(p.nama), target: nn(p.target), tenggat: ym.test(p.tenggat) ? p.tenggat : "", awal: nn(p.awal), urutan: i }));
  const ada = x.tx.filter((t: any) => t && Object.hasOwn(JENIS, t.jenis) && /^\d{4}-\d\d-\d\d$/.test(t.tgl));
  s.tx = ada.map((t: any, i: number) => ({ id: str(t.id) || uid(), tgl: t.tgl, jenis: t.jenis, ref: str(t.ref), nominal: nn(t.nominal), ket: str(t.ket), dibuat: Number.isSafeInteger(t.dibuat) ? t.dibuat : i }));
  for (const k of ["anggaran", "target"] as const)
    for (const m in x[k] ?? {})
      if (ym.test(m)) {
        s[k][m] = {};
        for (const c in x[k][m]) s[k][m][str(c)] = nn(x[k][m][c]);
      }
  return s;
}

/* ---------- perubahan yang dikirim ke server ---------- */
export type Patch = {
  tx: { up: Tx[]; del: string[] };
  kat: { up: Kat[]; del: string[] };
  pos: { up: Pos[]; del: string[] };
  anggaran: { up: { bulan: string; data: Record<string, number> }[]; del: string[] };
  target: { up: { bulan: string; data: Record<string, number> }[]; del: string[] };
  setelan?: { awal: number; contoh: boolean };
};
function beda<T>(a: T[], b: T[], kunci: (x: T) => string) {
  const lama = new Map(a.map((x) => [kunci(x), JSON.stringify(x)]));
  const baru = new Set(b.map(kunci));
  return { up: b.filter((x) => lama.get(kunci(x)) !== JSON.stringify(x)), del: a.map(kunci).filter((k) => !baru.has(k)) };
}
const baris = (o: PerBulan) => Object.entries(o).map(([bulan, data]) => ({ bulan, data }));
export function selisihData(a: Data, b: Data): Patch {
  return {
    tx: beda(a.tx, b.tx, (x) => x.id),
    kat: beda(a.kat, b.kat, (x) => x.id),
    pos: beda(a.pos, b.pos, (x) => x.id),
    anggaran: beda(baris(a.anggaran), baris(b.anggaran), (x) => x.bulan),
    target: beda(baris(a.target), baris(b.target), (x) => x.bulan),
    setelan: a.awal !== b.awal || a.contoh !== b.contoh ? { awal: b.awal, contoh: b.contoh } : undefined,
  };
}
