import {
  ArrowDownLeft, ArrowUpRight, Briefcase, Bus, Car, Coffee, Dumbbell, Ellipsis, Gift, GraduationCap, HeartPulse, House, Laptop, PawPrint,
  PiggyBank, Plane, ReceiptText, ShieldCheck, ShoppingBasket, Smartphone, Tag, Ticket, Users, Utensils, Wallet, type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { Data, Tx } from "@/lib/model";

type Rupa = [LucideIcon, string];
const KATEGORI: Record<string, Rupa> = {
  tinggal: [House, "biru"], makan: [Utensils, "jingga"], transport: [Bus, "toska"], tagihan: [ReceiptText, "ungu"],
  belanja: [ShoppingBasket, "hijau"], hiburan: [Ticket, "merahmuda"], sehat: [HeartPulse, "merah"], keluarga: [Users, "kuning"],
  lain: [Ellipsis, "abu"], gaji: [Wallet, "hijau"], sampingan: [Briefcase, "toska"], bonus: [Gift, "merahmuda"], lainm: [Ellipsis, "abu"],
};
// Kategori dan tujuan buatan sendiri: ikon ditebak dari namanya.
const TEBAKAN: [RegExp, LucideIcon][] = [
  [/darurat/i, ShieldCheck], [/libur|jalan|wisata|trip/i, Plane], [/laptop|komputer/i, Laptop], [/hp|ponsel|pulsa/i, Smartphone],
  [/rumah|kos|sewa/i, House], [/motor|mobil|bensin/i, Car], [/kuliah|sekolah|kursus|buku|pendidikan/i, GraduationCap],
  [/kopi|jajan/i, Coffee], [/olahraga|gym/i, Dumbbell], [/hewan|kucing|anjing/i, PawPrint], [/hadiah|kado|nikah/i, Gift],
];
const WARNA = ["biru", "jingga", "toska", "ungu", "hijau", "merahmuda"];

export function rupa(id: string, nama: string, cadangan: LucideIcon = Tag): Rupa {
  if (KATEGORI[id]) return KATEGORI[id];
  const hash = [...id].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 0);
  return [TEBAKAN.find(([re]) => re.test(nama))?.[1] ?? cadangan, WARNA[hash % WARNA.length]];
}

export const rona = (warna: string) => ({ "--c": `var(--${warna})` }) as CSSProperties;

export function Chip({ ikon: Ikon, warna }: { ikon: LucideIcon; warna: string }) {
  return <span className="chip" style={rona(warna)} aria-hidden><Ikon size={20} strokeWidth={2} /></span>;
}

export function ChipTx({ d, t }: { d: Data; t: Tx }) {
  if (t.jenis === "tabung") return <Chip ikon={PiggyBank} warna="ungu" />;
  if (t.jenis === "tarik") return <Chip ikon={ArrowUpRight} warna="ungu" />;
  const [ikon, warna] = rupa(t.ref, d.kat.find((k) => k.id === t.ref)?.nama ?? "", t.jenis === "masuk" ? ArrowDownLeft : Tag);
  return <Chip ikon={ikon} warna={warna} />;
}
