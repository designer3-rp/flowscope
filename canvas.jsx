/* canvas.jsx — navigable workflow canvas + node detail panel */
const { useState, useRef, useEffect, useMemo, useCallback } = React;

const NODE_W = 100;
const NODE_H = 100;
const PAD = 120;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---- helpers ---- */
function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

/* ---- syntax highlighter (no deps) ---- */
const GRAMMARS = {
  json: [
    ["tok-key",     /"(?:\\.|[^"\\])*"(?=\s*:)/],
    ["tok-str",     /"(?:\\.|[^"\\])*"/],
    ["tok-num",     /-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/],
    ["tok-bool",    /\btrue\b|\bfalse\b|\bnull\b/],
    ["tok-punct",   /[{}\[\],:]/],
  ],
  js: [
    ["tok-comment", /\/\/[^\n]*|\/\*[\s\S]*?\*\//],
    ["tok-str",     /`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/],
    ["tok-expr",    /\{\{[\s\S]*?\}\}/],
    ["tok-num",     /\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/],
    ["tok-kw",      /\b(?:const|let|var|function|return|if|else|for|while|of|in|new|await|async|class|try|catch|finally|throw|typeof|switch|case|break|continue|default|export|import|from|this|null|undefined|true|false)\b/],
    ["tok-fn",      /\b[A-Za-z_$][\w$]*(?=\s*\()/],
  ],
  py: [
    ["tok-comment", /#[^\n]*/],
    ["tok-str",     /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/],
    ["tok-num",     /\b\d+(?:\.\d+)?\b/],
    ["tok-kw",      /\b(?:def|return|if|elif|else|for|while|in|not|and|or|import|from|as|class|try|except|finally|raise|with|lambda|None|True|False|pass|break|continue|global|yield)\b/],
    ["tok-fn",      /\b[A-Za-z_][\w]*(?=\s*\()/],
  ],
};

function highlight(code, lang) {
  const rules = GRAMMARS[lang];
  if (!rules || !rules.length) return escapeHtml(code);
  const master = new RegExp(rules.map(([, re]) => "(" + re.source + ")").join("|"), "g");
  let out = "", last = 0, m;
  while ((m = master.exec(code)) !== null) {
    out += escapeHtml(code.slice(last, m.index));
    let gi = 1;
    for (; gi <= rules.length; gi++) if (m[gi] != null) break;
    const cls = rules[gi - 1] ? rules[gi - 1][0] : "";
    out += '<span class="' + cls + '">' + escapeHtml(m[0]) + "</span>";
    last = m.index + m[0].length;
    if (m[0].length === 0) master.lastIndex++;
  }
  return out + escapeHtml(code.slice(last));
}

/* ---- mini markdown renderer ---- */
function mdToHtml(raw) {
  if (!raw) return "";
  let s = escapeHtml(raw);
  s = s.replace(/^### (.+)$/gm, "<h5>$1</h5>");
  s = s.replace(/^## (.+)$/gm, "<h4>$1</h4>");
  s = s.replace(/^# (.+)$/gm, "<h3>$1</h3>");
  s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
  s = s.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  s = s.replace(/^[*-] (.+)$/gm, "<li>$1</li>");
  return "<p>" + s.replace(/\n\n/g, "</p><p>").replace(/\n/g, "<br>") + "</p>";
}

/* ---- code block component ---- */
function CodeBlock({ code, lang }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    try {
      navigator.clipboard.writeText(code).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      });
    } catch (e) {}
  };
  return h("div", { className: "code-block" },
    h("div", { className: "code-head" },
      h("span", { className: "code-lang" }, lang === "js" ? "JavaScript" : lang === "py" ? "Python" : "JSON"),
      h("button", { className: "code-copy", onClick: copy },
        h(copied ? Icons.check : Icons.copy, { size: 13 }),
        copied ? "Copiado" : "Copiar"
      )
    ),
    h("pre", { className: "code-pre" },
      h("code", { dangerouslySetInnerHTML: { __html: highlight(code, lang) } })
    )
  );
}

/* ---- param tree components ---- */
function ParamRow({ k, val, depth }) {
  const [open, setOpen] = useState(false);
  const indent = depth > 0 ? { marginLeft: depth * 14 } : {};

  if (k === "jsCode" || k === "functionCode" || k === "pythonCode") {
    const lang = k === "pythonCode" ? "Python" : "JavaScript";
    return h("div", { className: "param-row", style: indent },
      h("div", { className: "k" }, k),
      h("div", { className: "v code-hint" }, "→ ver aba ", h("em", null, lang))
    );
  }
  if (val === null || val === undefined) {
    return h("div", { className: "param-row", style: indent },
      h("div", { className: "k" }, k),
      h("div", { className: "v empty" }, "—")
    );
  }
  if (typeof val === "boolean") {
    return h("div", { className: "param-row", style: indent },
      h("div", { className: "k" }, k),
      h("div", { className: "tok-bool mono" }, String(val))
    );
  }
  if (typeof val === "number") {
    return h("div", { className: "param-row", style: indent },
      h("div", { className: "k" }, k),
      h("div", { className: "tok-num mono" }, String(val))
    );
  }
  if (typeof val === "string") {
    const isExpr = val.includes("{{");
    const isLong = val.length > 120 || val.includes("\n");
    if (isExpr) {
      return h("div", { className: "param-row", style: indent },
        h("div", { className: "k" }, k),
        h("div", { className: "v expr" }, val)
      );
    }
    if (isLong) {
      return h("div", { className: "param-row", style: indent },
        h("div", { className: "k" }, k),
        h("button", { className: "param-toggle" + (open ? " open" : ""), onClick: () => setOpen(o => !o) },
          h(Icons.chevron, { size: 14, className: "chev" }),
          open ? "recolher" : val.slice(0, 60) + "…"
        ),
        open && h("div", { className: "v mono", style: { marginTop: 4, whiteSpace: "pre-wrap" } }, val)
      );
    }
    return h("div", { className: "param-row", style: indent },
      h("div", { className: "k" }, k),
      h("div", { className: "v" }, val || "—")
    );
  }
  if (Array.isArray(val)) {
    return h("div", { className: "param-row", style: indent },
      h("button", { className: "param-toggle" + (open ? " open" : ""), onClick: () => setOpen(o => !o) },
        h(Icons.chevron, { size: 14, className: "chev" }),
        h("span", { className: "k" }, k),
        h("span", { className: "type-badge" }, "array[" + val.length + "]")
      ),
      open && h("div", { className: "param-children" },
        val.map((item, i) => h(ParamRow, { key: i, k: String(i), val: item, depth: depth + 1 }))
      )
    );
  }
  if (val !== null && typeof val === "object") {
    const keys = Object.keys(val);
    return h("div", { className: "param-row", style: indent },
      h("button", { className: "param-toggle" + (open ? " open" : ""), onClick: () => setOpen(o => !o) },
        h(Icons.chevron, { size: 14, className: "chev" }),
        h("span", { className: "k" }, k),
        h("span", { className: "type-badge" }, "object{" + keys.length + "}")
      ),
      open && h("div", { className: "param-children" },
        keys.map(sk => h(ParamRow, { key: sk, k: sk, val: val[sk], depth: depth + 1 }))
      )
    );
  }
  return h("div", { className: "param-row", style: indent },
    h("div", { className: "k" }, k),
    h("div", { className: "v mono" }, JSON.stringify(val))
  );
}

function ParamTree({ params }) {
  const keys = Object.keys(params || {});
  if (!keys.length) return h("div", { className: "params-empty" }, "Este nó não tem parâmetros.");
  return h("div", { className: "param-tree" },
    keys.map(k => h(ParamRow, { key: k, k, val: params[k], depth: 0 }))
  );
}

/* ---- build geometry from a workflow ---- */
function buildGraph(wf, posOverride) {
  const ov = posOverride || {};
  const isSticky = (n) => /stickynote$/i.test(String(n.type || ""));
  const allNodes = wf.nodes || [];
  const rawNodes = allNodes.filter(n => !isSticky(n));
  const rawSticky = allNodes.filter(n => isSticky(n));

  const nodes = rawNodes.map((n, i) => {
    const base = Array.isArray(ov[n.name]) ? ov[n.name]
      : (Array.isArray(n.position) ? n.position : [n.x || 0, n.y || 0]);
    return { ...n, _i: i, x: base[0], y: base[1] };
  });

  const byName = {};
  nodes.forEach(n => { byName[n.name] = n; });

  const conn = wf.connections || {};
  const edges = [];
  const inputCount = {};
  const outputCount = {};

  Object.keys(conn).forEach(srcName => {
    const mains = (conn[srcName] && conn[srcName].main) || [];
    outputCount[srcName] = Math.max(outputCount[srcName] || 1, mains.length || 1);
    mains.forEach((group, oi) => {
      (group || []).forEach(c => {
        if (!c || !byName[c.node]) return;
        const ii = c.index || 0;
        inputCount[c.node] = Math.max(inputCount[c.node] || 1, ii + 1);
        edges.push({ from: srcName, to: c.node, oi, ii });
      });
    });
  });

  // normalize origin
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  nodes.forEach(n => {
    minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + NODE_W); maxY = Math.max(maxY, n.y + NODE_H);
  });
  if (!nodes.length) { minX = minY = 0; maxX = maxY = 400; }

  // include sticky positions in world bounds
  rawSticky.forEach(s => {
    const sp = Array.isArray(s.position) ? s.position : [s.x || 0, s.y || 0];
    minX = Math.min(minX, sp[0]); minY = Math.min(minY, sp[1]);
    maxX = Math.max(maxX, sp[0] + 30); maxY = Math.max(maxY, sp[1] + 30);
  });

  const ox = minX - PAD, oy = minY - PAD;
  nodes.forEach(n => { n.nx = n.x - ox; n.ny = n.y - oy; });

  const worldW = Math.max(400, (maxX - ox) + PAD);
  const worldH = Math.max(300, (maxY - oy) + PAD);

  edges.forEach(e => {
    const s = byName[e.from], t = byName[e.to];
    if (!s || !t) return;
    const oc = outputCount[e.from] || 1;
    const ic = inputCount[e.to] || 1;
    e.sx = s.nx + NODE_W; e.sy = s.ny + (NODE_H * (e.oi + 1)) / (oc + 1);
    e.tx = t.nx;           e.ty = t.ny + (NODE_H * (e.ii + 1)) / (ic + 1);
    e.label = outputLabel(s, e.oi, oc);
  });

  const stickies = rawSticky.map((s, i) => ({
    id: s.id || ("sticky-" + i),
    content: (s.parameters && s.parameters.content) || "",
    color: (s.parameters && s.parameters.color) || 1,
    nx: (Array.isArray(s.position) ? s.position[0] : (s.x || 0)) - ox,
    ny: (Array.isArray(s.position) ? s.position[1] : (s.y || 0)) - oy,
  }));

  return { nodes, stickies, byName, edges, inputCount, outputCount, worldW, worldH };
}

function outputLabel(node, oi, count) {
  const t = String(node.type || "").toLowerCase();
  if (/\.if$|nodes-base\.if/.test(t) || t.endsWith(".if")) return oi === 0 ? "verdadeiro" : "falso";
  if (/filter/.test(t)) return oi === 0 ? "mantidos" : "descartados";
  if (count > 1) return "saída " + oi;
  return null;
}

function edgePath(e) {
  const dx = Math.max(45, Math.abs(e.tx - e.sx) * 0.5);
  return `M ${e.sx} ${e.sy} C ${e.sx + dx} ${e.sy}, ${e.tx - dx} ${e.ty}, ${e.tx} ${e.ty}`;
}

/* ===================== Canvas ===================== */
function WorkflowCanvas({ workflow, selected, onSelect, isMobile }) {
  const containerRef = useRef(null);
  const posKey = "n8nviz.v1.pos." + workflow.id;
  const [posOverride, setPosOverride] = useState(() => {
    try { return JSON.parse(localStorage.getItem(posKey)) || {}; } catch (e) { return {}; }
  });
  const graph = useMemo(() => buildGraph(workflow.data, posOverride), [workflow, posOverride]);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const pointers = useRef(new Map());
  const panState = useRef(null);
  const movedRef = useRef(0);
  const pinchRef = useRef(null);
  const dragNode = useRef(null);
  const [panning, setPanning] = useState(false);
  const [isDraggingNode, setIsDraggingNode] = useState(false);
  const [openNote, setOpenNote] = useState(null);

  const viewKey = "n8nviz.v1.view." + workflow.id;

  const fitView = useCallback((animate) => {
    const el = containerRef.current;
    if (!el) return;
    const w = el.clientWidth, hgt = el.clientHeight;
    const m = isMobile ? 36 : 64;
    const k = clamp(Math.min((w - m * 2) / graph.worldW, (hgt - m * 2) / graph.worldH), 0.18, 1.4);
    const x = (w - graph.worldW * k) / 2;
    const y = (hgt - graph.worldH * k) / 2;
    setView({ x, y, k });
  }, [graph, isMobile]);

  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(viewKey)); } catch (e) {}
    if (saved && typeof saved.k === "number") setView(saved);
    else fitView();
  }, [workflow.id]);

  useEffect(() => {
    const id = setTimeout(() => {
      try { localStorage.setItem(viewKey, JSON.stringify(view)); } catch (e) {}
    }, 200);
    return () => clearTimeout(id);
  }, [view, viewKey]);

  // persist pos overrides
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        if (Object.keys(posOverride).length) localStorage.setItem(posKey, JSON.stringify(posOverride));
        else localStorage.removeItem(posKey);
      } catch (e) {}
    }, 200);
    return () => clearTimeout(id);
  }, [posOverride, posKey]);

  const zoomAt = useCallback((cx, cy, factor) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setView(v => {
      const k2 = clamp(v.k * factor, 0.15, 2.6);
      const px = cx - rect.left, py = cy - rect.top;
      const wx = (px - v.x) / v.k, wy = (py - v.y) / v.k;
      return { k: k2, x: px - wx * k2, y: py - wy * k2 };
    });
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 1 / 1.12);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const resetLayout = useCallback(() => {
    setPosOverride({});
    try { localStorage.removeItem(posKey); } catch (e) {}
    setTimeout(() => fitView(), 0);
  }, [posKey, fitView]);

  const onPointerDown = (e) => {
    const nodeEl = e.target.closest && e.target.closest(".node");
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (nodeEl) {
      const name = nodeEl.dataset.name;
      if (!name) return;
      const n = graph.nodes.find(nd => nd.name === name);
      const baseX = n ? n.x : 0;
      const baseY = n ? n.y : 0;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragNode.current = { name, startX: e.clientX, startY: e.clientY, baseX, baseY, moved: 0 };
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    movedRef.current = 0;
    if (pointers.current.size === 1) {
      panState.current = { startX: e.clientX, startY: e.clientY, vx: viewRef.current.x, vy: viewRef.current.y };
      setPanning(true);
    }
  };

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2) {
      if (dragNode.current) { dragNode.current = null; setIsDraggingNode(false); }
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      if (pinchRef.current) zoomAt(mid.x, mid.y, dist / pinchRef.current.dist);
      pinchRef.current = { dist, mid };
      panState.current = null;
      return;
    }

    if (dragNode.current) {
      const dn = dragNode.current;
      const dx = e.clientX - dn.startX;
      const dy = e.clientY - dn.startY;
      dn.moved = Math.max(dn.moved, Math.abs(dx) + Math.abs(dy));
      if (dn.moved > 3) {
        const k = viewRef.current.k;
        setPosOverride(o => ({ ...o, [dn.name]: [dn.baseX + dx / k, dn.baseY + dy / k] }));
        setIsDraggingNode(true);
      }
      return;
    }

    if (panState.current) {
      const dx = e.clientX - panState.current.startX;
      const dy = e.clientY - panState.current.startY;
      movedRef.current = Math.max(movedRef.current, Math.abs(dx) + Math.abs(dy));
      setView(v => ({ ...v, x: panState.current.vx + dx, y: panState.current.vy + dy }));
    }
  };

  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchRef.current = null;

    if (dragNode.current) {
      const dn = dragNode.current;
      dragNode.current = null;
      setIsDraggingNode(false);
      if (dn.moved < 5) onSelect(dn.name);
      return;
    }

    if (pointers.current.size === 0) {
      if (panState.current && movedRef.current < 5) { onSelect(null); setOpenNote(null); }
      panState.current = null;
      setPanning(false);
    }
  };

  const neighbors = useMemo(() => {
    if (!selected) return null;
    const set = new Set([selected]);
    graph.edges.forEach(e => {
      if (e.from === selected) set.add(e.to);
      if (e.to === selected) set.add(e.from);
    });
    return set;
  }, [selected, graph]);

  return h("div", {
    ref: containerRef,
    className: "viewport" + (panning ? " panning" : "") + (isDraggingNode ? " dragging-node" : ""),
    onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp,
  },
    h("div", { className: "world", style: { transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` } },
      // edges SVG
      h("svg", { className: "edges", width: graph.worldW, height: graph.worldH },
        h("defs", null,
          h("marker", { id: "arrow",  markerWidth: 9, markerHeight: 9, refX: 7, refY: 4.5, orient: "auto" },
            h("path", { d: "M1 1 L8 4.5 L1 8", fill: "none", stroke: "var(--edge)", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" })),
          h("marker", { id: "arrowA", markerWidth: 9, markerHeight: 9, refX: 7, refY: 4.5, orient: "auto" },
            h("path", { d: "M1 1 L8 4.5 L1 8", fill: "none", stroke: "var(--edge-active)", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }))
        ),
        graph.edges.map((e, i) => {
          const active = selected && (e.from === selected || e.to === selected);
          const dim = selected && !active;
          return h("path", { key: i, d: edgePath(e), className: "edge-path" + (active ? " active" : "") + (dim ? " edge-dim" : ""), markerEnd: active ? "url(#arrowA)" : "url(#arrow)" });
        }),
        graph.edges.filter(e => e.label).map((e, i) => {
          const active = selected && (e.from === selected || e.to === selected);
          const dim = selected && !active;
          return h("text", { key: "l" + i, x: (e.sx + e.tx) / 2, y: (e.sy + e.ty) / 2 - 7, textAnchor: "middle", className: "edge-label", opacity: dim ? 0.35 : 1 }, e.label);
        })
      ),
      // nodes
      graph.nodes.map(n => {
        const meta = getNodeMeta(n.type);
        const oc = graph.outputCount[n.name] || 1;
        const ic = graph.inputCount[n.name] || 1;
        const isSel = selected === n.name;
        const dim = neighbors && !neighbors.has(n.name);
        const isTrigger = meta.category === "trigger";
        const isDraggingThis = isDraggingNode && dragNode.current && dragNode.current.name === n.name;
        return h("div", {
          key: n.id || n.name,
          className: "node" + (isTrigger ? " trigger" : "") + (isSel ? " selected" : "") + (dim ? " dim" : "") + (isDraggingThis ? " dragging" : ""),
          style: { left: n.nx, top: n.ny },
          "data-name": n.name,
        },
          h("div", { className: "node-ico", style: { color: meta.color } },
            h(NodeIcon, { name: meta.icon, size: 38 })
          ),
          h("div", { className: "node-name", title: n.name }, n.name),
          // input handle — hide on triggers
          !isTrigger && ic > 0 && Array.from({ length: ic }).map((_, ii) =>
            h("span", { key: "in" + ii, className: "handle in", style: { left: 0, top: (NODE_H * (ii + 1)) / (ic + 1) } })
          ),
          // output handles
          Array.from({ length: oc }).map((_, oi) =>
            h("span", { key: "out" + oi, className: "handle out", style: { left: NODE_W, top: (NODE_H * (oi + 1)) / (oc + 1) } })
          )
        );
      }),
      // sticky note pins
      graph.stickies.map(s =>
        h("button", {
          key: s.id,
          className: "sticky-pin color-" + s.color,
          style: { left: s.nx, top: s.ny },
          title: "Observação",
          onClick: (e) => { e.stopPropagation(); setOpenNote(s); },
        }, h(Icons.note, { size: 16 }))
      )
    ),
    // sticky note popover (outside world, in viewport coords)
    openNote && h(React.Fragment, null,
      h("div", { className: "note-scrim", onClick: () => setOpenNote(null) }),
      h("div", { className: "note-pop color-" + openNote.color, onClick: e => e.stopPropagation() },
        h("div", { className: "note-pop-head" },
          h(Icons.note, { size: 15 }), "Observação",
          h("button", { className: "note-close", onClick: () => setOpenNote(null) }, h(Icons.close, { size: 15 }))
        ),
        h("div", { className: "note-body", dangerouslySetInnerHTML: { __html: mdToHtml(openNote.content) } })
      )
    ),
    // zoom controls
    h("div", { className: "zoombar" },
      h("button", { title: "Aproximar", onClick: () => { const el = containerRef.current; if (!el) return; const r = el.getBoundingClientRect(); zoomAt(r.left + el.clientWidth / 2, r.top + el.clientHeight / 2, 1.2); } }, h(Icons.plus, { size: 18 })),
      h("div", { className: "zoom-pct", style: { display: "grid", placeItems: "center" } }, Math.round(view.k * 100) + "%"),
      h("button", { title: "Afastar", onClick: () => { const el = containerRef.current; if (!el) return; const r = el.getBoundingClientRect(); zoomAt(r.left + el.clientWidth / 2, r.top + el.clientHeight / 2, 1 / 1.2); } }, h(Icons.minus, { size: 18 })),
      h("button", { title: "Ajustar à tela", onClick: () => fitView() }, h(Icons.fit, { size: 17 })),
      h("button", { title: "Restaurar layout", onClick: resetLayout }, h(Icons.layout, { size: 17 }))
    )
  );
}

/* ===================== Node detail panel ===================== */
function NodeDetailPanel({ node, onClose }) {
  const [tab, setTab] = useState("params");
  useEffect(() => { setTab("params"); }, [node]);
  if (!node) return null;
  const meta = getNodeMeta(node.type);
  const params = node.parameters || {};

  // detect code tabs
  const jsStr = (() => {
    const p = params;
    if (typeof p.jsCode === "string" && p.jsCode.trim()) return p.jsCode;
    if (typeof p.functionCode === "string" && p.functionCode.trim()) return p.functionCode;
    if (p.language === "javaScript" && typeof p.jsCode === "string") return p.jsCode;
    return null;
  })();
  const pyStr = (() => {
    const p = params;
    if (typeof p.pythonCode === "string" && p.pythonCode.trim()) return p.pythonCode;
    if (p.language === "python" && typeof p.pythonCode === "string") return p.pythonCode;
    return null;
  })();

  const tabs = [{ id: "params", label: "Parâmetros" }];
  if (jsStr) tabs.push({ id: "js", label: "JavaScript" });
  if (pyStr) tabs.push({ id: "py", label: "Python" });
  tabs.push({ id: "json", label: "JSON" });

  const paramCount = Object.keys(params).length;

  return h(React.Fragment, null,
    h("div", { className: "panel-scrim", onClick: onClose }),
    h("div", { className: "detail", onClick: e => e.stopPropagation() },
      h("div", { className: "detail-head" },
        h("div", { className: "node-ico-detail", style: { background: meta.color } },
          h(NodeIcon, { name: meta.icon, size: 23 })
        ),
        h("div", { className: "detail-title" },
          h("div", { className: "nm" }, node.name),
          h("div", { className: "ty" }, node.type)
        ),
        h("button", { className: "detail-close", onClick: onClose }, h(Icons.close, { size: 17 }))
      ),
      h("div", { className: "seg" },
        tabs.map(t => h("button", { key: t.id, className: tab === t.id ? "on" : "", onClick: () => setTab(t.id) }, t.label))
      ),
      h("div", { className: "detail-body" },
        tab === "params" && h(React.Fragment, null,
          h(ParamTree, { params }),
          h("div", { className: "meta-row" },
            h("span", { className: "chip" }, meta.label),
            node.typeVersion != null && h("span", { className: "chip" }, "v" + node.typeVersion),
            h("span", { className: "chip" }, paramCount + " parâmetro" + (paramCount === 1 ? "" : "s"))
          )
        ),
        tab === "js"   && jsStr && h(CodeBlock, { code: jsStr, lang: "js" }),
        tab === "py"   && pyStr && h(CodeBlock, { code: pyStr, lang: "py" }),
        tab === "json" && h(CodeBlock, { code: JSON.stringify(node, null, 2), lang: "json" })
      )
    )
  );
}

Object.assign(window, { WorkflowCanvas, NodeDetailPanel, buildGraph });
