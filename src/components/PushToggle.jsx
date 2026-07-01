"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { urlBase64ToUint8Array } from "@/lib/push";

const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export default function PushToggle() {
  const supabase = createClient();
  const [status, setStatus] = useState("idle"); // idle | on | unsupported | denied | working
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("unsupported"); return;
    }
    if (Notification.permission === "denied") { setStatus("denied"); return; }
    navigator.serviceWorker.getRegistration().then(async (reg) => {
      const sub = await reg?.pushManager?.getSubscription?.();
      if (sub) setStatus("on");
    }).catch(() => {});
  }, []);

  async function enable() {
    setStatus("working"); setMsg("");
    try {
      if (!VAPID_PUBLIC) { setMsg("Configuração de push ausente."); setStatus("idle"); return; }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setStatus(perm === "denied" ? "denied" : "idle"); return; }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC),
      });

      const json = sub.toJSON();
      const { error } = await supabase.rpc("fn_save_push_subscription", {
        p_endpoint: json.endpoint,
        p_p256dh: json.keys.p256dh,
        p_auth: json.keys.auth,
      });
      if (error) throw error;
      setStatus("on");
    } catch (e) {
      setMsg("Não foi possível ativar agora.");
      setStatus("idle");
    }
  }

  if (status === "unsupported")
    return <p className="text-center text-xs font-medium text-muted">Pra receber lembretes, instale o app na tela inicial primeiro.</p>;
  if (status === "denied")
    return <p className="text-center text-xs font-medium text-muted">Notificações bloqueadas. Ative nas configurações do navegador.</p>;
  if (status === "on")
    return <p className="text-center text-sm font-bold text-lime-deep">🔔 Lembretes ativados!</p>;

  return (
    <div>
      <button onClick={enable} disabled={status === "working"}
        className="btn3d w-full bg-brand py-3 text-base disabled:opacity-60" style={{ "--btn-shadow": "#1E4FD0" }}>
        {status === "working" ? "Ativando..." : "🔔 Ativar lembretes do pacote"}
      </button>
      {msg && <p className="mt-2 text-center text-xs font-medium text-red-500">{msg}</p>}
    </div>
  );
}
