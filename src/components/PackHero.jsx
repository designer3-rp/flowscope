"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { PACK_IMAGE_URL } from "@/lib/assets";

const STATES = {
  available:      { eyebrow: "PACOTE DE FIGURINHAS", title: "Abrir pacote" },
  wait_afternoon: { eyebrow: "PACOTE DE FIGURINHAS", title: "Volte mais tarde", subtitle: "Às 14h liberamos outro pacote pra você" },
  opened:         { eyebrow: "PACOTE DE FIGURINHAS", title: "Volte amanhã!", subtitle: "Você já abriu seus pacotes de hoje" },
  no_stock:       { eyebrow: "VOLTE MAIS TARDE", title: "Gerando novas figurinhas…", subtitle: "A produção está a todo vapor", small: true },
  album_complete: { eyebrow: "ÁLBUM COMPLETO", title: "Parabéns! 🎉", subtitle: "Você já conhece todos os seus colegas", silver: true },
};

export default function PackHero({ state = "available", count = 0 }) {
  const router = useRouter();
  const cfg = STATES[state] || STATES.available;
  const available = state === "available";
  const silver = cfg.silver;

  const subtitle = available
    ? `${count} figurinha${count === 1 ? "" : "s"} esperando ✨`
    : cfg.subtitle;

  return (
    <div
      className={`relative overflow-hidden rounded-card p-5 shadow-hero ${
        silver
          ? "bg-gradient-to-br from-[#E9EDF5] to-[#C7CEDC]"
          : "bg-gradient-to-br from-[#2A2168] to-[#171041]"
      }`}
    >
      <div className={`pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full blur-2xl ${silver ? "bg-white/50" : "bg-gold/20"}`} />
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-[11px] font-extrabold tracking-[0.3em] ${silver ? "text-[#8A93A6]" : "text-gold"}`}>
            {cfg.eyebrow}
          </p>
          <p className={`mt-1 font-extrabold leading-none ${cfg.small ? "text-2xl" : "text-3xl"} ${silver ? "text-[#2B2D42]" : "text-white"}`}>
            {cfg.title}
          </p>
          <p className={`mt-2 text-sm ${silver ? "text-[#5A6478]" : "text-[#B9B6E0]"}`}>{subtitle}</p>
        </div>
        <Image src={PACK_IMAGE_URL} alt="Pacote" width={70} height={92}
          className={`shrink-0 rounded-lg object-contain ${available ? "float" : "opacity-80"}`} />
      </div>
      {available && (
        <button onClick={() => router.push("/pacote")}
          className="btn3d mt-4 w-full bg-lime py-3 text-lg text-[#2B2D42]"
          style={{ "--btn-shadow": "#76B400" }}>
          ABRIR AGORA
        </button>
      )}
    </div>
  );
}
