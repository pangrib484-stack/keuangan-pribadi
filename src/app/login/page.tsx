"use client";

import { useActionState } from "react";
import { masuk } from "../actions";

export default function Login() {
  const [galat, aksi, proses] = useActionState(masuk, "");
  return (
    <main className="wrap masuk">
      <i className="logo" aria-hidden>Rp</i>
      <h2>Keuangan pribadi</h2>
      <p className="m">Masuk untuk melihat catatanmu.</p>
      <form action={aksi}>
        <label>
          Kata sandi
          <input type="password" name="sandi" autoComplete="current-password" required autoFocus />
        </label>
        <p className="err" role="alert">{galat}</p>
        <button className="b" disabled={proses}>{proses ? "Memeriksa…" : "Masuk"}</button>
      </form>
    </main>
  );
}
