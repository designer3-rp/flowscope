/* icons.jsx — node category mapping + UI icon set */
const { createElement: h } = React;

/* ---- tiny stroke-icon factory ---- */
function svg(paths, opts = {}) {
  return (props = {}) => h(
    "svg",
    {
      width: props.size || 20, height: props.size || 20, viewBox: "0 0 24 24",
      fill: opts.fill || "none",
      stroke: opts.fill ? "none" : "currentColor",
      strokeWidth: opts.sw || 2, strokeLinecap: "round", strokeLinejoin: "round",
      ...props
    },
    paths.map((d, i) => h("path", { key: i, d }))
  );
}

/* ---- UI icons ---- */
const Icons = {
  bolt: svg(["M13 2 4 14h7l-1 8 9-12h-7l1-8z"]),
  globe: svg(["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M3 12h18", "M12 3c2.5 2.5 2.5 15.5 0 18", "M12 3c-2.5 2.5-2.5 15.5 0 18"]),
  branch: svg(["M6 4v6", "M6 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4z", "M6 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M6 10c0 4 4 4 8 4M14 14c2 0 4 0 4-6"]),
  braces: svg(["M8 3c-2 0-3 1-3 3v2c0 1.5-.7 2.5-2 3 1.3.5 2 1.5 2 3v2c0 2 1 3 3 3", "M16 3c2 0 3 1 3 3v2c0 1.5.7 2.5 2 3-1.3.5-2 1.5-2 3v2c0 2-1 3-3 3"]),
  chat: svg(["M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-6.5A8 8 0 1 1 21 12z"]),
  database: svg(["M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3z", "M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6", "M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"]),
  dot: svg(["M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"]),
  clock: svg(["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 7v5l3 2"]),
  mail: svg(["M3 6h18v12H3z", "m3 7 9 6 9-6"]),
  webhook: svg(["M9 8a4 4 0 1 1 5.6 3.7", "M15 16a4 4 0 1 1-3.5-3.9", "M5 16a4 4 0 1 0 4-4", "M12 12l3 4M9 8 6.5 12"]),

  import: svg(["M12 3v12", "m7 10 5 5 5-5", "M5 21h14"]),
  download: svg(["M12 3v12", "m7 10 5 5 5-5", "M5 21h14"]),
  copy: svg(["M9 9h10v10H9z", "M5 15V5h10"]),
  list: svg(["M8 6h12M8 12h12M8 18h12", "M4 6h.01M4 12h.01M4 18h.01"]),
  trash: svg(["M4 7h16", "M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2", "M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"]),
  close: svg(["M6 6l12 12M18 6 6 18"]),
  chevron: svg(["m6 9 6 6 6-6"]),
  plus: svg(["M12 5v14M5 12h14"]),
  minus: svg(["M5 12h14"]),
  fit: svg(["M4 9V5a1 1 0 0 1 1-1h4", "M20 9V5a1 1 0 0 0-1-1h-4", "M4 15v4a1 1 0 0 0 1 1h4", "M20 15v4a1 1 0 0 1-1 1h-4"]),
  target: svg(["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "M12 11.5a.5.5 0 1 0 0 1 .5.5 0 0 0 0-1z"]),
  check: svg(["m5 13 4 4L19 7"]),
  flow: svg(["M5 6h6v4H5z", "M13 14h6v4h-6z", "M11 8h3a2 2 0 0 1 2 2v4"]),
  external: svg(["M14 4h6v6", "M20 4 10 14", "M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"]),
  search: svg(["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "m20 20-3.5-3.5"]),
  workflow: svg(["M4 5h5v4H4z", "M15 15h5v4h-5z", "M9 7h4a2 2 0 0 1 2 2v6"]),
  save:    svg(["M5 4h11l3 3v13H5z", "M8 4v5h7V4", "M8 20v-6h8v6"]),
  restore: svg(["M4 10a8 8 0 1 1 1 5", "M4 5v5h5"]),
  note:    svg(["M7 4h10a2 2 0 0 1 2 2v8l-5 5H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M14 19v-4a1 1 0 0 1 1-1h4"]),
  layout:  svg(["M4 5h16v14H4z", "M4 10h16", "M10 10v9"]),
};

/* ---- node category resolution ---- */
const CATEGORIES = {
  trigger: { color: "var(--cat-trigger)", icon: "bolt", label: "Gatilho" },
  http:    { color: "var(--cat-http)", icon: "globe", label: "HTTP" },
  logic:   { color: "var(--cat-logic)", icon: "branch", label: "Lógica" },
  data:    { color: "var(--cat-data)", icon: "braces", label: "Dados" },
  comms:   { color: "var(--cat-comms)", icon: "chat", label: "Comunicação" },
  store:   { color: "var(--cat-store)", icon: "database", label: "Armazenamento" },
  default: { color: "var(--cat-default)", icon: "dot", label: "Nó" },
};

const TYPE_RULES = [
  [/webhook/, "trigger", "webhook"],
  [/(scheduletrigger|cron|interval)/, "trigger", "clock"],
  [/(trigger|manualtrigger|start|formtrigger|emailreadimap|polling)/, "trigger", "bolt"],
  [/(httprequest|graphql|webhook2|respondtowebhook|ftp|ssh|html)/, "http", "globe"],
  [/(if|switch|filter|merge|splitinbatches|comparedatasets|wait|stopanderror)/, "logic", "branch"],
  [/(set|code|function|functionitem|itemlists|datetime|aggregate|edit|movebinarydata|sort|limit|rename)/, "data", "braces"],
  [/(slack|gmail|email|emailsend|telegram|discord|twilio|sendgrid|mailchimp|whatsapp|teams|sms)/, "comms", "chat"],
  [/(postgres|mysql|mongodb|redis|airtable|notion|supabase|googlesheets|baserow|mssql|snowflake|s3|spreadsheet)/, "store", "database"],
  [/noop/, "default", "dot"],
];

function getNodeMeta(type = "") {
  const t = String(type).toLowerCase().replace(/^n8n-nodes-base\./, "").replace(/^@.*\//, "");
  for (const [re, cat, icon] of TYPE_RULES) {
    if (re.test(t)) {
      return { ...CATEGORIES[cat], category: cat, icon, shortType: prettyType(type) };
    }
  }
  return { ...CATEGORIES.default, category: "default", shortType: prettyType(type) };
}

function prettyType(type = "") {
  const tail = String(type).replace(/^n8n-nodes-base\./, "").replace(/^@[^/]+\//, "");
  return tail
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase())
    .trim() || "Node";
}

function NodeIcon({ name, size }) {
  const C = Icons[name] || Icons.dot;
  return h(C, { size });
}

Object.assign(window, { Icons, getNodeMeta, prettyType, NodeIcon, CATEGORIES });
