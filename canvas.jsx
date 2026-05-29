/* canvas.jsx — navigable workflow canvas + node detail panel */
const { useState, useRef, useEffect, useMemo, useCallback } = React;

const NODE_W = 210;
const NODE_H = 64;
const PAD = 120;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---- build geometry from a workflow ---- */
function buildGraph(wf) {
  const nodes = (wf.nodes || []).map((n, i) => ({
    ...n,
    _i: i,
    x: Array.isArray(n.position) ? n.position[0] : (n.x || 0),
    y: Array.isArray(n.position) ? n.position[1] : (n.y || 0),
  }));
  const byName = {};
  nodes.forEach((n) => { byName[n.name] = n; });

  const conn = wf.connections || {};
  const edges = [];
  const inputCount = {};
  const outputCount = {};

  Object.keys(conn).forEach((srcName) => {
    const mains = (conn[srcName] && conn[srcName].main) || [];
    outputCount[srcName] = Math.max(outputCount[srcName] || 1, mains.length || 1);
    mains.forEach((group, oi) => {
      (group || []).forEach((c) => {
        if (!c || !byName[c.node]) return;
        const ii = c.index || 0;
        inputCount[c.node] = Math.max(inputCount[c.node] || 1, ii + 1);
        edges.push({ from: srcName, to: c.node, oi, ii });
      });
    });
  });

  // normalize origin
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  nodes.forEach((n) => {
    minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + NODE_W); maxY = Math.max(maxY, n.y + NODE_H);
  });
  if (!nodes.length) { minX = minY = 0; maxX = maxY = 400; }
  const ox = minX - PAD, oy = minY - PAD;
  nodes.forEach((n) => { n.nx = n.x - ox; n.ny = n.y - oy; });

  const worldW = (maxX - ox) + PAD;
  const worldH = (maxY - oy) + PAD;

  // edge endpoints
  edges.forEach((e) => {
    const s = byName[e.from], t = byName[e.to];
    const oc = outputCount[e.from] || 1;
    const ic = inputCount[e.to] || 1;
    e.sx = s.nx + NODE_W;
    e.sy = s.ny + (NODE_H * (e.oi + 1)) / (oc + 1);
    e.tx = t.nx;
    e.ty = t.ny + (NODE_H * (e.ii + 1)) / (ic + 1);
    e.label = outputLabel(s, e.oi, oc);
  });

  return { nodes, byName, edges, inputCount, outputCount, worldW, worldH };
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
  const graph = useMemo(() => buildGraph(workflow.data), [workflow]);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const pointers = useRef(new Map());
  const panState = useRef(null);
  const movedRef = useRef(0);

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

  // load saved view or fit on workflow change
  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(viewKey)); } catch (e) {}
    if (saved && typeof saved.k === "number") setView(saved);
    else fitView();
    // eslint-disable-next-line
  }, [workflow.id]);

  // persist view (debounced via rAF)
  useEffect(() => {
    const id = setTimeout(() => {
      try { localStorage.setItem(viewKey, JSON.stringify(view)); } catch (e) {}
    }, 200);
    return () => clearTimeout(id);
  }, [view, viewKey]);

  const zoomAt = useCallback((cx, cy, factor) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setView((v) => {
      const k2 = clamp(v.k * factor, 0.15, 2.6);
      const px = cx - rect.left, py = cy - rect.top;
      const wx = (px - v.x) / v.k, wy = (py - v.y) / v.k;
      return { k: k2, x: px - wx * k2, y: py - wy * k2 };
    });
  }, []);

  // wheel zoom (non-passive)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomAt(e.clientX, e.clientY, factor);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const onPointerDown = (e) => {
    const onNode = e.target.closest && e.target.closest(".node");
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (onNode) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    movedRef.current = 0;
    if (pointers.current.size === 1) {
      panState.current = { startX: e.clientX, startY: e.clientY, vx: viewRef.current.x, vy: viewRef.current.y };
      setPanning(true);
    }
  };

  const pinchRef = useRef(null);
  const [panning, setPanning] = useState(false);

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      if (pinchRef.current) {
        const factor = dist / pinchRef.current.dist;
        zoomAt(mid.x, mid.y, factor);
      }
      pinchRef.current = { dist, mid };
      panState.current = null;
      return;
    }

    if (panState.current) {
      const dx = e.clientX - panState.current.startX;
      const dy = e.clientY - panState.current.startY;
      movedRef.current = Math.max(movedRef.current, Math.abs(dx) + Math.abs(dy));
      setView((v) => ({ ...v, x: panState.current.vx + dx, y: panState.current.vy + dy }));
    }
  };

  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchRef.current = null;
    if (pointers.current.size === 0) {
      // background click → deselect
      if (panState.current && movedRef.current < 5) onSelect(null);
      panState.current = null;
      setPanning(false);
    }
  };

  const neighbors = useMemo(() => {
    if (!selected) return null;
    const set = new Set([selected]);
    graph.edges.forEach((e) => {
      if (e.from === selected) set.add(e.to);
      if (e.to === selected) set.add(e.from);
    });
    return set;
  }, [selected, graph]);

  return h("div", {
    ref: containerRef,
    className: "viewport" + (panning ? " panning" : ""),
    onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp,
  },
    h("div", { className: "world", style: { transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` } },
      // edges
      h("svg", { className: "edges", width: graph.worldW, height: graph.worldH },
        h("defs", null,
          h("marker", { id: "arrow", markerWidth: 9, markerHeight: 9, refX: 7, refY: 4.5, orient: "auto" },
            h("path", { d: "M1 1 L8 4.5 L1 8", fill: "none", stroke: "var(--edge)", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" })),
          h("marker", { id: "arrowA", markerWidth: 9, markerHeight: 9, refX: 7, refY: 4.5, orient: "auto" },
            h("path", { d: "M1 1 L8 4.5 L1 8", fill: "none", stroke: "var(--edge-active)", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }))
        ),
        graph.edges.map((e, i) => {
          const active = selected && (e.from === selected || e.to === selected);
          const dim = selected && !active;
          return h("path", {
            key: i, d: edgePath(e),
            className: "edge-path" + (active ? " active" : "") + (dim ? " edge-dim" : ""),
            markerEnd: active ? "url(#arrowA)" : "url(#arrow)",
          });
        }),
        graph.edges.filter((e) => e.label).map((e, i) => {
          const mx = (e.sx + e.tx) / 2, my = (e.sy + e.ty) / 2 - 7;
          const active = selected && (e.from === selected || e.to === selected);
          const dim = selected && !active;
          return h("text", { key: "l" + i, x: mx, y: my, textAnchor: "middle", className: "edge-label", opacity: dim ? 0.35 : 1 }, e.label);
        })
      ),
      // nodes
      graph.nodes.map((n) => {
        const meta = getNodeMeta(n.type);
        const oc = graph.outputCount[n.name] || 1;
        const ic = graph.inputCount[n.name] || 1;
        const isSel = selected === n.name;
        const dim = neighbors && !neighbors.has(n.name);
        const isTrigger = meta.category === "trigger";
        return h("div", {
          key: n.id || n.name,
          className: "node" + (isSel ? " selected" : "") + (dim ? " dim" : ""),
          style: { left: n.nx, top: n.ny, height: NODE_H },
          onClick: (ev) => { ev.stopPropagation(); onSelect(n.name); },
        },
          isTrigger && h("span", { className: "node-tag", style: { background: meta.color } }, "Gatilho"),
          h("div", { className: "node-ico", style: { background: meta.color } }, h(NodeIcon, { name: meta.icon, size: 21 })),
          h("div", { className: "node-body" },
            h("div", { className: "node-name", title: n.name }, n.name),
            h("div", { className: "node-type" }, meta.shortType)
          ),
          // input handle(s)
          ic > 0 && Array.from({ length: ic }).map((_, ii) =>
            h("span", { key: "in" + ii, className: "handle in", style: { left: 0, top: (NODE_H * (ii + 1)) / (ic + 1) } })),
          // output handle(s)
          Array.from({ length: oc }).map((_, oi) =>
            h("span", { key: "out" + oi, className: "handle out", style: { left: NODE_W, top: (NODE_H * (oi + 1)) / (oc + 1) } }))
        );
      })
    ),
    // zoom controls
    h("div", { className: "zoombar" },
      h("button", { title: "Aproximar", onClick: () => { const el = containerRef.current; zoomAt(el.getBoundingClientRect().left + el.clientWidth / 2, el.getBoundingClientRect().top + el.clientHeight / 2, 1.2); } }, h(Icons.plus, { size: 18 })),
      h("div", { className: "zoom-pct", style: { display: "grid", placeItems: "center" } }, Math.round(view.k * 100) + "%"),
      h("button", { title: "Afastar", onClick: () => { const el = containerRef.current; zoomAt(el.getBoundingClientRect().left + el.clientWidth / 2, el.getBoundingClientRect().top + el.clientHeight / 2, 1 / 1.2); } }, h(Icons.minus, { size: 18 })),
      h("button", { title: "Ajustar à tela", onClick: () => fitView() }, h(Icons.fit, { size: 17 }))
    )
  );
}

/* ===================== Node detail panel ===================== */
function NodeDetailPanel({ node, onClose }) {
  const [tab, setTab] = useState("resumo");
  useEffect(() => { setTab("resumo"); }, [node]);
  if (!node) return null;
  const meta = getNodeMeta(node.type);
  const params = node.parameters || {};
  const keys = Object.keys(params);

  return h(React.Fragment, null,
    h("div", { className: "panel-scrim", onClick: onClose }),
    h("div", { className: "detail", onClick: (e) => e.stopPropagation() },
      h("div", { className: "detail-head" },
        h("div", { className: "node-ico", style: { background: meta.color } }, h(NodeIcon, { name: meta.icon, size: 23 })),
        h("div", { className: "detail-title" },
          h("div", { className: "nm" }, node.name),
          h("div", { className: "ty" }, node.type)
        ),
        h("button", { className: "detail-close", onClick: onClose }, h(Icons.close, { size: 17 }))
      ),
      h("div", { className: "seg" },
        h("button", { className: tab === "resumo" ? "on" : "", onClick: () => setTab("resumo") }, "Parâmetros"),
        h("button", { className: tab === "json" ? "on" : "", onClick: () => setTab("json") }, "JSON")
      ),
      h("div", { className: "detail-body" },
        tab === "resumo"
          ? (keys.length === 0
              ? h("div", { className: "params-empty" }, "Este nó não tem parâmetros.")
              : keys.map((k) => h("div", { className: "kv", key: k },
                  h("div", { className: "k" }, k),
                  renderValue(params[k])
                )))
          : h("pre", { className: "json-pre" }, JSON.stringify(node, null, 2)),
        tab === "resumo" && h("div", { className: "meta-row" },
          h("span", { className: "chip" }, meta.label),
          node.typeVersion != null && h("span", { className: "chip" }, "v" + node.typeVersion),
          h("span", { className: "chip" }, keys.length + " parâmetro" + (keys.length === 1 ? "" : "s"))
        )
      )
    )
  );
}

function renderValue(val) {
  if (val == null) return h("div", { className: "v empty" }, "—");
  if (typeof val === "boolean") return h("div", { className: "v mono" }, val ? "true" : "false");
  if (typeof val === "number") return h("div", { className: "v mono" }, String(val));
  if (typeof val === "string") return h("div", { className: "v" + (val.includes("{{") || val.includes("\n") ? " mono" : "") }, val || "—");
  return h("div", { className: "v mono" }, JSON.stringify(val, null, 2));
}

Object.assign(window, { WorkflowCanvas, NodeDetailPanel, buildGraph });
