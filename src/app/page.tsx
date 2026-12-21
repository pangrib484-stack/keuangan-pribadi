import { redirect } from "next/navigation";
import App from "@/components/App";
import { sudahMasuk } from "@/lib/auth";
import { muat } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await sudahMasuk())) redirect("/login");
  return <App awal={await muat()} />;
}
