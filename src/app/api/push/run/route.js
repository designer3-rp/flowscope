import { NextResponse } from "next/server";
import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs"; // web-push precisa do runtime Node

// n8n chama esta rota (POST) nos horários 9h / 12:30 / 19h.
// Protegida por um segredo no header Authorization: Bearer <PUSH_RUN_SECRET>.
export async function POST(request) {
  const secret = process.env.PUSH_RUN_SECRET;
  const auth = request.headers.get("authorization") || "";
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:contato@redepos.com.br";
  if (!pub || !priv) {
    return NextResponse.json({ error: "Chaves VAPID ausentes" }, { status: 500 });
  }
  webpush.setVapidDetails(subject, pub, priv);

  const admin = createAdminClient();

  // alvos = quem ainda tem figurinha pendente E tem inscrição (a função filtra)
  const { data: targets, error } = await admin.rpc("fn_push_targets");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // mensagem varia pelo horário (São Paulo)
  const hora = Number(
    new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", hour12: false, timeZone: "America/Sao_Paulo" }).format(new Date())
  );
  const msg =
    hora < 11 ? { title: "Bom dia! ☀️", body: "Seu pacote de figurinhas está esperando. Bora abrir?" }
    : hora < 16 ? { title: "Pausa pra colecionar? 🎴", body: "Você ainda tem figurinhas pra descobrir hoje!" }
    : { title: "Antes de encerrar o dia 🌙", body: "Não esqueça de abrir seu pacote de hoje!" };

  let sent = 0, failed = 0;
  await Promise.all((targets || []).map(async (t) => {
    const sub = { endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } };
    try {
      await webpush.sendNotification(sub, JSON.stringify({ ...msg, url: "/pacote" }));
      sent++;
    } catch (e) {
      failed++;
      if (e?.statusCode === 404 || e?.statusCode === 410) {
        await admin.from("push_subscriptions").delete().eq("endpoint", t.endpoint);
      }
    }
  }));

  return NextResponse.json({ sent, failed, total: targets?.length || 0 });
}
