import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// "Esqueci minha senha": apaga o login/senha do usuário e volta o
// app_users para "primeiro acesso", mantendo as figurinhas.
// Depois disso o app manda a pessoa criar uma nova senha.
export async function POST(request) {
  let body;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Requisição inválida." }, { status: 400 }); }

  const ident = (body?.ident ?? body?.email ?? "").trim();
  if (!ident) {
    return NextResponse.json({ error: "Informe o e-mail ou telefone." }, { status: 400 });
  }

  const admin = createAdminClient();

  // Identifica: e-mail ou telefone, e qual o status atual.
  const { data: info, error: idErr } = await admin.rpc("fn_identify_login", { p_input: ident });
  if (idErr) {
    return NextResponse.json({ error: "Não consegui verificar agora. Tente de novo." }, { status: 500 });
  }

  const kind = info?.kind;
  const status = info?.status;
  const email = info?.email;

  // Não é um acesso autorizado — não revela nada além disso.
  if (!email || kind === "unknown" || status === "denied" || !status) {
    return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
  }

  // Se ainda não tem senha (primeiro acesso pendente), não há o que resetar:
  // é só seguir pro fluxo de criar senha.
  if (status !== "active") {
    return NextResponse.json({ ok: true, next: "create" });
  }

  // Conta ativa: faz o reset (apaga auth.users + volta app_users p/ "invited").
  const { error: resetErr } = await admin.rpc("fn_reset_access_by_email", { p_email: email });
  if (resetErr) {
    return NextResponse.json({ error: "Não foi possível redefinir o acesso." }, { status: 400 });
  }

  return NextResponse.json({ ok: true, next: "create" });
}
