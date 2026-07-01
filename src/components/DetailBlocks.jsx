export default function DetailBlocks({ role_description, personal_message, cover = false }) {
  return (
    <div className="space-y-3">
      {role_description && (
        <div className="card3d p-5">
          {!cover && <p className="mb-2 text-xs font-extrabold tracking-[0.18em] text-muted">💼 O QUE EU FAÇO</p>}
          <p className="text-ink">{role_description}</p>
        </div>
      )}
      {personal_message && (
        <div className="card3d p-5">
          {!cover && <p className="mb-2 text-xs font-extrabold tracking-[0.18em] text-muted">✨ NO MEU TEMPO LIVRE...</p>}
          <p className="text-ink">{personal_message}</p>
        </div>
      )}
    </div>
  );
}
