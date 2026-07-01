"use client";
import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";

// Força buscar dados frescos ao abrir a tela e ao voltar o foco
// (resolve o Router Cache do Next que segurava o progresso desatualizado).
export default function AutoRefresh() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    router.refresh(); // ao montar / trocar de rota

    const onFocus = () => router.refresh();
    const onVisible = () => { if (document.visibilityState === "visible") router.refresh(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router, pathname]);

  return null;
}
