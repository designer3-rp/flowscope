import { createClient } from "@/lib/supabase/server";
import ProgressRing from "@/components/ProgressRing";
import SignOutButton from "@/components/SignOutButton";
import PushToggle from "@/components/PushToggle";

export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: appUser } = await supabase.from("app_users").select("name, email").eq("auth_user_id", user.id).maybeSingle();
  const { data: progress } = await supabase.rpc("fn_progress");
  const overall = progress?.overall || { collected: 0, total: 0 };
  const companies = progress?.companies || [];

  return (
    <main className="px-5 pt-8">
      <h1 className="mb-6 text-3xl font-extrabold text-ink">Perfil</h1>

      <section className="card3d mb-4 flex items-center gap-4 p-5">
        <div className="grid h-16 w-16 place-items-center rounded-full text-2xl font-extrabold text-white" style={{ background: "linear-gradient(180deg,#FFC83D,#D99A00)" }}>
          {(appUser?.name || "?").charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="text-xl font-extrabold leading-none text-ink">{appUser?.name || "—"}</p>
          <p className="text-sm font-medium text-muted">{appUser?.email || user.email}</p>
        </div>
      </section>

      <section className="card3d mb-4 flex items-center gap-4 p-5">
        <ProgressRing collected={overall.collected} total={overall.total} />
        <div>
          <p className="text-xs font-extrabold tracking-[0.2em] text-muted">PROGRESSO</p>
          <p className="text-3xl font-extrabold leading-none text-ink">{overall.collected}<span className="text-muted">/{overall.total}</span></p>
          <p className="text-sm font-medium text-muted">{companies.length} empresa{companies.length === 1 ? "" : "s"}</p>
        </div>
      </section>

      <section className="card3d mb-4 p-5">
        <p className="mb-3 text-xs font-extrabold tracking-[0.2em] text-muted">NOTIFICAÇÕES</p>
        <PushToggle />
      </section>

      <SignOutButton />
    </main>
  );
}
