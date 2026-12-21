import { ImageResponse } from "next/og";

/** Ikon aplikasi untuk tab peramban dan layar utama HP. */
export const ikonApp = (px: number) =>
  new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#6d5ef7,#2b2180)", color: "#ffd84a", fontSize: px * 0.42, fontWeight: 800 }}>Rp</div>,
    { width: px, height: px },
  );
