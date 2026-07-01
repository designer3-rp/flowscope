export default function ProgressRing({ collected = 0, total = 0, size = 84 }) {
  const pct = total > 0 ? Math.round((collected / total) * 100) : 0;
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E7EAF3" strokeWidth="8" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#2F6BFF" strokeWidth="8" fill="none"
          strokeLinecap="round" strokeDasharray={`${dash} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <span className="text-2xl font-extrabold leading-none text-ink">{pct}%</span>
      </div>
    </div>
  );
}
