import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pulihkan cadangan bisa mengirim ribuan transaksi sekaligus.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default nextConfig;
