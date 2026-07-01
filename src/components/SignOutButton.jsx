"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();
  const supabase = createClient();
  async function signOut() {
    await supabase.auth.signOut();
    router.push("/login"); router.refresh();
  }
  return (
    <button onClick={signOut} className="press w-full rounded-pill border-2 border-line bg-white py-3 font-extrabold text-muted">
      Sair
    </button>
  );
}
