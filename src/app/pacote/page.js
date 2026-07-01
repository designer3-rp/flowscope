"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PACK_IMAGE_URL } from "@/lib/assets";
import StickerCard from "@/components/StickerCard";
import DetailBlocks from "@/components/DetailBlocks";

// Vibração segura (mobile)
function vibrate(pattern) {
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    navigator.vibrate(pattern);
  }
}

// Faíscas — mais para Legends
function Sparks({ legend = false, sup = false }) {
  const count = sup ? 24 : legend ? 16 : 7;
  return (
    <>
      {[...Array(count)].map((_, i) => (
        <span
          key={i}
          className="pointer-events-none absolute rounded-full"
          style={{
            width: sup ? "9px" : legend ? "6px" : "5px",
            height: sup ? "9px" : legend ? "6px" : "5px",
            backgroundColor: sup ? (i % 4 === 0 ? "#FFF1B8" : "#FFC83D") : (i % 3 === 0 ? "#7AF9FF" : "#FFD700"),
            left: `${6 + (i * (sup ? 4 : legend ? 6 : 12))}%`,
            top: `${14 + (i % 5) * 13}%`,
            boxShadow: sup ? "0 0 8px rgba(255,200,61,.9)" : "none",
            animation: `${sup ? "superSpark" : legend ? "sparkleGold" : "sparkle"} ${0.9 + i * 0.07}s ease ${i * 0.05}s both`,
          }}
        />
      ))}
    </>
  );
}

// Card com tilt 3D + wobble idle
// Partículas de luz reais ao redor do super-legend (núcleo radial + raios em cruz)
function SuperSparkles() {
  const spots = [[2,10],[26,-3],[52,-5],[78,-2],[100,12],[104,38],[102,64],[96,90],[74,102],[50,104],[26,101],[6,90],[-3,66],[-4,40],[14,-2],[88,-1]];
  return (
    <div className="pointer-events-none absolute z-30" style={{ inset: "-46px" }}>
      {spots.map((p, i) => {
        const size = 9 + (i % 5) * 2.5;
        return (
          <div key={i} className="spk"
            style={{ left: `${p[0]}%`, top: `${p[1]}%`, width: `${size}px`, height: `${size}px`,
              animationDelay: `${(i % 7) * 0.2}s`, animationDuration: `${1.4 + (i % 4) * 0.3}s` }}>
            <div className="core" />
            <span className="ray" />
            <span className="ray2" />
          </div>
        );
      })}
    </div>
  );
}

function TiltCard({ children, legend }) {
  const ref = useRef(null);

  function onMove(e) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX ?? e.touches?.[0]?.clientX ?? r.left + r.width / 2) - r.left;
    const y = (e.clientY ?? e.touches?.[0]?.clientY ?? r.top + r.height / 2) - r.top;
    const rx = ((y / r.height) - 0.5) * -18;
    const ry = ((x / r.width)  - 0.5) * 18;
    el.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.03)`;
    el.style.transition = "transform .08s ease";
  }

  function onLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.transform = "";
    el.style.transition = "transform .4s ease";
  }

  return (
    <div
      ref={ref}
      className={`flip-in ${legend ? "" : "wobble-idle"}`}
      style={{ transformStyle: "preserve-3d", willChange: "transform" }}
      onMouseMove={onMove}
      onTouchMove={onMove}
      onMouseLeave={onLeave}
      onTouchEnd={onLeave}
    >
      {children}
    </div>
  );
}

export default function PacotePage() {
  const router = useRouter();
  const supabase = createClient();
  const packRef = useRef(null);

  const [phase, setPhase] = useState("loading");
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);
  const [companies, setCompanies] = useState({});
  const [departments, setDepartments] = useState({});
  const [appUserId, setAppUserId] = useState(null);
  const [shaking, setShaking] = useState(false);
  const [legendFlash, setLegendFlash] = useState(false);
  const [superShaking, setSuperShaking] = useState(false);

  // dispara os efeitos especiais ao mostrar a figurinha do índice i
  function triggerReveal(it) {
    if (it?.is_super) {
      setSuperShaking(true);
      setLegendFlash(true);
      vibrate([30, 50, 30, 50, 30, 80, 60]);
      setTimeout(() => setSuperShaking(false), 900);
      setTimeout(() => setLegendFlash(false), 700);
    } else if (it?.is_legend) {
      setLegendFlash(true);
      setTimeout(() => setLegendFlash(false), 450);
      vibrate([20, 60, 20, 60, 30]);
    }
  }

  useEffect(() => {
    (async () => {
      const [{ data: comp }, { data: deps }, { data: uid }] = await Promise.all([
        supabase.from("companies").select("id,name,slug,primary_color"),
        supabase.from("departments").select("id,name"),
        supabase.rpc("current_app_user_id"),
      ]);
      setCompanies(Object.fromEntries((comp || []).map((c) => [c.id, c])));
      setDepartments(Object.fromEntries((deps || []).map((d) => [d.id, d.name])));
      setAppUserId(uid || null);
      const { data: pack } = await supabase.rpc("fn_get_today_pack");
      if (!pack || pack.state === "album_complete" || !(pack.items || []).length) {
        setPhase("empty"); return;
      }
      setItems(pack.items);
      setPhase("pack");
    })();
  }, [supabase]);

  // ver = coletar: marca a figurinha como vista/coletada no banco
  const see = useCallback(async (sid) => {
    if (!sid) return;
    await supabase.rpc("fn_see_sticker", { p_sticker_id: sid });
  }, [supabase]);

  async function openPack() {
    // T5: shake + vibração ao tocar no pacote
    setShaking(true);
    vibrate([15, 40, 15]);
    setTimeout(() => {
      setShaking(false);
      setIndex(0);
      setPhase("reveal");
      triggerReveal(items[0]);
      see(items[0]?.id); // ver a 1ª já coleta
    }, 480);
  }

  function next() {
    vibrate([10]);
    if (index < items.length - 1) {
      const ni = index + 1;
      setIndex(ni);
      see(items[ni]?.id); // ver a próxima já coleta
      triggerReveal(items[ni]);
    } else {
      router.push("/album");
    }
  }

  const total = items.length;
  const close = () => router.push("/inicio");

  if (phase === "loading")
    return <Shell><p className="mt-40 text-center text-[#AEB6C7]">Carregando…</p></Shell>;

  if (phase === "empty")
    return (
      <Shell onClose={close}>
        <div className="mt-40 text-center">
          <p className="font-sans font-extrabold text-4xl text-gold">TUDO VISTO!</p>
          <p className="mt-2 text-[#AEB6C7]">Você viu todas por enquanto. Volte amanhã! 🎉</p>
        </div>
      </Shell>
    );

  if (phase === "pack")
    return (
      <Shell counter={`1 de ${total}`} onClose={close}>
        <button onClick={openPack} className="mt-20 flex w-full flex-col items-center">
          <div className="relative">
            <div className="pointer-events-none absolute inset-0 -z-10 scale-150 rounded-full bg-gold/20 blur-3xl" />
            <Image
              ref={packRef}
              src={PACK_IMAGE_URL}
              alt="Pacote"
              width={240}
              height={330}
              priority
              className={`glow-gold rounded-2xl object-contain ${shaking ? "shake" : "float"}`}
            />
          </div>
          <p className="hint-pulse mt-6 italic text-[#C8CEDC]">Toque para rasgar!</p>
        </button>
      </Shell>
    );

  // ---- REVEAL ----
  const it = items[index];
  const comp = companies[it.company_id] || {};
  const color = comp.primary_color || "#CC2820";
  const isLegend = !!it.is_legend;
  const isSuper = !!it.is_super;

  return (
    <Shell counter={`${index + 1} de ${total}`} onClose={close}>
      {/* T4: flash da tela ao revelar Legend */}
      {legendFlash && (
        <div
          className={`${isSuper ? "super-flash" : "legend-flash"} pointer-events-none fixed inset-0 z-50`}
          style={{ background: isSuper
            ? "radial-gradient(ellipse at center, rgba(255,200,61,.8), rgba(255,255,255,.4))"
            : "radial-gradient(ellipse at center, rgba(231,194,76,.55), rgba(255,255,255,.25))" }}
        />
      )}

      <div key={index} className="relative mt-6 pb-10">
        {/* glow atrás da carta */}
        <div
          className={`pointer-events-none absolute left-1/2 top-16 -z-10 h-64 w-64 -translate-x-1/2 rounded-full blur-3xl transition-all duration-500`}
          style={{
            backgroundColor: isSuper
              ? "rgba(255,200,61,.55)"
              : isLegend
              ? "rgba(231,194,76,.40)"
              : `${color}44`,
          }}
        />
        {/* halo extra para Legends */}
        {isLegend && (
          <div className="pointer-events-none absolute left-1/2 top-28 -z-10 h-40 w-40 -translate-x-1/2 rounded-full bg-[rgba(122,249,255,.25)] blur-2xl" />
        )}

        {/* faíscas */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <Sparks legend={isLegend} sup={isSuper} />
        </div>

        {/* T5: carta com tilt + wobble; super-legend ganha shake + halo + glow */}
        <TiltCard legend={isLegend}>
          <div className={`relative ${superShaking ? "super-shake" : ""}`}>
            {isSuper && <SuperSparkles />}
            <div className={isSuper ? "super-glow rounded-card" : isLegend ? "legend-glow-fx rounded-card" : ""}>
              <StickerCard
              companyName={comp.name || ""}
              number={it.sticker_number}
              name={it.name}
              role={it.job_title}
              color={color}
              department={departments[it.department_id]}
              imageUrl={it.image_url}
              circleSize={96}
              nova
                legend={isLegend}
              />
            </div>
          </div>
        </TiltCard>

        {/* textos abaixo */}
        <div className="animate-info mt-3" style={{ animationDelay: ".18s" }}>
          <DetailBlocks
            role_description={it.role_description}
            personal_message={it.personal_message}
            cover={!!it.is_cover}
          />
        </div>

        <button
          onClick={next}
          className="btn3d animate-info mt-3 w-full bg-lime py-3.5 text-lg text-[#2B2D42]"
          style={{ animationDelay: ".28s", "--btn-shadow": "#76B400" }}
        >
          {index < total - 1 ? "Próxima figurinha →" : "Ir para o álbum →"}
        </button>
      </div>
    </Shell>
  );
}

function Shell({ children, counter, onClose }) {
  return (
    <div className="min-h-screen bg-[#0D1322]">
      <div
        className="pointer-events-none fixed inset-0 opacity-70"
        style={{ background: "radial-gradient(130% 60% at 50% 0%, rgba(40,52,84,.7), transparent 65%)" }}
      />
      <div className="relative mx-auto max-w-md px-5 pt-10">
        <div className="flex items-center justify-between">
          <span className="text-sm text-[#AEB6C7]">{counter || ""}</span>
          {onClose && (
            <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white">
              ✕
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
