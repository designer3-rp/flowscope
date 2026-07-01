import Image from "next/image";
import StickerCircle from "@/components/StickerCircle";
import { padNum, tint, hex } from "@/lib/ui";

// Quando image_url existe: mostra a arte completa da figurinha.
// Fallback: card com iniciais (compatibilidade com figurinhas sem arte ainda).
export default function StickerCard({
  companyName, number, name, role, color = "#2F6BFF",
  department, imageUrl, circleSize = 120, nova = false, legend = false,
}) {
  const hasArt = typeof imageUrl === "string" && imageUrl.startsWith("http");

  return (
    <div className="relative">
      {nova && (
        <span className="nova-pop absolute -top-3 right-3 z-20 rounded-pill bg-emerald-500 px-3 py-1 text-xs font-bold text-white shadow-lg">
          ✦ NOVA!
        </span>
      )}
      {legend && (
        <span className="nova-pop absolute -top-3 left-3 z-20 rounded-pill bg-gradient-to-r from-[#F4D67A] to-[#C9971F] px-3 py-1 text-xs font-bold text-[#5A3E00] shadow-lg" style={{ animationDelay: ".1s" }}>
          ★ LEGEND
        </span>
      )}

      {hasArt ? (
        /* --- ARTE REAL --- */
        <div className={`relative overflow-hidden rounded-card shadow-soft ${legend ? "legend-frame foil foil-holo" : "foil"}`}>
          <div className="relative w-full" style={{ aspectRatio: "3/4" }}>
            <Image
              src={imageUrl}
              alt={name || "Figurinha"}
              fill
              sizes="(max-width: 480px) 90vw, 400px"
              className="object-cover"
              priority
            />
          </div>
        </div>
      ) : (
        /* --- FALLBACK: card com iniciais --- */
        <div className={`foil ${legend ? "foil-holo legend-frame" : ""} overflow-hidden rounded-card bg-white shadow-soft`}>
          <div className="flex items-center justify-between px-5 py-3" style={{ backgroundColor: hex(color) }}>
            <span className="font-sans text-base font-extrabold tracking-wide text-white">{companyName}</span>
            <span className="font-sans text-xl font-extrabold tracking-wider text-white/70">{padNum(number)}</span>
          </div>
          <div className="flex flex-col items-center px-5 pb-6 pt-6">
            <div className={legend ? "rounded-full glow-gold" : ""}>
              <StickerCircle name={name} imageUrl={null} color={color} size={circleSize} />
            </div>
            <p className="mt-4 text-center text-2xl font-extrabold text-ink">{name}</p>
            {role && <p className="text-center text-muted">{role}</p>}
            <span className="mt-3 inline-flex items-center gap-2 rounded-pill px-3 py-1 text-sm font-semibold"
              style={{ backgroundColor: tint(color, "1A"), color: hex(color) }}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: hex(color) }} />
              {companyName}
            </span>
            {department && <p className="mt-3 text-xs tracking-[0.25em] text-muted">{department.toUpperCase()}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
