import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const NAMA = "sesi";
const UMUR = 60 * 60 * 24 * 30;

function sandi() {
  const s = process.env.APP_PASSWORD;
  if (!s || s.length < 8) throw new Error("APP_PASSWORD belum diisi (minimal 8 karakter).");
  return s;
}
// Kata sandi ikut jadi kunci, jadi menggantinya mengeluarkan semua perangkat.
function kunci() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET belum diisi (minimal 32 karakter).");
  return new TextEncoder().encode(s + sandi());
}
const sidik = (s: string) => createHash("sha256").update(s).digest();
export const sandiCocok = (s: string) => timingSafeEqual(sidik(s), sidik(sandi()));

export async function buatSesi() {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setExpirationTime(`${UMUR}s`).sign(kunci());
  (await cookies()).set(NAMA, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: UMUR });
}
export async function hapusSesi() {
  (await cookies()).delete(NAMA);
}
export async function sudahMasuk() {
  const token = (await cookies()).get(NAMA)?.value;
  if (!token) return false;
  try {
    await jwtVerify(token, kunci(), { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}
