/* app.jsx — root: storage, state, import/export, embed mode */
const { useState: useS, useEffect: useE, useRef: useR, useCallback: useCB } = React;

const LS_WF = "n8nviz.v1.workflows";
const LS_CUR = "n8nviz.v1.current";

/* ---------- storage ---------- */
function loadWorkflows() {
  try {
    const raw = localStorage.getItem(LS_WF);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  // seed with samples on first run
  const seeded = (window.SAMPLE_WORKFLOWS || []).map((data, i) => ({
    id: "sample-" + i,
    name: data.name || "Workflow",
    data,
    createdAt: Date.now() - (i + 1) * 3600_000,
  }));
  try { localStorage.setItem(LS_WF, JSON.stringify(seeded)); } catch (e) {}
  return seeded;
}
function saveWorkflows(list) {
  try { localStorage.setItem(LS_WF, JSON.stringify(list)); } catch (e) {}
}
function uid() {
  return (crypto.randomUUID && crypto.randomUUID()) || "wf-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
}

/* ---------- import parsing ---------- */
function parseWorkflowJSON(text, fallbackName) {
  let json = JSON.parse(text);
  // some exports wrap as { workflow: {...} } or arrays
  if (Array.isArray(json)) json = json[0];
  if (json && json.workflow && json.workflow.nodes) json = json.workflow;
  if (!json || !Array.isArray(json.nodes)) {
    throw new Error("JSON inválido: não encontrei a lista de \"nodes\" de um workflow n8n.");
  }
  return {
    id: uid(),
    name: (json.name && String(json.name).trim()) || fallbackName || "Workflow importado",
    data: json,
    createdAt: Date.now(),
  };
}

function download(filename, text) {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
}

/* ===================== App ===================== */
function App() {
  const params = new URLSearchParams(location.search);
  const embed = params.has("embed") && params.get("embed") !== "0" && params.get("embed") !== "false";

  const [workflows, setWorkflows] = useS(loadWorkflows);
  const [currentId, setCurrentId] = useS(() => {
    const saved = localStorage.getItem(LS_CUR);
    const wfParam = params.get("wf");
    return wfParam || saved || null;
  });
  const [selected, setSelected] = useS(null); // selected node name
  const [drawer, setDrawer] = useS(false);
  const [toast, setToast] = useS(null);
  const [dragging, setDragging] = useS(false);
  const [isMobile, setIsMobile] = useS(() => window.matchMedia("(max-width: 760px)").matches);
  const fileRef = useR(null);
  const dragDepth = useR(0);

  // ensure currentId valid
  useE(() => {
    if (workflows.length === 0) { if (currentId) setCurrentId(null); return; }
    if (!currentId || !workflows.find((w) => w.id === currentId)) {
      setCurrentId(workflows[0].id);
    }
  }, [workflows]);

  useE(() => { if (currentId) localStorage.setItem(LS_CUR, currentId); }, [currentId]);
  useE(() => { saveWorkflows(workflows); }, [workflows]);

  // responsive
  useE(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const fn = (e) => setIsMobile(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);

  const current = workflows.find((w) => w.id === currentId) || null;

  const showToast = useCB((msg, type) => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast((t) => (t && t.id ? null : t)), 2600);
  }, []);

  // change workflow → clear selection
  useE(() => { setSelected(null); }, [currentId]);

  /* ---- import ---- */
  const openFilePicker = useCB(() => { if (fileRef.current) fileRef.current.click(); }, []);

  const handleFiles = useCB((fileList) => {
    const files = [...fileList].filter((f) => /\.json$/i.test(f.name) || f.type === "application/json" || f.type === "");
    if (!files.length) { showToast("Selecione um arquivo .json", "err"); return; }
    let added = [];
    let pending = files.length;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const wf = parseWorkflowJSON(reader.result, file.name.replace(/\.json$/i, ""));
          added.push(wf);
        } catch (err) {
          showToast(err.message || "Falha ao ler o arquivo", "err");
        }
        if (--pending === 0 && added.length) {
          setWorkflows((list) => [...added, ...list]);
          setCurrentId(added[added.length - 1].id);
          setDrawer(false);
          showToast(added.length === 1 ? "Workflow importado" : added.length + " workflows importados");
        }
      };
      reader.readAsText(file);
    });
  }, [showToast]);

  const onFileInput = (e) => { handleFiles(e.target.files); e.target.value = ""; };

  /* ---- export ---- */
  const exportWf = useCB((wf) => {
    const target = wf || current;
    if (!target) return;
    const safe = (target.name || "workflow").replace(/[^\w\-À-ÿ ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "workflow";
    download(safe + ".json", JSON.stringify(target.data, null, 2));
    if (navigator.clipboard) {
      navigator.clipboard.writeText(JSON.stringify(target.data, null, 2)).catch(() => {});
    }
    showToast("Exportado — baixado e copiado");
  }, [current, showToast]);

  /* ---- delete ---- */
  const deleteWf = useCB((wf) => {
    setWorkflows((list) => list.filter((w) => w.id !== wf.id));
    try { localStorage.removeItem("n8nviz.v1.view." + wf.id); } catch (e) {}
    showToast("Workflow removido");
  }, [showToast]);

  const selectWf = useCB((id) => { setCurrentId(id); setDrawer(false); }, []);

  /* ---- drag & drop on whole app ---- */
  const onDragEnter = (e) => { e.preventDefault(); dragDepth.current++; setDragging(true); };
  const onDragOver = (e) => { e.preventDefault(); };
  const onDragLeave = (e) => { e.preventDefault(); if (--dragDepth.current <= 0) { dragDepth.current = 0; setDragging(false); } };
  const onDrop = (e) => { e.preventDefault(); dragDepth.current = 0; setDragging(false); if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); };

  const selectedNode = current && selected
    ? (current.data.nodes || []).find((n) => n.name === selected)
    : null;

  return h("div", {
    className: "app" + (isMobile ? " is-mobile" : ""),
    onDragEnter, onDragOver, onDragLeave, onDrop,
  },
    h("input", { ref: fileRef, type: "file", accept: ".json,application/json", multiple: true, className: "hidden-input", onChange: onFileInput }),

    // bar (hidden in embed)
    !embed && (isMobile
      ? h(BottomBar, { workflow: current, drawerOpen: drawer, onOpenDrawer: () => setDrawer(true), onImport: openFilePicker, onExport: () => exportWf() })
      : h(TopBar, { workflow: current, onOpenDrawer: () => setDrawer(true), onImport: openFilePicker, onExport: () => exportWf() })
    ),

    h("div", { className: "stage" },
      current
        ? h(WorkflowCanvas, { key: current.id, workflow: current, selected, onSelect: setSelected, isMobile })
        : h(EmptyState, { onImport: openFilePicker, dragging }),

      // drop overlay (when dragging over a populated canvas)
      dragging && current && h("div", { className: "drop-overlay" }, h("div", { className: "msg" }, "Solte o .json para importar")),

      // embed badge
      embed && workflows.length > 0 && h(EmbedBadge, { workflows, currentId, onSelect: selectWf }),

      // detail panel
      selectedNode && h(NodeDetailPanel, { node: selectedNode, onClose: () => setSelected(null) })
    ),

    // workflows drawer
    !embed && drawer && h(WorkflowsDrawer, {
      workflows, currentId,
      onSelect: selectWf,
      onDelete: deleteWf,
      onExport: exportWf,
      onImport: openFilePicker,
      onClose: () => setDrawer(false),
    }),

    h(Toast, { toast })
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(h(App));
