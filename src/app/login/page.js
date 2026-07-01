"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthShell from "@/components/AuthShell";

const input =
  "w-full rounded-chip border-2 border-line bg-white px-4 py-3.5 font-medium text-ink outline-none focus:border-brand";

// detecta se o texto digitado é telefone (sem @ e com muitos dígitos)
function looksLikePhone(s) {
  if (s.includes("@")) return false;
  return s.replace(/\D/g, "").length >= 10;
}
function fmtPhone(d) {
  const x = d.replace(/\D/g, "").slice(0, 11);
  if (x.length <= 2) return x;
  if (x.length <= 7) return `(${x.slice(0, 2)}) ${x.slice(2)}`;
  return `(${x.slice(0, 2)}) ${x.slice(2, 7)}-${x.slice(7)}`;
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState("ident"); // ident | password | create | denied
  const [needsName, setNeedsName] = useState(false);
  const [ident, setIdent] = useState("");     // o que a pessoa digita (email ou telefone)
  const [kind, setKind] = useState("email");  // email | phone (resolvido pelo banco)
  const [authEmail, setAuthEmail] = useState(""); // e-mail interno usado no auth
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fromReset, setFromReset] = useState(false); // chegou no "create" via redefinição

  function goHome() { router.push("/inicio"); router.refresh(); }

  // mostra formatado se parecer telefone, senão texto puro
  const display = looksLikePhone(ident) ? fmtPhone(ident) : ident;

  // Passo 1: identifica e decide o caminho
  async function checkIdent(e) {
    e.preventDefault(); setError(""); setLoading(true);
    const { data, error: rpcErr } = await supabase.rpc("fn_identify_login", { p_input: ident });
    setLoading(false);
    if (rpcErr) { setError("Não consegui verificar agora. Tente de novo."); return; }
    const status = data?.status;
    setKind(data?.kind || "email");
    setAuthEmail(data?.email || "");
    if (status === "active") { setStep("password"); return; }
    if (status === "needs_password") { setNeedsName(false); setStep("create"); return; }
    if (status === "domain_signup") { setNeedsName(true); setStep("create"); return; }
    setStep("denied");
  }

  async function doLogin(e) {
    e.preventDefault(); setError(""); setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password });
    setLoading(false);
    if (error) { setError("Senha incorreta."); return; }
    goHome();
  }

  async function doCreate(e) {
    e.preventDefault(); setError("");
    if (needsName && !name.trim()) { setError("Informe seu nome."); return; }
    if (password.length < 8) { setError("Use ao menos 8 caracteres."); return; }
    if (password !== confirm) { setError("As senhas não conferem."); return; }
    setLoading(true);
    const res = await fetch("/api/primeiro-acesso", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ident, password, name }),
    });
    const data = await res.json();
    if (!res.ok) { setLoading(false); setError(data?.error || "Não foi possível criar o acesso."); return; }
    const { error: signInErr } = await supabase.auth.signInWithPassword({ email: authEmail, password });
    setLoading(false);
    if (signInErr) { setError("Acesso criado! Faça o login."); setStep("password"); return; }
    goHome();
  }

  // Esqueci minha senha: apaga o acesso e leva pra criar uma nova senha.
  async function doReset() {
    setError(""); setLoading(true);
    const res = await fetch("/api/reset-acesso", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ident }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(data?.error || "Não foi possível redefinir o acesso."); return; }
    setPassword(""); setConfirm(""); setNeedsName(false); setFromReset(true); setStep("create");
  }

  function reset() { setStep("ident"); setError(""); setPassword(""); setConfirm(""); setName(""); setFromReset(false); }

  const identLabel = kind === "phone" ? fmtPhone(authEmail.replace("@sememail.com", "")) : ident;

  return (
    <AuthShell>
      {step === "ident" && (
        <form onSubmit={checkIdent} className="space-y-4">
          <input type="text" required autoFocus value={display}
            onChange={(e) => setIdent(e.target.value)}
            className={input} placeholder="E-mail ou telefone" autoComplete="username" />
          {error && <p className="text-sm font-semibold text-red-500">{error}</p>}
          <button type="submit" disabled={loading}
            className="btn3d w-full bg-brand py-3.5 text-lg disabled:opacity-60" style={{ "--btn-shadow": "#1E4FD0" }}>
            {loading ? "VERIFICANDO..." : "CONTINUAR"}
          </button>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={doLogin} className="space-y-4">
          <p className="text-sm font-medium text-muted">Entrando como <strong className="text-ink">{identLabel}</strong></p>
          <input type="password" required autoFocus value={password}
            onChange={(e) => setPassword(e.target.value)} className={input} placeholder="Senha" />
          {error && <p className="text-sm font-semibold text-red-500">{error}</p>}
          <button type="submit" disabled={loading}
            className="btn3d w-full bg-brand py-3.5 text-lg disabled:opacity-60" style={{ "--btn-shadow": "#1E4FD0" }}>
            {loading ? "ENTRANDO..." : "ENTRAR"}
          </button>
          <button type="button" onClick={() => { setError(""); setStep("reset"); }}
            className="press w-full text-center text-sm font-semibold text-brand">
            Esqueci minha senha
          </button>
          <button type="button" onClick={reset} className="press w-full text-center text-sm font-semibold text-muted">
            Voltar
          </button>
        </form>
      )}

      {step === "reset" && (
        <div className="space-y-4">
          <p className="text-sm font-medium text-muted">
            Vamos redefinir a senha de <strong className="text-ink">{identLabel}</strong>. Suas figurinhas continuam salvas — você só cria uma senha nova em seguida.
          </p>
          {error && <p className="text-sm font-semibold text-red-500">{error}</p>}
          <button type="button" onClick={doReset} disabled={loading}
            className="btn3d w-full bg-brand py-3.5 text-lg disabled:opacity-60" style={{ "--btn-shadow": "#1E4FD0" }}>
            {loading ? "REDEFININDO..." : "REDEFINIR SENHA"}
          </button>
          <button type="button" onClick={() => { setError(""); setStep("password"); }}
            className="press w-full text-center text-sm font-semibold text-muted">
            Voltar
          </button>
        </div>
      )}

      {step === "create" && (
        <form onSubmit={doCreate} className="space-y-4">
          <p className="text-sm font-medium text-muted">
            {needsName ? "Bem-vindo(a)! Crie seu acesso." : fromReset ? "Crie sua nova senha." : "Primeiro acesso — crie sua senha."}
            <br /><strong className="text-ink">{identLabel}</strong>
          </p>
          {needsName && (
            <input type="text" required autoFocus value={name}
              onChange={(e) => setName(e.target.value)} className={input} placeholder="Seu nome" />
          )}
          <input type="password" required value={password}
            onChange={(e) => setPassword(e.target.value)} className={input} placeholder="Crie uma senha (mín. 8)" />
          <input type="password" required value={confirm}
            onChange={(e) => setConfirm(e.target.value)} className={input} placeholder="Confirmar senha" />
          {error && <p className="text-sm font-semibold text-red-500">{error}</p>}
          <button type="submit" disabled={loading}
            className="btn3d w-full bg-lime py-3.5 text-lg text-[#2B2D42] disabled:opacity-60" style={{ "--btn-shadow": "#76B400" }}>
            {loading ? "CRIANDO..." : "ENTRAR NO ÁLBUM"}
          </button>
          <button type="button" onClick={reset} className="press w-full text-center text-sm font-semibold text-muted">
            Voltar
          </button>
        </form>
      )}

      {step === "denied" && (
        <div className="card3d space-y-3 p-6 text-center">
          <p className="font-semibold text-ink">Acesso não autorizado.</p>
          <p className="text-sm font-medium text-muted">
            Use o e-mail corporativo ou um telefone liberado. Fale com o RH/admin se precisar.
          </p>
          <button onClick={reset} className="press font-extrabold text-brand">Tentar de novo</button>
        </div>
      )}
    </AuthShell>
  );
}
