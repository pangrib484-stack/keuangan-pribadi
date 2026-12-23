"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LogOut } from "lucide-react";
import { ambil, keluar, simpan } from "@/app/actions";
import Forms, { type Ubah } from "./Forms";
import { Anggaran, Ringkasan, Tabungan, Target, Transaksi, type Dialog } from "./pages";
import { contoh, geser, nmBln, nowYm, posMinus, selisihData, tanpaContoh, type Data } from "@/lib/model";

const HAL = {
  ringkasan: ["Ringkasan", Ringkasan, <path key="p" d="M4 19V11M10 19V5M16 19v-6M21 19H3" />],
  transaksi: ["Transaksi", Transaksi, <path key="p" d="M4 8h15l-4-4M20 16H5l4 4" />],
  anggaran: ["Anggaran", Anggaran, <path key="p" d="M12 3a9 9 0 1 0 9 9h-9zM16 3.5A9 9 0 0 1 20.5 8H16z" />],
  tabungan: ["Tabungan", Tabungan, <path key="p" d="M4 8h16v11H4zM4 8l3-4h10l3 4M12 11v5M9.5 13.5h5" />],
  target: ["Target", Target, <g key="p"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></g>],
} as const;

const dengarHash = (f: () => void) => {
  addEventListener("hashchange", f);
  return () => removeEventListener("hashchange", f);
};
const tanpaLangganan = () => () => {};

export default function App({ awal }: { awal: Data }) {
  // Tanggal dan bulan mengikuti jam perangkat, jadi tampilan baru digambar di peramban.
  const siap = useSyncExternalStore(tanpaLangganan, () => true, () => false);
  return siap ? <Isi awal={awal} /> : null;
}

function Isi({ awal }: { awal: Data }) {
  const [d, setD] = useState(awal);
  const [bln, setBln] = useState(nowYm);
  const [dlg, setDlg] = useState<Dialog | null>(null);
  const [toast, setToast] = useState<{ pesan: string; balik?: Data } | null>(null);
  const hash = useSyncExternalStore(dengarHash, () => location.hash.slice(1), () => "");
  const hal = hash in HAL ? (hash as keyof typeof HAL) : "ringkasan";
  const data = useRef(awal);
  const antre = useRef(Promise.resolve());
  const tertunda = useRef(0);

  const pasang = (x: Data) => {
    data.current = x;
    setD(x);
  };
  const muatUlang = async () => pasang(await ambil());

  /** Tampilkan dulu, lalu kirim berurutan; kalau gagal, kembali ke isi database. */
  const kirim = (baru: Data) => {
    const patch = selisihData(data.current, baru);
    pasang(baru);
    tertunda.current++;
    antre.current = antre.current.then(async () => {
      try {
        if (!(await simpan(patch))) throw new Error("ditolak");
      } catch {
        setToast({ pesan: "Perubahan gagal disimpan. Periksa koneksi lalu coba lagi." });
        await muatUlang().catch(() => {});
      } finally {
        tertunda.current--;
      }
    });
  };

  const ubah: Ubah = (pesan, fn) => {
    const lama = data.current;
    const salinan = structuredClone(lama);
    const baru = fn(salinan) ?? salinan;
    // Cadangan yang dipulihkan menggantikan semuanya, jadi tidak diperiksa.
    const minus = baru === salinan ? posMinus(lama, baru) : undefined;
    if (minus) return `Saldo ${minus.nama} akan jadi minus. Kurangi atau hapus pengambilannya dulu.`;
    kirim(baru);
    setToast({ pesan, balik: lama });
    return "";
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    scrollTo(0, 0);
  }, [hal]);
  // Ambil perubahan dari perangkat lain saat tab dibuka lagi.
  useEffect(() => {
    const segarkan = () => {
      if (document.visibilityState === "visible" && !tertunda.current) ambil().then((x) => !tertunda.current && pasang(x)).catch(() => {});
    };
    document.addEventListener("visibilitychange", segarkan);
    return () => document.removeEventListener("visibilitychange", segarkan);
  }, []);

  const Halaman = HAL[hal][1];
  return (
    <>
      <header className="wrap top">
        <b className="merek"><i aria-hidden>Rp</i>Keuangan pribadi</b>
        <nav aria-label="Halaman">
          {Object.entries(HAL).map(([k, [label, , ikon]]) => (
            <a key={k} href={`#${k}`} aria-current={k === hal ? "page" : undefined}><svg viewBox="0 0 24 24">{ikon}</svg>{label}</a>
          ))}
        </nav>
        <button className="o" onClick={() => setDlg({ k: "data" })}>Data</button>
        <button className="o" onClick={() => keluar()} aria-label="Keluar dari akun" title="Keluar dari akun"><LogOut size={18} aria-hidden style={{ display: "block" }} /></button>
        <button className="b n catat" onClick={() => setDlg({ k: "tx" })}>Catat transaksi</button>
      </header>
      {(d.contoh || (!d.tx.length && !d.pos.length)) && (
        <div className="note"><div className="wrap">
          <span>{d.contoh ? "Ini data contoh." : "Belum ada catatan."}</span>
          {d.contoh
            ? <button className="l" onClick={() => { setBln(nowYm()); ubah("Data contoh dihapus. Catatanmu sendiri tetap ada.", tanpaContoh); }}>Mulai dengan data saya</button>
            : <button className="l" onClick={() => ubah("Data contoh dimuat.", () => contoh())}>Lihat dengan data contoh</button>}
        </div></div>
      )}
      <button className="b fab" aria-label="Catat transaksi" onClick={() => setDlg({ k: "tx" })}>+</button>
      <div className="wrap mon">
        <button className="o" onClick={() => setBln(geser(bln, -1))} aria-label="Bulan sebelumnya">‹</button>
        <b aria-live="polite">{nmBln(bln)}</b>
        <button className="o" onClick={() => setBln(geser(bln, 1))} aria-label="Bulan berikutnya">›</button>
        {bln !== nowYm() && <button className="l" style={{ marginLeft: 10 }} onClick={() => setBln(nowYm())}>Bulan ini</button>}
      </div>
      <main className="wrap"><Halaman d={d} bln={bln} buka={setDlg} /></main>
      {dlg && <Forms d={d} bln={bln} dlg={dlg} ubah={ubah} tutup={() => setDlg(null)} setBln={setBln} kabar={(pesan) => setToast({ pesan })} />}
      {toast && (
        <div className="toast" role="status">
          <span>{toast.pesan}</span>
          {toast.balik && <button onClick={() => { kirim(toast.balik!); setToast({ pesan: "Perubahan dibatalkan." }); }}>Urungkan</button>}
        </div>
      )}
    </>
  );
}
