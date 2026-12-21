"use client";

import { useEffect, useRef, useState } from "react";
import { keluar } from "@/app/actions";
import type { Dialog } from "./pages";
import {
  JENIS, angka, contoh, kosong, namaRef, nmBln, num, rapikan, rp, saldoPos, setBulan, targetB, today, uid, urut, warisan,
  type Data, type Jenis,
} from "@/lib/model";

export type Ubah = (pesan: string, fn: (d: Data) => Data | void) => string;
type P = { d: Data; bln: string; dlg: Dialog; ubah: Ubah; tutup: () => void; setBln: (m: string) => void; kabar: (p: string) => void };

function Uang({ label, v, set, besar, fokus }: { label: string; v: number; set: (n: number) => void; besar?: boolean; fokus?: boolean }) {
  return (
    <label>
      {label}
      <input className={besar ? "amt" : ""} inputMode="numeric" autoComplete="off" placeholder="0" autoFocus={fokus} value={v ? angka.format(v) : ""} onChange={(e) => set(num(e.target.value))} />
    </label>
  );
}

function Kaki({ galat, hapus, tutup, label = "Simpan" }: { galat: string; hapus?: () => void; tutup: () => void; label?: string }) {
  return (
    <>
      <p className="err" role="alert">{galat}</p>
      <div className="end">
        {hapus && <button type="button" className="del" onClick={hapus}>Hapus</button>}
        <button type="button" className="o" onClick={tutup}>Batal</button>
        <button className="b">{label}</button>
      </div>
    </>
  );
}

/** Jalankan perubahan; tutup dialog kalau berhasil, tampilkan alasannya kalau ditolak. */
function useKirim({ ubah, tutup }: P) {
  const [galat, setGalat] = useState("");
  const kirim = (pesan: string, fn: Parameters<Ubah>[1]) => {
    const e = ubah(pesan, fn);
    if (e) setGalat(e);
    else tutup();
    return !e;
  };
  return { galat, setGalat, kirim };
}

const kirimForm = (fn: () => void) => (e: React.FormEvent) => {
  e.preventDefault();
  fn();
};

function FormTx(p: P & { dlg: Extract<Dialog, { k: "tx" }> }) {
  const { d, dlg } = p;
  const lama = d.tx.find((t) => t.id === dlg.id);
  const [jenis, setJenis] = useState<Jenis>(lama?.jenis ?? dlg.jenis ?? "keluar");
  const [nominal, setNominal] = useState(lama?.nominal ?? 0);
  const [ref, setRef] = useState(lama?.ref ?? dlg.ref ?? "");
  const [tgl, setTgl] = useState(lama?.tgl ?? today());
  const [ket, setKet] = useState(lama?.ket ?? "");
  const { galat, setGalat, kirim } = useKirim(p);

  const nabung = jenis === "tabung" || jenis === "tarik";
  const opsi: { id: string; nama: string }[] = nabung ? [...d.pos] : d.kat.filter((k) => k.jenis === jenis);
  // Transaksi lama yang tujuannya sudah dihapus tetap menunjuk ke sana, tidak pindah diam-diam.
  if (lama && ref === lama.ref && ref && jenis === lama.jenis && !opsi.some((o) => o.id === ref)) opsi.unshift({ id: ref, nama: namaRef(d, lama) });
  const pilih = opsi.some((o) => o.id === ref) ? ref : (opsi[0]?.id ?? "");

  const simpan = () => {
    if (!nominal) return setGalat("Isi nominalnya dulu.");
    if (!pilih) return setGalat("Buat tujuan menabung dulu di halaman Tabungan.");
    if (!tgl) return setGalat("Pilih tanggalnya dulu.");
    if (kirim(lama ? "Transaksi diperbarui." : `${JENIS[jenis]} ${rp(nominal)} dicatat.`, (x) => {
      const t = { id: lama?.id ?? uid(), tgl, jenis, ref: pilih, nominal, ket: ket.trim(), dibuat: lama?.dibuat ?? Date.now() };
      const i = x.tx.findIndex((a) => a.id === t.id);
      if (i < 0) x.tx.push(t);
      else x.tx[i] = t;
    })) p.setBln(tgl.slice(0, 7));
  };

  return (
    <form onSubmit={kirimForm(simpan)} noValidate>
      <fieldset className="seg" aria-label="Jenis transaksi">
        {(Object.keys(JENIS) as Jenis[]).map((k) => (
          <label key={k}><input type="radio" name="jenis" checked={jenis === k} onChange={() => { setJenis(k); setRef(""); }} />{JENIS[k]}</label>
        ))}
      </fieldset>
      <Uang label="Nominal (Rp)" v={nominal} set={setNominal} besar fokus={!lama} />
      <div className="q">{[10, 50, 100, 500].map((n) => <button key={n} type="button" className="o" onClick={() => setNominal((v) => v + n * 1000)}>+{n} rb</button>)}</div>
      <label>
        {nabung ? "Tujuan tabungan" : "Kategori"}
        <select value={pilih} onChange={(e) => setRef(e.target.value)}>
          {opsi.map((o) => <option key={o.id} value={o.id}>{o.nama}</option>)}
          {nabung && !opsi.length && <option value="">Belum ada tujuan</option>}
        </select>
      </label>
      {jenis === "tarik" && pilih && <p className="m s">Saldo tujuan ini {rp(saldoPos(d, pilih))}.</p>}
      <label>Tanggal<input type="date" value={tgl} onChange={(e) => setTgl(e.target.value)} /></label>
      <label>Catatan (opsional)<input maxLength={120} autoComplete="off" placeholder="Misalnya makan siang" value={ket} onChange={(e) => setKet(e.target.value)} /></label>
      <Kaki galat={galat} tutup={p.tutup} hapus={lama ? () => kirim("Transaksi dihapus.", (x) => { x.tx = x.tx.filter((t) => t.id !== lama.id); }) : undefined} />
    </form>
  );
}

function FormKat(p: P & { dlg: Extract<Dialog, { k: "kat" }> }) {
  const { d, bln, dlg } = p;
  const k = d.kat.find((x) => x.id === dlg.id);
  const [nama, setNama] = useState(k?.nama ?? "");
  const [batas, setBatas] = useState(k ? (warisan(d.anggaran, bln)[k.id] ?? 0) : 0);
  const { galat, setGalat, kirim } = useKirim(p);
  const simpan = () => {
    const n = nama.trim();
    if (!n) return setGalat("Isi nama kategorinya dulu.");
    if (d.kat.some((a) => a.jenis === "keluar" && a.id !== k?.id && a.nama.toLowerCase() === n.toLowerCase())) return setGalat("Kategori ini sudah ada.");
    kirim("Kategori disimpan.", (x) => {
      const id = k?.id ?? uid();
      const ada = x.kat.find((a) => a.id === id);
      if (ada) ada.nama = n;
      else x.kat.push({ id, jenis: "keluar", nama: n, urutan: Date.now() });
      if (batas !== (warisan(x.anggaran, bln)[id] ?? 0)) setBulan(x.anggaran, bln, { [id]: batas });
    });
  };
  const hapus = k && k.id !== "lain" ? () => kirim("Kategori dihapus.", (x) => {
    x.kat = x.kat.filter((a) => a.id !== k.id);
    x.tx.forEach((t) => { if (t.jenis === "keluar" && t.ref === k.id) t.ref = "lain"; });
    for (const m in x.anggaran) delete x.anggaran[m][k.id];
  }) : undefined;
  return (
    <form onSubmit={kirimForm(simpan)} noValidate>
      <label>Nama kategori<input maxLength={40} autoComplete="off" autoFocus={!k} value={nama} onChange={(e) => setNama(e.target.value)} /></label>
      <Uang label="Batas per bulan (Rp)" v={batas} set={setBatas} />
      <p className="m s">Kosongkan batas kalau kategori ini tidak perlu dibatasi.{hapus ? " Jika dihapus, transaksinya pindah ke Lainnya." : ""}</p>
      <Kaki galat={galat} tutup={p.tutup} hapus={hapus} />
    </form>
  );
}

function FormPos(p: P & { dlg: Extract<Dialog, { k: "pos" }> }) {
  const pos = p.d.pos.find((x) => x.id === p.dlg.id);
  const [nama, setNama] = useState(pos?.nama ?? "");
  const [target, setTarget] = useState(pos?.target ?? 0);
  const [tenggat, setTenggat] = useState(pos?.tenggat ?? "");
  const [awal, setAwal] = useState(pos?.awal ?? 0);
  const { galat, setGalat, kirim } = useKirim(p);
  const simpan = () => {
    if (!nama.trim()) return setGalat("Isi nama tujuannya dulu.");
    if (tenggat && !/^\d{4}-(0[1-9]|1[0-2])$/.test(tenggat)) return setGalat("Tulis tenggat seperti 2027-06.");
    kirim("Tujuan disimpan.", (x) => {
      const v = { id: pos?.id ?? uid(), nama: nama.trim(), target, tenggat, awal, urutan: pos?.urutan ?? Date.now() };
      const i = x.pos.findIndex((a) => a.id === v.id);
      if (i < 0) x.pos.push(v);
      else x.pos[i] = v;
    });
  };
  return (
    <form onSubmit={kirimForm(simpan)} noValidate>
      <label>Nama tujuan<input maxLength={60} autoComplete="off" autoFocus={!pos} placeholder="Misalnya dana darurat" value={nama} onChange={(e) => setNama(e.target.value)} /></label>
      <Uang label="Target (Rp)" v={target} set={setTarget} />
      <label>Tenggat (opsional)<input type="month" placeholder="2027-06" value={tenggat} onChange={(e) => setTenggat(e.target.value)} /></label>
      <Uang label="Sudah terkumpul sebelumnya (Rp)" v={awal} set={setAwal} />
      {pos && <p className="m s">Kalau dihapus, saldonya tidak lagi dihitung di total tabungan. Pakai Ambil dulu jika uangnya kembali ke kas.</p>}
      <Kaki galat={galat} tutup={p.tutup} hapus={pos ? () => kirim("Tujuan dihapus.", (x) => { x.pos = x.pos.filter((a) => a.id !== pos.id); }) : undefined} />
    </form>
  );
}

function FormTarget(p: P) {
  const t = targetB(p.d, p.bln);
  const [masuk, setMasuk] = useState(t.masuk);
  const [kel, setKel] = useState(t.keluar);
  const [tabung, setTabung] = useState(t.tabung);
  const { galat, kirim } = useKirim(p);
  return (
    <form onSubmit={kirimForm(() => kirim("Target disimpan.", (x) => {
      // Hanya isian yang diganti yang menimpa bulan-bulan sesudahnya.
      const ganti = Object.fromEntries(Object.entries({ masuk, keluar: kel, tabung }).filter(([k, v]) => v !== t[k as keyof typeof t]));
      if (Object.keys(ganti).length) setBulan(x.target, p.bln, ganti);
    }))} noValidate>
      <Uang label="Target pemasukan (Rp)" v={masuk} set={setMasuk} fokus />
      <Uang label="Batas pengeluaran (Rp)" v={kel} set={setKel} />
      <Uang label="Target tabungan (Rp)" v={tabung} set={setTabung} />
      <Kaki galat={galat} tutup={p.tutup} />
    </form>
  );
}

function unduh(nama: string, isi: string, tipe: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([isi], { type: tipe }));
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const sel = (v: string) => `"${(/^[=+\-@\t]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;

function FormData_(p: P) {
  const { d } = p;
  const [awal, setAwal] = useState(Math.max(0, d.awal));
  const { galat, kirim } = useKirim(p);
  const berkas = useRef<HTMLInputElement>(null);
  const yakin = (tanya: string) => !d.tx.length || d.contoh || confirm(tanya);
  const csv = () => unduh("transaksi.csv", "\ufeff" + [["Tanggal", "Jenis", "Kategori", "Catatan", "Nominal"].join(";"), ...[...d.tx].sort(urut).map((t) => [t.tgl, sel(JENIS[t.jenis]), sel(namaRef(d, t)), sel(t.ket), t.nominal].join(";"))].join("\r\n"), "text/csv");
  const pulih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    let x: Data;
    try {
      x = rapikan(JSON.parse(await f.text()));
    } catch {
      p.tutup();
      return p.kabar("Berkas ini bukan cadangan dari aplikasi ini.");
    }
    if (yakin("Pulihkan cadangan? Semua data sekarang akan diganti.")) kirim(`Cadangan dipulihkan, ${x.tx.length} transaksi.`, () => x);
  };
  return (
    <form onSubmit={kirimForm(() => kirim("Saldo awal disimpan.", (x) => { x.awal = awal; }))} noValidate>
      <p className="m s">Catatan tersimpan di database dan bisa dibuka dari perangkat lain setelah kamu masuk.</p>
      <Uang label="Saldo kas sebelum mulai mencatat (Rp)" v={awal} set={setAwal} />
      <div className="menu">
        <button type="button" className="o" onClick={csv}>Unduh transaksi untuk Excel (CSV)</button>
        <button type="button" className="o" onClick={() => unduh("cadangan-keuangan.json", JSON.stringify(d, null, 1), "application/json")}>Unduh cadangan</button>
        <button type="button" className="o" onClick={() => berkas.current?.click()}>Pulihkan dari cadangan</button>
        <button type="button" className="o" onClick={() => yakin("Hapus semua data?") && kirim("Data dikosongkan.", () => kosong())}>Kosongkan dan mulai dari nol</button>
        <button type="button" className="o" onClick={() => yakin("Ganti semua data dengan data contoh?") && kirim("Data contoh dimuat.", () => contoh())}>Muat data contoh</button>
        <button type="button" className="o" onClick={() => keluar()}>Keluar dari akun</button>
      </div>
      <input ref={berkas} type="file" accept=".json,application/json" hidden aria-label="Berkas cadangan" onChange={pulih} />
      <Kaki galat={galat} tutup={p.tutup} label="Simpan saldo" />
    </form>
  );
}

export default function Forms(p: P) {
  const ref = useRef<HTMLDialogElement>(null);
  const { dlg, d, bln } = p;
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
  }, []);
  const judul =
    dlg.k === "tx" ? (dlg.id ? "Ubah transaksi" : "Catat transaksi")
    : dlg.k === "kat" ? (d.kat.some((k) => k.id === dlg.id) ? "Ubah kategori" : "Tambah kategori")
    : dlg.k === "pos" ? (d.pos.some((x) => x.id === dlg.id) ? "Ubah tujuan" : "Tambah tujuan")
    : dlg.k === "target" ? "Target " + nmBln(bln)
    : "Data";
  return (
    <dialog
      ref={ref}
      aria-labelledby="dt"
      onClose={p.tutup}
      onPointerDown={(e) => {
        if (e.target !== e.currentTarget) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) p.tutup();
      }}
    >
      <h2 id="dt">{judul}</h2>
      {dlg.k === "tx" ? <FormTx {...p} dlg={dlg} /> : dlg.k === "kat" ? <FormKat {...p} dlg={dlg} /> : dlg.k === "pos" ? <FormPos {...p} dlg={dlg} /> : dlg.k === "target" ? <FormTarget {...p} /> : <FormData_ {...p} />}
    </dialog>
  );
}
