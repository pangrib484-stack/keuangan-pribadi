"use client";

import { useEffect, useRef } from "react";
import { blnSaja, fm, geser, hariBln, hitung, jml, nmBln, nowYm, rk, rp, satu, targetB, type Data } from "@/lib/model";

const skala = (m: number) => {
  const p = 10 ** Math.floor(Math.log10(m || 1));
  const s = [0.5, 1, 2, 2.5, 5, 10].map((x) => (x * p) / 2).find((x) => m / x <= 4.4) || p;
  return { s, max: Math.ceil(m / s) * s };
};
const pend = (v: number) => (v ? satu.format(v / 1e6) + " jt" : "0");

/** Gambar ulang setiap data atau lebar berubah. Isi SVG hanya angka dan nama bulan, tanpa teks dari pengguna. */
function useGambar(gambar: (el: HTMLDivElement) => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let lebar = 0;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== lebar) {
        lebar = el.clientWidth;
        gambar(el);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [gambar]);
  return ref;
}

export function GrafikKumulatif({ d, bln }: { d: Data; bln: string }) {
  const ref = useGambar((a) => {
    const W = a.clientWidth, T = innerWidth < 861 ? 250 : 380, L = 48, R = 10, B = 28, top = 16, n = 31, lim = targetB(d, bln).keluar;
    const kum = (m: string) => {
      const o: number[] = [];
      let t = 0;
      const keluar = d.tx.filter((x) => x.jenis === "keluar" && x.tgl.startsWith(m));
      // Bulan berjalan: sampai hari ini, atau sampai transaksi bertanggal paling akhir.
      const akhir = m < nowYm() ? hariBln(m) : Math.max(m === nowYm() ? new Date().getDate() : 0, ...keluar.map((x) => Number(x.tgl.slice(8))));
      for (let h = 1; h <= akhir; h++) {
        t += jml(keluar.filter((x) => Number(x.tgl.slice(8)) === h), (x) => x.nominal);
        o.push(t);
      }
      return o;
    };
    const A = kum(bln), P = kum(geser(bln, -1)), k = skala(Math.max(lim * 1.04, ...A, ...P, 1e6));
    const x = (h: number) => L + ((h - 1) / (n - 1)) * (W - L - R), y = (v: number) => top + (1 - v / k.max) * (T - top - B);
    const gr = (q: number[]) => q.map((v, i) => (i ? "L" : "M") + x(i + 1).toFixed(1) + " " + y(v).toFixed(1)).join("");
    let g = `<defs><linearGradient id="isi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--utama)" stop-opacity=".28"/><stop offset="1" stop-color="var(--utama)" stop-opacity="0"/></linearGradient></defs>`;
    for (let v = 0; v <= k.max + 1; v += k.s) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="0" y="${y(v) + 4}">${pend(v)}</text>`;
    for (const h of W < 420 ? [1, 10, 20, 31] : [1, 5, 10, 15, 20, 25, 31]) g += `<text x="${x(h)}" y="${T - 6}" text-anchor="${h === 31 ? "end" : h === 1 ? "start" : "middle"}">${h}</text>`;
    if (A.length) g += `<path d="${gr(A)}L${x(A.length)} ${y(0)}L${x(1)} ${y(0)}Z" fill="url(#isi)"/>`;
    if (P.length) g += `<path d="${gr(P)}" fill="none" stroke="var(--mid)" stroke-width="2" stroke-linejoin="round"/>`;
    if (lim) g += `<line x1="${L}" x2="${W - R}" y1="${y(lim)}" y2="${y(lim)}" stroke="var(--mut)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${L + 4}" y="${y(lim) - 7}" style="fill:var(--ink)">Batas ${rk(lim)}</text>`;
    if (A.length) g += `<path d="${gr(A)}" fill="none" stroke="var(--utama)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(A.length)}" cy="${y(A[A.length - 1])}" r="6" fill="var(--utama)" stroke="var(--card)" stroke-width="3"/>`;
    a.innerHTML = `<svg height="${T}" viewBox="0 0 ${W} ${T}" role="img" aria-label="Total pengeluaran ${nmBln(bln)}: ${rp(A.at(-1) ?? 0)}${lim ? ", batas " + rp(lim) : ""}">${g}<line y1="${top}" y2="${T - B}" stroke="var(--ink)" style="display:none"/></svg><div class="tip" hidden></div>`;
    const tip = a.lastChild as HTMLDivElement, cx = a.querySelector("svg")!.lastChild as SVGLineElement;
    a.onpointermove = (e) => {
      const h = Math.max(1, Math.min(n, Math.round(((e.clientX - a.getBoundingClientRect().left - L) / (W - L - R)) * (n - 1)) + 1));
      tip.hidden = false;
      cx.style.display = "";
      cx.setAttribute("x1", String(x(h)));
      cx.setAttribute("x2", String(x(h)));
      tip.innerHTML = `<b>Tanggal ${h}</b>${A[h - 1] != null ? `<br>${blnSaja(bln)} ${rp(A[h - 1])}` : ""}${P[h - 1] != null ? `<br>${blnSaja(geser(bln, -1))} ${rp(P[h - 1])}` : ""}${lim ? `<br>Batas ${rp(lim)}` : ""}`;
      const w = tip.offsetWidth;
      tip.style.left = (x(h) + 12 + w > W ? Math.max(0, x(h) - 12 - w) : x(h) + 12) + "px";
      tip.style.top = T * 0.42 + "px";
    };
    a.onpointerleave = () => {
      tip.hidden = true;
      cx.style.display = "none";
    };
  });
  return <div className="ch" ref={ref} />;
}

export function GrafikEnamBulan({ d, bln }: { d: Data; bln: string }) {
  const ref = useGambar((b) => {
    const W = b.clientWidth, T = 270, L = 48, B = 28, top = 22, ms = [5, 4, 3, 2, 1, 0].map((i) => geser(bln, -i)), D = ms.map((m) => hitung(d, m));
    const k = skala(Math.max(1e6, ...D.map((x) => Math.max(x.masuk, x.keluar)))), y = (v: number) => top + (1 - v / k.max) * (T - top - B), st = (W - L) / 6, w = Math.min(34, st * 0.32);
    const kol = (x: number, v: number, c: string) => {
      const H = y(0) - y(v);
      if (H < 1) return "";
      const r = Math.min(4, H);
      return `<path d="M${x} ${y(0)}V${y(v) + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${y(0)}Z" fill="${c}"/>`;
    };
    let g = "";
    for (let v = 0; v <= k.max + 1; v += k.s) g += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="0" y="${y(v) + 4}">${pend(v)}</text>`;
    D.forEach((x, i) => {
      const c = L + st * (i + 0.5);
      g += kol(c - w - 1, x.masuk, "var(--hijau)") + kol(c + 1, x.keluar, "var(--jingga)") + `<text x="${c}" y="${T - 6}" text-anchor="middle">${fm(ms[i], { month: "short" })}</text>`;
    });
    b.innerHTML = `<svg height="${T}" viewBox="0 0 ${W} ${T}" role="img" aria-label="Pemasukan dan pengeluaran enam bulan. Angka lengkap ada di halaman Target.">${g}</svg><div class="tip" hidden></div>`;
    const tip = b.lastChild as HTMLDivElement;
    b.onpointermove = (e) => {
      const i = Math.max(0, Math.min(5, Math.floor((e.clientX - b.getBoundingClientRect().left - L) / st))), x = D[i];
      tip.hidden = false;
      tip.innerHTML = `<b>${nmBln(ms[i])}</b><br>Pemasukan ${rp(x.masuk)}<br>Pengeluaran ${rp(x.keluar)}<br>Tabungan ${rp(x.tabung)}`;
      const c = L + st * (i + 0.5) + w + 10, tw = tip.offsetWidth;
      tip.style.left = (c + tw > W ? Math.max(0, c - 2 * w - 20 - tw) : c) + "px";
      tip.style.top = "30px";
    };
    b.onpointerleave = () => (tip.hidden = true);
  });
  return <div className="ch" ref={ref} />;
}
