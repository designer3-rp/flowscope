import Image from "next/image";
import { initials, tint } from "@/lib/ui";

export default function StickerCircle({ name, imageUrl, color = "#CC2820", size = 120 }) {
  const hasPhoto = typeof imageUrl === "string" && imageUrl.startsWith("http");
  return (
    <div
      className="relative grid place-items-center overflow-hidden rounded-full"
      style={{
        width: size,
        height: size,
        border: `2px solid ${color}`,
        backgroundColor: tint(color, "1A"),
      }}
    >
      {hasPhoto ? (
        <Image src={imageUrl} alt={name || ""} fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <span className="font-extrabold" style={{ color, fontSize: size * 0.3 }}>
          {initials(name)}
        </span>
      )}
    </div>
  );
}
