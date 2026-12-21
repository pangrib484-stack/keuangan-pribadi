"use client";

import { ArrowDownLeft, ArrowUpRight, PiggyBank, Target as IkonTarget, Wallet } from "lucide-react";
import { useState } from "react";
import { Chip, ChipTx, rona, rupa } from "./ikon";
import { GrafikEnamBulan, GrafikKumulatif } from "./Charts";
import {
  JENIS, blnSaja, capai, fm, geser, hariBln, hitung, jml, namaRef, nmBln, nowYm, perKat, persen, rk, rp, saldoKas, saldoPos, targetB, tglD, urut,
  type Data, type Tx,
} from "@/lib/model";

export type Dialog =
  | { k: "tx"; id?: string; jenis?: Tx["jenis"]; ref?: string }
  | { k: "kat"; id?: string }
  | { k: "pos"; id?: string }
  | { k: "target" }
  | { k: "data" };
type P = { d: Data; bln: string; buka: (x: Dialog) => void };

const Bar = ({ a, b, merah, warna }: { a: number; b: number; merah?: boolean; warna?: string }) => (
  <div className="bar" style={warna ? rona(warna) : undefined}><i className={merah ? "x" : ""} style={{ width: `${persen(a, b)}%` }} /></div>
);

function BarisKat({ k }: { k: ReturnType<typeof perKat>[number] }) {
  const lewat = k.batas > 0 && k.pakai > k.batas;
  const [ikon, warna] = rupa(k.id, k.nama);
  return (
    <div className="kat">
      <Chip ikon={ikon} warna={warna} />
      <div>
        <div className="row"><b>{k.nama}</b><span className="n">{rp(k.pakai)}</span></div>
        <Bar a={k.pakai} b={k.batas || k.pakai} merah={lewat} warna={warna} />
        <div className={`s ${lewat ? "r" : "m"}`}>
          {!k.batas ? "Belum ada batas" : lewat ? `Lewat ${rp(k.pakai - k.batas)} dari batas ${rp(k.batas)}` : k.pakai === k.batas ? `Pas di batas ${rp(k.batas)}` : `Sisa ${rp(k.batas - k.pakai)} dari ${rp(k.batas)}`}
        </div>
      </div>
    </div>
  );
}

function BarisTx({ d, t, tabungan, buka }: { d: Data; t: Tx; tabungan?: boolean; buka: P["buka"] }) {
  const judul = t.ket || namaRef(d, t);
  const plus = t.jenis === "masuk" || t.jenis === (tabungan ? "tabung" : "tarik");
  return (
    <li>
      <button onClick={() => buka({ k: "tx", id: t.id })} aria-label={`Ubah ${judul}, ${rp(t.nominal)}`}>
        <ChipTx d={d} t={t} />
        <b>{judul}</b><b className={`n ${t.jenis === "masuk" ? "naik" : ""}`}>{plus ? "+" : "−"}{rp(t.nominal)}</b>
        <span className="m s">{namaRef(d, t)}</span><span className="m s n">{t.jenis === "keluar" ? "" : JENIS[t.jenis]}</span>
      </button>
    </li>
  );
}

function BarisTarget({ d, m }: { d: Data; m: string }) {
  const s = hitung(d, m), t = targetB(d, m), jalan = m >= nowYm();
  const baris = (nama: string, a: number, b: number, batas = false) => {
    const ok = batas ? a <= b : a >= b;
    const st = !b ? "Belum ada target" : batas ? (ok ? (jalan ? "Aman, sisa " : "Tercapai, sisa ") + rp(b - a) : "Lewat " + rp(a - b)) : ok ? "Tercapai" + (a > b ? ", lebih " + rp(a - b) : "") : "Kurang " + rp(b - a);
    return (
      <li key={nama}>
        <div className="row"><b>{nama}</b><span className="n">{rp(a)}</span></div>
        <Bar a={a} b={b} merah={batas && b > 0 && !ok} warna={batas ? "jingga" : nama === "Tabungan" ? "ungu" : "hijau"} />
        <div className="row s">
          <span className={b && !ok && (batas || !jalan) ? "r" : "m"}>{st}</span>
          <span className="m n">{b ? (batas ? "Batas " : "Target ") + rp(b) : ""}</span>
        </div>
      </li>
    );
  };
  return <>{baris("Pemasukan", s.masuk, t.masuk)}{baris("Batas pengeluaran", s.keluar, t.keluar, true)}{baris("Tabungan", s.tabung, t.tabung)}</>;
}

const Kosongan = ({ teks, label, aksi }: { teks: string; label: string; aksi: () => void }) => (
  <div className="em"><p className="m">{teks}</p><button className="o" onClick={aksi}>{label}</button></div>
);

export function Ringkasan({ d, bln, buka }: P) {
  const s = hitung(d, bln), kini = bln === nowYm(), lm = geser(bln, -1), hr = Math.min(new Date().getDate(), hariBln(lm));
  const l = hitung(d, lm, kini ? String(hr).padStart(2, "0") : "99");
  const dr = (kini ? (hr > 1 ? "1–" + hr : "1") + " " : "") + blnSaja(lm), t = targetB(d, bln), nb = blnSaja(bln), sisa = t.keluar - s.keluar;
  const lagi = hariBln(bln) - (kini ? new Date().getDate() : 0) + 1;
  const judul = !s.t.length ? `Belum ada catatan di ${nb}` : !t.keluar ? `Pengeluaran ${nb} ${rk(s.keluar)}` : sisa >= 0 ? `Pengeluaran ${nb} ${kini ? "masih " : ""}${rk(sisa)} di bawah batas` : `Pengeluaran ${nb} lewat ${rk(-sisa)} dari batas`;
  const kat = perKat(d, bln).filter((k) => k.pakai || k.batas).sort((a, b) => b.pakai - a.pakai).slice(0, 6);
  const akhir = [...s.t].sort(urut).slice(0, 4);
  const beda = (a: number, b: number) => (!b ? "" : a === b ? "Sama dengan " + dr : rk(Math.abs(a - b)) + (a > b ? " lebih banyak" : " lebih sedikit") + " dari " + dr);
  return (
    <>
      <h1>{judul}</h1>
      <div className="hero">
        <div className="kartu">
          <div className="leg">
            <span><i style={{ background: "var(--utama)" }} />{nb}</span>
            <span><i style={{ background: "var(--mid)" }} />{blnSaja(lm)}</span>
            <span>Total pengeluaran berjalan, per tanggal</span>
          </div>
          <GrafikKumulatif d={d} bln={bln} />
        </div>
        <aside>
          <div className="key">
            <span className="cap"><Wallet size={18} />Sisa uang bulan ini</span>
            <strong>{rp(s.sisa)}</strong><span className="s">setelah belanja dan menabung</span>
            <div className="saldo">
              <span>Saldo kas</span><b>{rp(saldoKas(d, bln))}</b>
              {kini && t.keluar > 0 && <small>{sisa > 0 ? `Aman belanja ${rk(sisa / lagi)} per hari sampai akhir bulan` : "Batas belanja bulan ini sudah habis"}</small>}
            </div>
          </div>
          <div className="fig">
            {([["Pemasukan", s.masuk, l.masuk, ArrowDownLeft, "hijau"], ["Pengeluaran", s.keluar, l.keluar, ArrowUpRight, "jingga"], ["Tabungan", s.tabung, l.tabung, PiggyBank, "ungu"]] as const).map(([nama, a, b, ikon, warna]) => (
              <div key={nama} className="kartu">
                <Chip ikon={ikon} warna={warna} />
                <span>{nama}</span><b>{rp(a)}</b><small>{beda(a, b)}</small>
              </div>
            ))}
          </div>
        </aside>
      </div>
      <div className="two">
        <section>
          <div className="hd"><h2>Pengeluaran terbesar</h2><a className="l" href="#anggaran">Atur anggaran</a></div>
          {kat.length ? <ul className="bars">{kat.map((k) => <li key={k.id}><BarisKat k={k} /></li>)}</ul>
            : <Kosongan teks="Catat pengeluaran pertama untuk melihat ke mana uangmu pergi." label="Catat transaksi" aksi={() => buka({ k: "tx" })} />}
        </section>
        <section>
          <div className="hd"><h2>Target {nb}</h2><a className="l" href="#target">Lihat target</a></div>
          <ul className="bars"><BarisTarget d={d} m={bln} /></ul>
          <div className="hd" style={{ marginTop: 40 }}><h2>Transaksi terakhir</h2><a className="l" href="#transaksi">Lihat semua</a></div>
          {akhir.length ? <ul className="tx">{akhir.map((t) => <BarisTx key={t.id} d={d} t={t} buka={buka} />)}</ul> : <p className="m">Belum ada transaksi bulan ini.</p>}
        </section>
      </div>
      <section>
        <div className="hd"><h2>Pemasukan dan pengeluaran enam bulan</h2></div>
        <div className="leg"><span><i style={{ background: "var(--hijau)" }} />Pemasukan</span><span><i style={{ background: "var(--jingga)" }} />Pengeluaran</span></div>
        <GrafikEnamBulan d={d} bln={bln} />
      </section>
    </>
  );
}

const SARINGAN = { q: "", j: "", k: "", semua: false, max: 150 };

export function Transaksi({ d, bln, buka }: P) {
  const [F, setF] = useState(SARINGAN);
  const q = F.q.trim().toLowerCase();
  const a = d.tx
    .filter((t) => (F.semua || t.tgl.startsWith(bln)) && (!F.j || t.jenis === F.j) && (!F.k || t.ref === F.k) && (!q || `${t.ket} ${namaRef(d, t)} ${t.nominal}`.toLowerCase().includes(q)))
    .sort(urut);
  const j = (k: Tx["jenis"]) => jml(a.filter((x) => x.jenis === k), (x) => x.nominal);
  const tampil = a.slice(0, F.max);
  return (
    <>
      <h1>Transaksi</h1>
      <div className="f">
        <input type="search" placeholder="Cari catatan atau kategori" aria-label="Cari transaksi" value={F.q} onChange={(e) => setF({ ...F, q: e.target.value })} />
        <select aria-label="Jenis" value={F.j} onChange={(e) => setF({ ...F, j: e.target.value })}>
          <option value="">Semua jenis</option>
          {Object.entries(JENIS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Kategori" value={F.k} onChange={(e) => setF({ ...F, k: e.target.value })}>
          <option value="">Semua kategori</option>
          {[...d.kat, ...d.pos].map((k) => <option key={k.id} value={k.id}>{k.nama}{k.id === "lainm" ? " (pemasukan)" : ""}</option>)}
        </select>
        <label className="ck"><input type="checkbox" checked={F.semua} onChange={(e) => setF({ ...F, semua: e.target.checked })} />Semua bulan</label>
      </div>
      {!a.length ? (
        d.tx.some((t) => F.semua || t.tgl.startsWith(bln))
          ? <Kosongan teks="Tidak ada transaksi yang cocok dengan pencarian ini." label="Hapus saringan" aksi={() => setF(SARINGAN)} />
          : <Kosongan teks={`Belum ada transaksi di ${nmBln(bln)}.`} label="Catat transaksi" aksi={() => buka({ k: "tx" })} />
      ) : (
        <>
          <p className="m" style={{ marginTop: 14 }}>{a.length} transaksi. Masuk {rp(j("masuk"))}, keluar {rp(j("keluar"))}, ditabung {rp(j("tabung") - j("tarik"))}.</p>
          <ul className="tx">
            {tampil.flatMap((t, i) => {
              const baris = <BarisTx key={t.id} d={d} t={t} buka={buka} />;
              if (t.tgl === tampil[i - 1]?.tgl) return [baris];
              const kel = jml(a.filter((x) => x.tgl === t.tgl && x.jenis === "keluar"), (x) => x.nominal);
              return [
                <li className="d" key={t.tgl}>
                  <div className="row">{fm(t.tgl, { weekday: "long", day: "numeric", month: "long", ...(F.semua ? { year: "numeric" } : {}) })}<span>{kel ? "Keluar " + rp(kel) : ""}</span></div>
                </li>,
                baris,
              ];
            })}
          </ul>
          {a.length > F.max && <button className="o" onClick={() => setF({ ...F, max: F.max + 150 })}>Tampilkan {Math.min(150, a.length - F.max)} lagi</button>}
        </>
      )}
    </>
  );
}

export function Anggaran({ d, bln, buka }: P) {
  const k = perKat(d, bln), tot = jml(k, (x) => x.batas), t = targetB(d, bln).keluar, pakai = jml(k, (x) => x.pakai), lewat = k.filter((x) => x.batas && x.pakai > x.batas);
  k.sort((a, b) => (b.batas ? b.pakai / b.batas : 0) - (a.batas ? a.pakai / a.batas : 0) || b.batas - a.batas);
  return (
    <>
      <h1>{!tot ? "Tentukan batas belanja per kategori" : lewat.length ? `${lewat.length} kategori lewat anggaran` : "Semua kategori masih dalam anggaran"}</h1>
      <div className="two" style={{ marginTop: 24, alignItems: "center" }}>
        <div className="key">Sisa anggaran {blnSaja(bln)}<strong>{rp(tot - pakai)}</strong><span className="s">dari {rp(tot)} yang dibagi ke {k.filter((x) => x.batas).length} kategori</span></div>
        <p className="m" style={{ paddingTop: 14 }}>
          {!t ? "Belum ada batas pengeluaran bulanan. Isi di halaman Target supaya anggaran punya patokan." : tot > t ? `Total anggaran ${rp(tot - t)} lebih besar dari batas pengeluaran bulanan ${rp(t)}.` : tot < t ? `Masih ada ${rp(t - tot)} dari batas pengeluaran bulanan ${rp(t)} yang belum dibagi.` : "Total anggaran pas dengan batas pengeluaran bulanan."}
          {" "}Batas yang kamu ubah berlaku mulai {nmBln(bln)}.
        </p>
      </div>
      <section>
        <div className="hd"><h2>Batas per kategori</h2><button className="o" onClick={() => buka({ k: "kat" })}>Tambah kategori</button></div>
        <ul className="big">
          {k.map((x) => (
            <li key={x.id}>
              <div className="edit">
                <div><BarisKat k={x} /></div>
                <button className="o" onClick={() => buka({ k: "kat", id: x.id })} aria-label={`Ubah ${x.nama}`}>Ubah</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

export function Tabungan({ d, bln, buka }: P) {
  const tot = jml(d.pos, (p) => saldoPos(d, p.id, bln)), s = hitung(d, bln), m3 = [1, 2, 3].map((i) => geser(bln, -i));
  const riw = s.t.filter((x) => x.jenis === "tabung" || x.jenis === "tarik").sort(urut);
  return (
    <>
      <h1>{d.pos.length ? "Tabungan" : "Mau menabung untuk apa?"}</h1>
      <div className="two" style={{ marginTop: 24, alignItems: "center" }}>
        <div className="key">Total tabungan<strong>{rp(tot)}</strong><span className="s">{s.tabung >= 0 ? "bertambah " + rp(s.tabung) : "berkurang " + rp(-s.tabung)} di {blnSaja(bln)}</span></div>
        <p className="m" style={{ paddingTop: 14 }}>Pisahkan uang per tujuan, beri target dan tenggat, lalu lihat setoran yang dibutuhkan tiap bulan.</p>
      </div>
      <section>
        <div className="hd"><h2>Tujuan menabung</h2><button className="o" onClick={() => buka({ k: "pos" })}>Tambah tujuan</button></div>
        {d.pos.length ? (
          <ul className="big">
            {d.pos.map((p) => {
              const sd = saldoPos(d, p.id, bln), kur = p.target - sd;
              const sisaB = p.tenggat ? (tglD(p.tenggat).getFullYear() - tglD(bln).getFullYear()) * 12 + tglD(p.tenggat).getMonth() - tglD(bln).getMonth() : 0;
              const rata = 1e3 * Math.round(jml(d.tx.filter((x) => x.ref === p.id && m3.includes(x.tgl.slice(0, 7))), (x) => (x.jenis === "tabung" ? x.nominal : -x.nominal)) / 3e3);
              const butuh = sisaB > 0 ? Math.ceil(kur / sisaB / 1000) * 1000 : 0;
              const st = !p.target ? "Tanpa target nominal" : kur <= 0 ? "Target tercapai" : !p.tenggat ? `Kurang ${rp(kur)}` : sisaB <= 0 ? `Kurang ${rp(kur)}, tenggat ${nmBln(p.tenggat)} sudah tiba` : `Butuh ${rp(butuh)} per bulan sampai ${nmBln(p.tenggat)}`;
              const lj = kur > 0 && butuh ? (rata >= butuh ? `. Rata-rata setoranmu ${rp(rata)}, sudah cukup` : `. Rata-rata setoranmu ${rp(rata)}, tambah ${rp(butuh - rata)}`) : "";
              return (
                <li key={p.id}>
                  <div className="tuju">
                    <Chip ikon={rupa(p.id, p.nama, IkonTarget)[0]} warna={rupa(p.id, p.nama)[1]} />
                    <b>{p.nama}</b><b className="n">{p.target ? Math.floor((sd / p.target) * 100) + "%" : rp(sd)}</b>
                  </div>
                  {p.target > 0 && (<><Bar a={sd} b={p.target} warna={rupa(p.id, p.nama)[1]} /><div className="row"><span>{rp(sd)}</span><span className="m">dari {rp(p.target)}</span></div></>)}
                  <p className="s m" style={{ marginTop: 6 }}>{st}{lj}.</p>
                  <div className="act">
                    <button className="b" onClick={() => buka({ k: "tx", jenis: "tabung", ref: p.id })}>Setor</button>
                    <button className="o" onClick={() => buka({ k: "tx", jenis: "tarik", ref: p.id })}>Ambil</button>
                    <button className="o" onClick={() => buka({ k: "pos", id: p.id })}>Ubah</button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <Kosongan teks="Contohnya dana darurat tiga sampai enam kali pengeluaran bulanan." label="Tambah tujuan" aksi={() => buka({ k: "pos" })} />}
      </section>
      <section>
        <div className="hd"><h2>Riwayat {nmBln(bln)}</h2></div>
        {riw.length ? <ul className="tx">{riw.map((t) => <BarisTx key={t.id} d={d} t={t} tabungan buka={buka} />)}</ul> : <p className="m">Belum ada setoran bulan ini.</p>}
      </section>
    </>
  );
}

export function Target({ d, bln, buka }: P) {
  const c = capai(d, bln), jalan = bln === nowYm();
  const rows = [0, 1, 2, 3, 4, 5].map((i) => geser(bln, -i));
  return (
    <>
      <h1>{c.dari ? `${c.ok} dari ${c.dari} target ${blnSaja(bln)} ${jalan ? "sudah aman" : "tercapai"}` : `Tentukan target ${blnSaja(bln)}`}</h1>
      <section style={{ marginTop: 24 }}>
        <ul className="big"><BarisTarget d={d} m={bln} /></ul>
        <div className="act"><button className="b" onClick={() => buka({ k: "target" })}>Ubah target</button></div>
        <p className="m s" style={{ marginTop: 12 }}>Target berlaku mulai {nmBln(bln)} dan terbawa ke bulan berikutnya sampai kamu mengubahnya.</p>
      </section>
      <section>
        <div className="hd"><h2>Riwayat enam bulan</h2></div>
        <table className="stack">
          <thead><tr><th>Bulan</th><th>Pemasukan</th><th>Pengeluaran</th><th>Tabungan</th><th>Sisa</th><th>Target tercapai</th></tr></thead>
          <tbody>
            {rows.map((m) => {
              const s = hitung(d, m), k = capai(d, m);
              return (
                <tr key={m}>
                  <td>{nmBln(m)}</td>
                  {[["Pemasukan", rp(s.masuk)], ["Pengeluaran", rp(s.keluar)], ["Tabungan", rp(s.tabung)], ["Sisa", rp(s.sisa)], ["Target tercapai", m === nowYm() ? "Masih berjalan" : s.t.length && k.dari ? `${k.ok} dari ${k.dari}` : "Tidak ada"]].map(([l, v]) => <td key={l} data-l={l}>{v}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </>
  );
}
