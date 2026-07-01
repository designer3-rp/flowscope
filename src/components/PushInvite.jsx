"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { urlBase64ToUint8Array } from "@/lib/push";

const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

// Convite na Home: aparece se a pessoa já coletou figurinha e ainda não ativou push.
// Some pra sempre quando ativa (ou se já estava ativo / não suportado / bloqueado).
export default function PushInvite({ hasCollected = false }) {
  const supabase = createClient();
  const [show, setShow] = useState(false);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (!hasCollected) return;
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    if (Notification.permission === "granted" || Notification.permission === "denied") return;

    // se já existe inscrição registrada, não mostra
    navigator.serviceWorker.getRegistration().then(async (reg) => {
      const sub = await reg?.pushManager?.getSubscription?.();
      if (!sub) setShow(true);
    }).catch(() => setShow(true));
  }, [hasCollected]);

  async function enable() {
    setWorking(true);
    try {
      if (!VAPID_PUBLIC) { setShow(false); return; }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setShow(false); return; }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC),
      });
      const j = sub.toJSON();
      await supabase.rpc("fn_save_push_subscription", {
        p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth,
      });
      setShow(false);
    } catch {
      setShow(false);
    }
  }

  if (!show) return null;

  return (
    <div className="mb-6 flex items-center gap-3 rounded-card bg-gradient-to-br from-[#2F6BFF] to-[#1E4FD0] p-4 text-white shadow-hero">
      <span className="text-2xl">🔔</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-extrabold leading-tight">Não perca seu pacote diário!</p>
        <p className="text-xs font-medium text-white/85">Ative os lembretes e a gente te avisa.</p>
      </div>
      <button onClick={enable} disabled={working}
        className="btn3d shrink-0 bg-white px-4 py-2 text-sm text-brand disabled:opacity-60"
        style={{ "--btn-shadow": "#C9D6FF" }}>
        {working ? "..." : "Ativar"}
      </button>
    </div>
  );
}
