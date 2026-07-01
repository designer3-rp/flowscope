import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StickerCard from "@/components/StickerCard";
import DetailBlocks from "@/components/DetailBlocks";
import { hex } from "@/lib/ui";

export const dynamic = "force-dynamic";

export default async function FigurinhaPage({ params }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: sticker } = await supabase
    .from("stickers").select("*").eq("id", params.id).maybeSingle();
  if (!sticker)
    return <div className="mx-auto max-w-md px-5 pt-10 text-muted">Figurinha não encontrada.</div>;

  const { data: company } = await supabase
    .from("companies").select("name, slug, primary_color").eq("id", sticker.company_id).maybeSingle();
  let deptName = null;
  if (sticker.department_id) {
    const { data: dep } = await supabase.from("departments").select("name").eq("id", sticker.department_id).maybeSingle();
    deptName = dep?.name || null;
  }
  // registra visualização
  const { data: appUser } = await supabase.from("app_users").select("id").eq("auth_user_id", user.id).maybeSingle();
  if (appUser) await supabase.from("sticker_views").insert({ user_id: appUser.id, sticker_id: sticker.id });

  const color = hex(company?.primary_color);

  return (
    <div className="mx-auto min-h-screen max-w-md bg-bg pb-10">
      <header className="flex items-center gap-3 px-5 pb-4 pt-10">
        <Link href={`/album/${company?.slug || ""}`}
          className="press grid h-9 w-9 place-items-center rounded-full bg-white text-ink shadow-soft">←</Link>
        <span className="font-bold" style={{ color }}>{company?.name}</span>
      </header>

      <div className="px-5">
        {/* carta com efeitos */}
        <div className="animate-pop">
          <StickerCard
            companyName={company?.name || ""}
            number={sticker.sticker_number}
            name={sticker.name}
            role={sticker.job_title}
            color={color}
            department={deptName}
            imageUrl={sticker.image_url}
            circleSize={120}
            legend={!!sticker.is_legend}
          />
        </div>

        {/* textos abaixo da imagem */}
        <div className="animate-info mt-4" style={{ animationDelay: ".12s" }}>
          <DetailBlocks
            role_description={sticker.role_description}
            personal_message={sticker.personal_message}
            cover={!!sticker.is_cover}
          />
        </div>
      </div>
    </div>
  );
}
