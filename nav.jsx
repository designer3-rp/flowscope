/* nav.jsx — top/bottom bar, workflows drawer, empty state, embed badge, toast */
const { useState: useStateN, useRef: useRefN } = React;

/* ---------- Brand ---------- */
function Brand({ onClick }) {
  return h("div", { className: "brand", onClick, style: onClick ? { cursor: "pointer" } : null },
    h("img", { src: "logo.svg", width: 30, height: 30, alt: "Flowscope", className: "brand-logo" }),
    h("div", { className: "brand-name" }, "Flowscope", h("small", null, "n8n viewer"))
  );
}

/* ---------- Top bar (desktop) ---------- */
function TopBar({ workflow, onOpenDrawer, onImport, onExport }) {
  const meta = workflow ? getNodeMeta(((workflow.data.nodes || [])[0] || {}).type) : null;
  const nodeCount = (workflow && (workflow.data.nodes || []).filter(n => !/stickynote$/i.test(String(n.type || ""))).length) || 0;
  return h("header", { className: "bar" },
    h(Brand, null),
    h("div", { className: "bar-center" },
      workflow && h("button", { className: "wf-pill", onClick: onOpenDrawer },
        h("span", { className: "dot", style: { background: meta ? meta.color : "var(--cat-trigger)" } }),
        h("span", { className: "nm" }, workflow.name),
        h("span", { className: "ct" }, nodeCount + " nós"),
        h(Icons.chevron, { size: 15, className: "chev" })
      )
    ),
    h("div", { className: "bar-actions" },
      h("button", { className: "btn", onClick: onOpenDrawer }, h(Icons.list, { size: 17 }), "Workflows"),
      h("button", { className: "btn", onClick: onExport, disabled: !workflow, style: !workflow ? { opacity: .5, pointerEvents: "none" } : null }, h(Icons.download, { size: 17 }), "Exportar"),
      h("button", { className: "btn primary", onClick: onImport }, h(Icons.import, { size: 17 }), "Importar")
    )
  );
}

/* ---------- Bottom bar (mobile) ---------- */
function BottomBar({ workflow, drawerOpen, onOpenDrawer, onImport, onExport }) {
  return h("nav", { className: "bar" },
    h("button", { className: "navbtn" + (drawerOpen ? " active" : ""), onClick: onOpenDrawer },
      h(Icons.list, { size: 22 }), h("span", { className: "lab" }, "Workflows")),
    h("button", { className: "navbtn", onClick: onExport, disabled: !workflow, style: !workflow ? { opacity: .4 } : null },
      h(Icons.download, { size: 22 }), h("span", { className: "lab" }, "Exportar")),
    h("button", { className: "navbtn cta", onClick: onImport },
      h(Icons.import, { size: 22 }), h("span", { className: "lab" }, "Importar"))
  );
}

/* ---------- Workflows drawer ---------- */
function WorkflowsDrawer({ workflows, currentId, onSelect, onDelete, onExport, onImport, onClose, onBackup, onRestore }) {
  return h(React.Fragment, null,
    h("div", { className: "drawer-scrim", onClick: onClose }),
    h("aside", { className: "drawer" },
      h("div", { className: "drawer-head" },
        h("h2", null, "Workflows", h("span", { className: "count" }, workflows.length)),
        h("button", { className: "iconbtn", onClick: onClose }, h(Icons.close, { size: 17 }))
      ),
      h("div", { className: "drawer-import" },
        h("button", { className: "btn primary", onClick: onImport }, h(Icons.import, { size: 17 }), "Importar workflow (.json)")
      ),
      h("div", { className: "drawer-backup" },
        h("button", { className: "btn ghost sm", onClick: onBackup }, h(Icons.save, { size: 15 }), "Backup"),
        h("button", { className: "btn ghost sm", onClick: onRestore }, h(Icons.restore, { size: 15 }), "Restaurar")
      ),
      h("div", { className: "drawer-list" },
        workflows.length === 0
          ? h("div", { className: "drawer-empty" }, "Nenhum workflow ainda.", h("br"), "Importe um arquivo .json do n8n para começar.")
          : workflows.map(wf => {
              const active = wf.id === currentId;
              const n = (wf.data.nodes || []).filter(nd => !/stickynote$/i.test(String(nd.type || ""))).length;
              return h("div", { key: wf.id, className: "wf-row" + (active ? " active" : ""), onClick: () => onSelect(wf.id) },
                h("div", { className: "wf-ico" }, h(Icons.flow, { size: 19 })),
                h("div", { className: "wf-meta" },
                  h("div", { className: "wf-nm" }, wf.name),
                  h("div", { className: "wf-sub" }, n + " nó" + (n === 1 ? "" : "s") + " · " + relTime(wf.createdAt))
                ),
                h("div", { className: "wf-acts" },
                  h("button", { className: "iconbtn", title: "Exportar", onClick: e => { e.stopPropagation(); onExport(wf); } }, h(Icons.download, { size: 15 })),
                  h("button", { className: "iconbtn danger", title: "Remover", onClick: e => { e.stopPropagation(); onDelete(wf); } }, h(Icons.trash, { size: 15 }))
                )
              );
            })
      )
    )
  );
}

/* ---------- Empty state ---------- */
function EmptyState({ onImport, dragging }) {
  return h("div", { className: "empty" },
    h("div", { className: "empty-card" + (dragging ? " drag" : "") },
      h("div", { className: "empty-ico" }, h(Icons.flow, { size: 30 })),
      h("h2", null, dragging ? "Solte para importar" : "Importe um workflow"),
      h("p", null, "Arraste um arquivo ", h("b", null, ".json"), " exportado do n8n para qualquer lugar desta tela — ou use o botão abaixo. Ele aparecerá como um diagrama navegável."),
      h("button", { className: "btn primary", onClick: onImport }, h(Icons.import, { size: 17 }), "Selecionar arquivo .json")
    )
  );
}

/* ---------- Embed badge ---------- */
function EmbedBadge({ workflows, currentId, onSelect }) {
  const [open, setOpen] = useStateN(false);
  return h("div", { className: "embed-badge" },
    h("button", { className: "eb-btn", onClick: () => setOpen(o => !o) },
      h("img", { src: "logo.svg", width: 24, height: 24, alt: "Flowscope", style: { borderRadius: 6 } }),
      "Flowscope",
      h(Icons.chevron, { size: 14, style: { transform: open ? "rotate(180deg)" : "none", transition: "transform .15s", color: "var(--text-3)" } })
    ),
    open && h(React.Fragment, null,
      h("div", { style: { position: "fixed", inset: 0, zIndex: 1 }, onClick: () => setOpen(false) }),
      h("div", { className: "embed-pop", style: { position: "relative", zIndex: 2 } },
        h("div", { className: "ep-head" }, "Workflows"),
        h("div", { className: "ep-list" },
          workflows.map(wf =>
            h("div", { key: wf.id, className: "wf-row" + (wf.id === currentId ? " active" : ""), onClick: () => { onSelect(wf.id); setOpen(false); } },
              h("div", { className: "wf-ico" }, h(Icons.flow, { size: 17 })),
              h("div", { className: "wf-meta" }, h("div", { className: "wf-nm" }, wf.name), h("div", { className: "wf-sub" }, (wf.data.nodes || []).length + " nós"))
            )
          )
        ),
        h("div", { className: "ep-foot" },
          h("a", { href: location.pathname, target: "_top" }, h(Icons.external, { size: 15 }), "Abrir versão completa")
        )
      )
    )
  );
}

/* ---------- Toast ---------- */
function Toast({ toast }) {
  if (!toast) return null;
  return h("div", { className: "toast-wrap" },
    h("div", { className: "toast" + (toast.type === "err" ? " err" : "") },
      h("span", { className: "tdot" }, toast.type === "err" ? h(Icons.close, { size: 15 }) : h(Icons.check, { size: 15 })),
      toast.msg
    )
  );
}

/* ---------- helpers ---------- */
function relTime(ts) {
  if (!ts) return "agora";
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return "agora há pouco";
  const m = Math.floor(s / 60); if (m < 60) return `há ${m} min`;
  const hr = Math.floor(m / 60); if (hr < 24) return `há ${hr} h`;
  const d = Math.floor(hr / 24); if (d < 30) return `há ${d} dia${d === 1 ? "" : "s"}`;
  return new Date(ts).toLocaleDateString("pt-BR");
}

Object.assign(window, { TopBar, BottomBar, WorkflowsDrawer, EmptyState, EmbedBadge, Toast, Brand, relTime });
