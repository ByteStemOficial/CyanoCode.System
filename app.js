const $ = (s) => document.querySelector(s),
  app = $("#app"),
  nav = $("#nav");
const api = (a, d) =>
  fetch("api.php?a=" + a, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(d || {}),
  })
    .then(async (r) => ({ ok: r.ok, ...(await r.json()) }))
    .catch(() => ({ error: "Sem conexão com o servidor." }));
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const S = {
  view: "auth",
  reg: false,
  err: "",
  sel: new Set(),
  subject: "Matemática",
  tool: "place",
  blk: null,
  rot: 0,
  tilt: 55,
  hist: [],
  falls: {},
  build: [],
  meta: {}, // interesses (tag => rótulo)
  cfg: null, // configuração pública vinda do servidor
  gid: "", // ID de cliente do Google
  step: null, // etapa de cadastro que falta
  acct: null, // conta que fez login
  profiles: [], // perfis acompanhados (responsável)
  f: {}, // valores digitados nas telas de cadastro
  ck: false, // aceite marcado
  inst: null, // evento de instalação do PWA
  vidOpen: false, // vídeo da etapa aberto
  g: null, // exercício em andamento
  selb: null, // bloco selecionado no Ateliê {i, h}
  erased: false, // mostra o "Desfazer" depois de apagar
  seen: {}, // último saldo visto por perfil (para mostrar a fusão)
  fuse: 0, // nível da fusão a mostrar
  tw: null, // Torre
  twMsg: "", // resultado da última escolha na Torre
  twAsk: false, // confirmação para usar cristais
  istep: 0, // tela atual das preferências (0 interesses, 1 tema principal, 2 duração)
  main: null, // tema principal escolhido
  len: "medium", // duração escolhida
  intSkip: false, // pulou a escolha de interesses
};

// ===== Ícones SVG (um único conjunto: traço 2px, pontas e cantos arredondados) =====
const I = {
  compass:
    '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  repeat:
    '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  gem: '<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  smile:
    '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01"/><path d="M15 9h.01"/>',
  folder:
    '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  folderOpen:
    '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
  arrowUpDown:
    '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
  arrowLeftRight:
    '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  brush:
    '<path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>',
  eraser:
    '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  trash:
    '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  rotate:
    '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  award:
    '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  download:
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  layers:
    '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>',
  games:
    '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.98 3.59C2.6 9.42 2 14.46 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.41-1.41A2 2 0 0 1 9.83 16h4.34a2 2 0 0 1 1.41.59L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.55-.6-6.58-.68-7.26A4 4 0 0 0 17.32 5z"/>',
  circlePlay:
    '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
  music:
    '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  rocket:
    '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
  paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.05Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
  trophy:
    '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  palette:
    '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.12a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  settings:
    '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
};
const ic = (n, c = "") =>
  `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

// ===== Mascote: cubo ciano de cantos arredondados, superfície lisa, com expressões =====
const FACE = {
  happy:
    '<ellipse cx="32" cy="40" rx="3.5" ry="4.5" fill="#0f2a3a"/><ellipse cx="56" cy="40" rx="3.5" ry="4.5" fill="#0f2a3a"/><path d="M32 54Q44 64 56 54" fill="none" stroke="#0f2a3a" stroke-width="3.5" stroke-linecap="round"/>',
  think:
    '<circle cx="34" cy="38" r="4" fill="#0f2a3a"/><circle cx="58" cy="38" r="4" fill="#0f2a3a"/><path d="M50 28Q57 24 64 28" fill="none" stroke="#0f2a3a" stroke-width="3" stroke-linecap="round"/><path d="M36 57Q44 54 52 57" fill="none" stroke="#0f2a3a" stroke-width="3.5" stroke-linecap="round"/>',
  celebrate:
    '<path d="M26 43Q32 34 38 43" fill="none" stroke="#0f2a3a" stroke-width="3.5" stroke-linecap="round"/><path d="M50 43Q56 34 62 43" fill="none" stroke="#0f2a3a" stroke-width="3.5" stroke-linecap="round"/><path d="M33 51H55Q54 65 44 65Q34 65 33 51Z" fill="#0f2a3a"/><circle cx="86" cy="12" r="3.5" fill="#ffc757"/><circle cx="8" cy="88" r="3" fill="#ffc757"/><circle cx="92" cy="60" r="2.5" fill="#8fc27f"/>',
};
const mascot = (x = "happy", sz = "") =>
  `<div class="mascot ${sz}" aria-hidden="true"><svg viewBox="0 0 100 100" focusable="false"><rect x="14" y="14" width="76" height="76" rx="22" fill="#00828f"/><rect x="6" y="6" width="76" height="76" rx="22" fill="#00b8c8"/>${FACE[x] || FACE.happy}</svg></div>`;

// Barra inferior: 5 abas, sempre as mesmas e no mesmo lugar
const NAV = [
  ["trail", "compass", "Trilha"],
  ["tower", "layers", "Torre"],
  ["shop", "gem", "Loja"],
  ["atelier", "box", "Ateliê"],
  ["settings", "settings", "Ajustes"],
];
const NAVVIEWS = NAV.map((n) => n[0]);
// interesses: ícone de cada tag (mesmo conjunto de traço, nada de emoji)
const INT_IC = {
  games: "games",
  videos: "circlePlay",
  music: "music",
  space: "rocket",
  animals: "paw",
  sports: "trophy",
  art: "palette",
  nature: "leaf",
};
// duração das atividades: a meta diária acompanha a escolha (o mínimo de cada faixa)
const LENS = [
  ["short", "Curto", "3 a 5 atividades"],
  ["medium", "Médio", "6 a 8 atividades"],
  ["long", "Longo", "10 ou mais atividades"],
];
const GOALS = { short: 3, medium: 6, long: 10 };
const dailyGoal = () =>
  GOALS[((S.u || {}).settings || {}).sessionLength] || GOALS.medium;
// melhorias vendidas na loja: [chave, ícone, título, texto do nível atual]
const UPS = [
  ["maxh", "arrowUpDown", "Altura máxima", (n) => `${n} blocos`],
  ["area", "arrowLeftRight", "Distância máxima", (n) => `${n} × ${n} casas`],
];

// ===== Cristais em 9 níveis: 5 de uma cor viram 1 da próxima (cores nunca se misturam) =====
// O banco guarda o saldo total; os níveis são a conversão desse total, por isso nada se perde.
const GEMS = [
  ["Roxo", "#8b55c9"],
  ["Azul", "#3563d9"],
  ["Ciano", "#00b8c8"],
  ["Verde", "#35a853"],
  ["Amarelo", "#f7d231"],
  ["Laranja", "#f5832a"],
  ["Vermelho", "#e5484d"],
  ["Rosa", "#ee7fb2"],
  ["Branco", "#ffffff"],
];
// total => [[nível (0 a 8), quantidade]], do maior para o menor
const split = (n) => {
  const out = [];
  for (let k = 8; k >= 0; k--) {
    const v = 5 ** k,
      q = Math.floor(n / v);
    if (q) out.push([k, q]);
    n -= q * v;
  }
  return out;
};
// cada cristal mostra o número do nível, além da cor e do nome
const gem = (k) =>
  `<svg class="gem" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l4 6-10 13L2 9Z" fill="${GEMS[k][1]}" stroke="#0f2a3a" stroke-width="1.5" stroke-linejoin="round"/><text x="12" y="14" text-anchor="middle" font-size="9" font-weight="700" fill="${k === 4 || k === 8 || k === 2 ? "#0f2a3a" : "#fff"}">${k + 1}</text></svg>`;
const price = (n) =>
  split(n)
    .map(([k, q]) => `<span class="gq">${q} ${gem(k)} ${GEMS[k][0]}</span>`)
    .join(" ");
const wallet = () =>
  `<div class="wallet"><div class="row sp"><b>Seus cristais</b><button class="pill how" onclick="showFusion(1)">Como juntam?</button></div>
  <div class="gems">${
    split(S.u.crystals)
      .map(
        ([k, q]) =>
          `<span class="gemchip">${gem(k)}<b>${q}</b> ${GEMS[k][0]}</span>`,
      )
      .join("") || '<span class="sub">Nenhum ainda.</span>'
  }</div>
  <p class="sub small">Valem ${S.u.crystals} no total.</p></div>`;
// guarda a maior fusão nova desde a última vez
const checkFusion = () => {
  const id = S.u.id,
    old = S.seen[id],
    now = S.u.crystals;
  if (old != null)
    for (let k = 8; k > 0; k--)
      if (Math.floor(now / 5 ** k) > Math.floor(old / 5 ** k)) {
        S.fuse = k;
        break;
      }
  S.seen[id] = now;
};
// animação curta: 5 cristais se juntam em 1 do próximo nível
function showFusion(k) {
  document.querySelector(".fusion")?.remove();
  const o = document.createElement("div");
  o.className = "fusion";
  o.setAttribute("role", "dialog");
  o.setAttribute(
    "aria-label",
    `5 cristais ${GEMS[k - 1][0]} viram 1 cristal ${GEMS[k][0]}`,
  );
  o.innerHTML = `<div class="fbox"><div class="five">${Array.from({ length: 5 }, (_, i) => `<span style="--i:${i - 2}">${gem(k - 1)}</span>`).join("")}</div>
    <b>5 ${GEMS[k - 1][0]}</b><span class="down" aria-hidden="true">↓</span><div class="one">${gem(k)}</div><b>1 ${GEMS[k][0]}</b>
    <button class="btn">Entendi</button></div>`;
  o.querySelector("button").onclick = () => o.remove();
  document.body.append(o);
  o.querySelector("button").focus();
}

// ===== Tema dos destaques (um só: o tema principal). Só muda ícones e desenhos, nunca posições ou botões. =====
const THEMES = {
  games: { icon: "games", pic: "gamepad" },
  videos: { icon: "circlePlay", pic: "play" },
  music: { icon: "music", pic: "note" },
  space: { icon: "rocket", pic: "rocket" },
  animals: { icon: "paw", pic: "paw" },
};
const theme = () => THEMES[S.u && S.u.theme_main] || null;
const themeIc = (fallback) => ic(theme() ? theme().icon : fallback);

// ===== Sinais de cansaço (ficam só neste aparelho): servem apenas para sugerir, nunca para mudar sozinho =====
const signalKey = () => "cy_signals_" + S.u.id;
const signals = () => {
  try {
    return {
      errors: 0,
      stops: 0,
      ...JSON.parse(localStorage.getItem(signalKey())),
    };
  } catch (e) {
    return { errors: 0, stops: 0 };
  }
};
const saveSignals = (v) => {
  try {
    localStorage.setItem(signalKey(), JSON.stringify(v));
  } catch (e) {}
};
const addSignal = (k) => {
  const v = signals();
  v[k]++;
  saveSignals(v);
};
const SHORTER = { long: "medium", medium: "short" };
const suggestion = () => {
  const len = (S.u.settings || {}).sessionLength || "medium",
    v = signals();
  if (!SHORTER[len] || (v.errors < 6 && v.stops < 3)) return "";
  return `<div class="note" role="status"><b>Quer etapas mais curtas?</b><br>Só se você quiser. Dá para mudar depois em Ajustes.
    <button class="btn alt" onclick="takeSuggestion('${SHORTER[len]}')">Sim, mais curtas</button><button class="link" onclick="takeSuggestion()">Agora não</button></div>`;
};
async function takeSuggestion(len) {
  saveSignals({ errors: 0, stops: 0 });
  if (len) return setSet("sessionLength", len);
  draw();
}
// sair no meio conta como uma parada
const pauseStep = () => {
  const l = S.les;
  if (l.i > 0 || S.res || S.g.tries) addSignal("stops");
  go("trail");
};

let saveT = null;
const queueSave = () => {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    saveT = null;
    saveWorld(true);
  }, 800);
};
const flush = async () => {
  if (saveT) {
    clearTimeout(saveT);
    saveT = null;
    await saveWorld(true);
  }
};
addEventListener("pagehide", () => {
  if (saveT)
    navigator.sendBeacon(
      "api.php?a=save",
      new Blob([JSON.stringify({ build: S.build, name: S.world })], {
        type: "application/json",
      }),
    );
});

// limpa o que é do perfil anterior (troca de conta ou de perfil)
const resetLocal = () => {
  S.unsaved = false;
  S.hist = [];
  S.falls = {};
  S.blk = null;
  S.selb = null;
  S.erased = false;
  S.fuse = 0;
  S.twMsg = "";
  S.twAsk = false;
  S.res = null;
  S.les = null;
  S.vidOpen = false;
};

// aplica as preferências do perfil (animações reduzidas, texto maior)
const applyPrefs = (st = {}) => {
  const h = document.documentElement.classList;
  h.toggle("calm", !!st.reducedMotion);
  h.toggle("big", st.textSize === "g");
};

// tela de abertura: some quando a primeira tela está pronta
const hideSplash = () => {
  const s = $("#splash");
  if (!s) return;
  s.classList.add("out");
  setTimeout(() => s.remove(), 450);
};
setTimeout(hideSplash, 4000);

async function load() {
  await flush();
  const r = await api("me");
  if (r.error) return go("auth");
  S.step = r.step || null;
  S.acct = r.account || null;
  S.profiles = r.profiles || [];
  if (!r.user) {
    S.u = null; // cadastro incompleto: ainda não há perfil para usar
    return true;
  }
  Object.assign(S, {
    u: r.user,
    inv: r.inv,
    blocks: r.blocks,
    upgrades: r.upgrades,
    tw: r.tower,
  });
  applyPrefs(r.user.settings);
  checkFusion();
  if (!S.unsaved) {
    S.world = r.user.world;
    S.build = Array.from({ length: r.user.area ** 2 }, (_, i) =>
      (r.user.build[i] || []).slice(),
    );
  }
  S.blk = S.blk ?? (S.blocks[0] || {}).id;
  return true;
}
async function go(v) {
  S.err = "";
  S.view = v;
  if (v !== "tower") {
    S.twMsg = "";
    S.twAsk = false;
  }
  if (!S.cfg)
    try {
      S.cfg = await (await fetch("api.php?a=meta")).json();
      S.meta = S.cfg.interests || {};
      S.gid = S.cfg.googleClientId || "";
    } catch (e) {}
  if (v !== "auth") {
    if (!(await load())) return;
    if (S.step)
      v = S.view = "setup"; // cadastro incompleto: continua de onde parou
    else if (v === "setup") v = S.view = "trail";
  }
  if (v === "trail") S.feed = await (await fetch("api.php?a=feed")).json();
  if (v === "interests") {
    S.sel = new Set(S.u.tags);
    S.main = S.u.theme_main || null;
    S.len = (S.u.settings || {}).sessionLength || "medium";
    S.istep = 0;
    S.intSkip = false;
  }
  if (v === "avatar") S.av = { ...AV0, ...S.u.avatar };
  draw();
  hideSplash();
}
function draw(top) {
  const v = S.view,
    same = S.shown === v,
    ae = document.activeElement,
    items = () => [...app.querySelectorAll("button,input,a,[role=button]")],
    idx = same && ae && app.contains(ae) ? items().indexOf(ae) : -1,
    sel =
      ae && ae.tagName === "INPUT"
        ? [ae.selectionStart, ae.selectionEnd]
        : null,
    y = window.scrollY,
    sx = [...app.querySelectorAll(".inv")].map((e) => e.scrollLeft);
  nav.hidden = !NAVVIEWS.includes(v);
  nav.innerHTML = NAV.map(
    ([k, i, l]) =>
      `<button class="${v === k ? "on" : ""}"${v === k ? ' aria-current="page"' : ""} onclick="go('${k}')">${ic(i)}<span>${l}</span></button>`,
  ).join("");
  app.className = same && !top ? "" : "enter";
  app.dataset.view = v; // o layout de computador muda conforme a tela
  app.innerHTML = VIEWS[v]();
  window.scrollTo(0, top || !same ? 0 : y);
  if (same)
    app.querySelectorAll(".inv").forEach((e, i) => (e.scrollLeft = sx[i] || 0));
  S.shown = v;
  if (v === "auth") initGoogle();
  if (v === "reward" && !same) burst();
  if (S.fuse && ["trail", "tower", "shop", "atelier", "reward"].includes(v)) {
    showFusion(S.fuse);
    S.fuse = 0;
  }
  if (idx >= 0) {
    // mantém o foco do teclado no mesmo elemento após redesenhar
    const el = items()[idx];
    if (el) {
      el.focus({ preventScroll: true });
      if (sel && sel[0] != null)
        try {
          el.setSelectionRange(sel[0], sel[1]);
        } catch (e) {}
    }
  } else if (!same) {
    const h = app.querySelector("h1,h2");
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }
}
function burst() {
  if (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("calm")
  )
    return;
  const w = document.createElement("div"),
    R = Math.random;
  w.className = "confetti";
  w.innerHTML = Array.from(
    { length: 30 },
    (_, i) =>
      `<i style="--x:${((R() * 2 - 1) * 170) | 0}px;--y:${-((120 + R() * 200) | 0)}px;--r:${(R() * 720 - 360) | 0}deg;--d:${(R() * 0.25).toFixed(2)}s;background:${["#00b8c8", "#ffc757", "#8fc27f", "#d9694b", "#4f9fe0"][i % 5]}"></i>`,
  ).join("");
  document.body.append(w);
  setTimeout(() => w.remove(), 2000);
}
// ===== Personagem do perfil (desenhado em SVG) =====
const SKINS = [
  "#ffe0c4",
  "#f5c6a0",
  "#e0a878",
  "#c2855a",
  "#8d5a3b",
  "#5c3826",
];
const HAIRC = [
  "#1f1a17",
  "#5a3820",
  "#a0622d",
  "#e8c15a",
  "#c9452c",
  "#9aa0a6",
  "#3563d9",
  "#ee7fb2",
];
const EYEC = ["#3b2618", "#7a4a22", "#2f7d4f", "#2f6fc4", "#68757d"];
const LINE =
  'fill="none" stroke="#3a2218" stroke-width="2.5" stroke-linecap="round"';
// cada cabelo: [nome, parte de trás, parte da frente]
const HAIRS = [
  ["Careca", "", ""],
  [
    "Curto",
    "",
    '<path d="M24 46Q22 16 50 16Q78 16 76 46Q70 30 50 30Q30 30 24 46Z"/>',
  ],
  [
    "Franja",
    "",
    '<path d="M23 50Q18 15 50 15Q82 15 77 50L72 36Q56 40 44 30Q38 40 28 38Z"/>',
  ],
  [
    "Longo",
    '<path d="M20 88Q14 14 50 14Q86 14 80 88Z"/>',
    '<path d="M25 44Q28 20 52 21Q72 22 75 44Q60 38 52 27Q44 40 25 44Z"/>',
  ],
  [
    "Cacheado",
    "",
    [
      [27, 42],
      [28, 29],
      [38, 21],
      [50, 18],
      [62, 21],
      [72, 29],
      [73, 42],
      [41, 28],
      [59, 28],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`)
      .join(""),
  ],
  [
    "Coque",
    '<circle cx="50" cy="13" r="11"/>',
    '<path d="M24 47Q21 18 50 18Q79 18 76 47Q68 29 50 29Q32 29 24 47Z"/>',
  ],
  [
    "Moicano",
    "",
    '<path d="M41 32L39 12L47 18L51 6L56 18L63 13L59 32Q50 27 41 32Z"/>',
  ],
];
const EYES = [
  [
    "Redondos",
    (x, c) =>
      `<circle cx="${x}" cy="48" r="5" fill="#fff"/><circle cx="${x}" cy="48" r="3" fill="${c}"/>`,
  ],
  [
    "Grandes",
    (x, c) =>
      `<ellipse cx="${x}" cy="48" rx="6" ry="7" fill="#fff"/><circle cx="${x}" cy="49" r="4.2" fill="${c}"/><circle cx="${x + 1.5}" cy="47" r="1.3" fill="#fff"/>`,
  ],
  ["Pontinhos", (x, c) => `<circle cx="${x}" cy="48" r="3.2" fill="${c}"/>`],
  [
    "Felizes",
    (x, c) =>
      `<path d="M${x - 5} 50Q${x} 42 ${x + 5} 50" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  ],
  [
    "Cílios",
    (x, c) =>
      `<circle cx="${x}" cy="49" r="4" fill="${c}"/><path d="M${x - 6} 46Q${x} 40 ${x + 6} 46M${x - 5} 44l-2-3M${x + 5} 44l2-3" ${LINE}/>`,
  ],
];
const MOUTHS = [
  ["Sorriso", `<path d="M40 66Q50 75 60 66" ${LINE}/>`],
  [
    "Risada",
    '<path d="M39 64H61Q59 77 50 77Q41 77 39 64Z" fill="#7a2230"/><path d="M42 65H58V68H42Z" fill="#fff"/>',
  ],
  ["Neutra", `<path d="M43 69H57" ${LINE}/>`],
  ["Surpresa", '<ellipse cx="50" cy="69" rx="4.5" ry="6" fill="#7a2230"/>'],
  [
    "Língua",
    `<path d="M40 66Q50 73 60 66" ${LINE}/><path d="M48 70Q48 79 54 78Q59 76 57 69Z" fill="#e8687a"/>`,
  ],
];
const NOSES = [
  ["Pequeno", `<path d="M47 58Q50 61 53 58" ${LINE}/>`],
  ["Reto", `<path d="M51 50L47 59H52" ${LINE} stroke-linejoin="round"/>`],
  [
    "Redondo",
    '<ellipse cx="50" cy="57" rx="5" ry="4" fill="rgba(90,30,10,.25)"/>',
  ],
  [
    "Botão",
    '<circle cx="47" cy="58" r="1.6" fill="#3a2218"/><circle cx="53" cy="58" r="1.6" fill="#3a2218"/>',
  ],
];
// parte => [título, opções, é cor?]
const PARTS = {
  skin: ["Cor da pele", SKINS, true],
  hair: ["Cabelo", HAIRS],
  hairColor: ["Cor do cabelo", HAIRC, true],
  eyes: ["Olhos", EYES],
  eyeColor: ["Cor dos olhos", EYEC, true],
  mouth: ["Boca", MOUTHS],
  nose: ["Nariz", NOSES],
};
const AV0 = {
  skin: 1,
  hair: 1,
  hairColor: 1,
  eyes: 0,
  eyeColor: 0,
  mouth: 0,
  nose: 0,
};
function avatarSVG(av) {
  const a = { ...AV0, ...av },
    skin = SKINS[a.skin],
    [, back, front] = HAIRS[a.hair],
    hc = HAIRC[a.hairColor];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#bfe9ee"/>
    <g fill="${hc}">${back}</g>
    <path d="M18 100Q20 80 50 80Q80 80 82 100Z" fill="#00828f"/><rect x="43" y="70" width="14" height="15" rx="6" fill="${skin}"/>
    <circle cx="24" cy="52" r="6" fill="${skin}"/><circle cx="76" cy="52" r="6" fill="${skin}"/>
    <ellipse cx="50" cy="50" rx="27" ry="30" fill="${skin}"/>
    ${EYES[a.eyes][1](39, EYEC[a.eyeColor])}${EYES[a.eyes][1](61, EYEC[a.eyeColor])}
    ${NOSES[a.nose][1]}${MOUTHS[a.mouth][1]}
    <g fill="${hc}">${front}</g></svg>`;
}
const setAv = (k, i) => {
  S.av[k] = i;
  draw();
};
async function saveAvatar() {
  const r = await api("avatar", { avatar: S.av });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  go("settings");
}

const head = (t, s, x = "happy") =>
  `<div class="row sp"><div><h1>${t}</h1><p class="sub">${s}</p></div>${mascot(x)}</div>`;
const err = () =>
  S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : "";

// Cubo 3D real: cada bloco tem topo + 4 laterais (altura = largura). Sombras seguem a rotação da tela.
const FACES =
  '<i class="f t"></i><i class="f fr"></i><i class="f rt"></i><i class="f bk"></i><i class="f lf"></i><i class="f bm"></i>';
const tx = (b) => (b.tex ? ` tx-${b.tex}` : "");
const CATS = [
  ["build", "Blocos de construção"],
  ["color", "Blocos de cor"],
];
const cubeIcon = (b) =>
  `<span class="ico${tx(b)}" style="--c:${b.color}"><span class="cb">${FACES}</span></span>`;
const shade = (base) =>
  (((base + 45 + S.rot * 90) % 360) + 360) % 360 < 90 ? 0.3 : 0.15;
// o mundo desce um pouco a cada nível de altura, para o topo continuar visível
const worldTransform = () =>
  `translateY(${18 + (S.u.maxh - 4) * 12}px) rotateX(${S.tilt}deg) rotateZ(${45 + S.rot * 90}deg)`;
// as casas encolhem conforme o terreno cresce, para caber na tela
const worldSize = (n) =>
  `--s:min(calc(var(--wp, 224px) / ${n}), calc(((100vw - 40px) / 1.414 - ${2 * n + 10}px) / ${n}));grid-template-columns:repeat(${n},var(--s))`;
// blocos caindo: "casa-altura" => hora em que foi colocado. Cada redesenho retoma a queda do mesmo ponto.
const DROP_MS = 2400; // mesma duração da animação "drop" no style.css
const falling = (key) => {
  const t = Date.now() - (S.falls[key] || 0);
  return t < DROP_MS ? t : null;
};
const worldHTML = () =>
  `<div class="world" style="${worldSize(S.u.area)};--sfr:${shade(90)};--srt:${shade(0)};--sbk:${shade(270)};--slf:${shade(180)};transform:${worldTransform()}">${S.build
    .map(
      (c, i) =>
        `<div class="cell" role="button" tabindex="0" aria-label="Casa ${i + 1}" data-i="${i}" onclick="cell(${i},event)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();cell(${i})}">${c
          .map((id, h) => {
            if (id == null) return ""; // camada vazia (bloco flutuando acima)
            const b = S.blocks.find((x) => x.id === id);
            const t = falling(i + "-" + h);
            const on = S.selb && S.selb.i === i && S.selb.h === h;
            return `<span class="blk${tx(b)}${t != null ? " new" : ""}${on ? " sel" : ""}" data-h="${h}" style="--c:${b.color};--h:${h}${t != null ? `;animation-delay:-${t}ms` : ""}">${FACES}</span>`;
          })
          .join("")}</div>`,
    )
    .join("")}</div>`;

const comboHTML = () => {
  const c = (S.u && S.u.combo) || 0;
  return `<div class="combo" aria-label="${c} de 5 acertos para o baú">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < c ? "on" : ""}"></i>`).join("")}<span>${c ? `${c}/5 · ` : ""}5 acertos = baú</span></div>`;
};
const chestText = (c) =>
  c.type === "crystals" ? `+${c.amount} cristais` : `bloco ${c.block.name}`;
// Baú em tela cheia: fica fechado (fechadura tremendo) até a pessoa tocar em qualquer lugar
const chestHTML = (c) => {
  const prize =
    c.type === "crystals"
      ? `<span class="prize-ico">${ic("gem")}</span><b>+${c.amount} cristais</b>`
      : `${cubeIcon(c.block)}<b>${esc(c.block.name)}</b><small>${c.type === "color" ? "Bloco de cor" : "Bloco de construção"}</small>`;
  return `<div class="chest-overlay${S.chestOpen ? " open" : ""}" role="button" tabindex="0" aria-label="Baú de 5 acertos. Toque para abrir." onclick="chestTap()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();chestTap()}">
    <p class="chest-title">BAÚ DE 5 ACERTOS!</p>
    <div class="chest-scene"><span class="chest-rays"></span><span class="chest-glow"></span>
      <div class="chest-prize">${prize}</div>
      <svg class="chest-box" viewBox="0 -70 200 240" aria-hidden="true">
        <defs><linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6c0" stop-opacity=".95"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></linearGradient></defs>
        <ellipse cx="100" cy="158" rx="80" ry="8" fill="rgba(0,0,0,.3)"/>
        <polygon class="chest-beam" points="38,86 162,86 140,-60 60,-60" fill="url(#beam)"/>
        <g class="chest-lid-in"><path d="M28 84V62Q28 28 100 28Q172 28 172 62V84Z" fill="#6b3818" stroke="#4a260e" stroke-width="3" stroke-linejoin="round"/><path d="M40 84V64Q40 42 100 42Q160 42 160 64V84Z" fill="#8a4e24"/><rect x="28" y="50" width="13" height="34" fill="#f5b82e" stroke="#7a4a1a" stroke-width="2.5"/><rect x="159" y="50" width="13" height="34" fill="#f5b82e" stroke="#7a4a1a" stroke-width="2.5"/></g>
        <rect x="28" y="84" width="144" height="70" rx="8" fill="#f5b82e" stroke="#7a4a1a" stroke-width="3"/>
        <rect x="40" y="95" width="120" height="51" rx="3" fill="#b5682f" stroke="#7a4a1a" stroke-width="2.5"/>
        <path d="M40 108H160M40 121H160M40 134H160" stroke="#8a4a1f" stroke-width="2.5"/><path d="M47 100H153" stroke="#d98c4a" stroke-width="2" stroke-linecap="round" opacity=".8"/>
        <rect x="31" y="145" width="138" height="6" rx="3" fill="#e0a21f"/>
        <ellipse class="chest-light" cx="100" cy="87" rx="66" ry="7" fill="#fff6c0"/>
        <g class="chest-lid"><path d="M28 84V62Q28 28 100 28Q172 28 172 62V84Z" fill="#8b4a22" stroke="#7a4a1a" stroke-width="3" stroke-linejoin="round"/><path d="M45 66Q49 44 100 41" fill="none" stroke="#b8672f" stroke-width="5" stroke-linecap="round"/><rect x="28" y="46" width="13" height="40" fill="#f5b82e" stroke="#7a4a1a" stroke-width="2.5"/><rect x="159" y="46" width="13" height="40" fill="#f5b82e" stroke="#7a4a1a" stroke-width="2.5"/><rect x="24" y="74" width="152" height="15" rx="5" fill="#f5b82e" stroke="#7a4a1a" stroke-width="3"/></g>
        <g class="chest-lock"><path d="M91 86V76a9 9 0 0 1 18 0V86" fill="none" stroke="#7a4a1a" stroke-width="8" stroke-linecap="round"/><path d="M91 86V76a9 9 0 0 1 18 0V86" fill="none" stroke="#ffe27a" stroke-width="3.5" stroke-linecap="round"/><rect x="86" y="84" width="28" height="26" rx="5" fill="#ffd23f" stroke="#7a4a1a" stroke-width="3"/><circle cx="100" cy="94" r="3.5" fill="#7a4a1a"/><rect x="98.5" y="96" width="3" height="8" rx="1.5" fill="#7a4a1a"/></g>
      </svg>
    </div>
    <p class="chest-hint"><span class="h-closed">Toque em qualquer lugar para abrir</span><span class="h-open">Toque para continuar</span></p>
  </div>`;
};
// toque no baú: 1º abre, 2º fecha a tela do prêmio
function chestTap() {
  const o = document.querySelector(".chest-overlay");
  if (!o) return;
  if (!S.chestOpen) {
    S.chestOpen = true;
    S.chestAt = Date.now();
    o.classList.add("open");
    o.setAttribute("aria-label", "Baú aberto. Toque para continuar.");
    burst();
  } else if (Date.now() - S.chestAt > 900) {
    S.chestDone = true;
    draw();
  }
}

// guarda o que foi digitado antes de redesenhar a tela de cadastro
const keep = () =>
  ["ag", "gn", "cn", "ca"].forEach((i) => {
    const e = document.getElementById(i);
    if (e) S.f[i] = e.value;
  });

// duração do vídeo em texto curto
const vdur = (s) =>
  s < 60 ? `${s} s` : `${Math.max(1, Math.round(s / 60))} min`;
// vídeo da etapa: um cartão calmo; o vídeo só carrega depois que a pessoa toca (nada toca sozinho)
const videoHTML = (v) => {
  if (!v) return "";
  const rec = v.rec ? `<span class="badge rec">Recomendado</span>` : "";
  if (!S.vidOpen)
    return `<button class="vcard" onclick="S.vidOpen=true;draw()"><span class="vplay">${ic("play")}</span><span class="vtxt"><b>${esc(v.title)}</b><small>Vídeo curto · ${vdur(v.sec)}</small></span>${rec}</button>`;
  return `<div class="row sp mt"><b>${esc(v.title)}</b>${rec}</div>
    <div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.yt)}?rel=0&modestbranding=1&playsinline=1" title="${esc(v.title)}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <button class="link" onclick="S.vidOpen=false;draw()">Fechar vídeo</button>`;
};

// interruptor com texto (não depende só de cor)
const sw = (k, label, sub, on) =>
  `<div class="setrow"><div><b>${label}</b><small class="sub">${sub}</small></div><button class="switch ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${label}" onclick="setSet('${k}',${!on})"><i></i><span>${on ? "Ligado" : "Desligado"}</span></button></div>`;

const VIEWS = {
  auth: () => `<p class="tag">Cyancube</p>${head("Seu jeito, seu começo", S.reg ? "Crie sua conta para começar." : "Entre para continuar sua trilha.")}
    <div class="mt">${S.gid ? '<div id="g" style="display:flex;justify-content:center;min-height:44px"></div><p class="sub center mt">ou use e-mail e senha</p>' : ""}${S.reg ? '<input id="n" placeholder="Seu nome" autocomplete="name">' : ""}
    <input id="e" type="email" placeholder="E-mail" autocomplete="email"><input id="p" type="password" placeholder="Senha (6+ caracteres)" autocomplete="${S.reg ? "new" : "current"}-password">
    ${err()}<button class="btn" onclick="auth()">${S.reg ? "Criar conta" : "Entrar"}</button>
    <button class="link" onclick="S.reg=!S.reg;S.err='';draw()">${S.reg ? "Já tenho conta" : "Criar uma conta"}</button></div>`,

  // Cadastro em telas curtas (uma pergunta por tela)
  setup: () => {
    const F = S.f,
      ck = (t) =>
        `<div class="chips"><button class="chip ${S.ck ? "on" : ""}" aria-pressed="${!!S.ck}" onclick="keep();S.ck=!S.ck;draw()">${S.ck ? ic("check") : ""}${t}</button></div>`,
      policy =
        '<div class="note mt"><b>Seus dados, com cuidado</b><br>Guardamos só o necessário: nome, e-mail (se houver), idade, seu progresso e o que você constrói. Nada disso aparece para outras pessoas. Não há rankings nem anúncios. Você, ou o responsável, pode apagar tudo quando quiser, em Ajustes.</div>',
      st = S.step;
    if (st === "who")
      return `<p class="tag">Cyancube</p>${head("Quem vai usar o Cyancube?", "Assim deixamos tudo do jeito certo.")}
      <div class="mt"><button class="btn" onclick="setup('setup_role',{role:'learner'})">Eu mesmo</button>
      <button class="btn alt" onclick="setup('setup_role',{role:'guardian'})">Meu filho(a) / alguém que eu acompanho</button>${err()}</div>`;
    if (st === "age")
      return `<p class="tag">Cyancube</p>${head("Quantos anos você tem?", "Usamos só para proteger você.")}
      <div class="mt"><input id="ag" type="number" inputmode="numeric" min="3" max="120" placeholder="Idade" value="${esc(F.ag || "")}">
      ${err()}<button class="btn" onclick="setup('setup_age',{age:parseInt($('#ag').value)})">Continuar</button></div>`;
    if (st === "consent")
      return `<p class="tag">Cyancube</p>${head("Antes de começar", "Leia com calma.")}${policy}${ck("Li e aceito a política de privacidade")}
      ${err()}<button class="btn" onclick="setup('consent',{accept:S.ck},true)">Continuar</button>`;
    if (st === "consent_guardian")
      return `<p class="tag">Cyancube</p>${head("Um responsável precisa confirmar", "Você tem menos de 18 anos.")}
      <div class="note mt">Peça para um responsável ficar ao seu lado, ler a política abaixo e confirmar.</div>${policy}
      <input id="gn" placeholder="Nome do responsável" autocomplete="off" value="${esc(F.gn || "")}">${ck("Sou o responsável e aceito a política de privacidade")}
      ${err()}<button class="btn" onclick="setup('consent',{accept:S.ck,guardian:$('#gn').value},true)">Continuar</button>`;
    if (st === "child")
      return `<p class="tag">Cyancube</p>${head("Quem você acompanha?", "Crie o perfil de quem vai usar.")}
      <div class="mt"><input id="cn" maxlength="40" placeholder="Nome ou apelido" autocomplete="off" value="${esc(F.cn || "")}">
      <input id="ca" type="number" inputmode="numeric" min="3" max="99" placeholder="Idade" value="${esc(F.ca || "")}"></div>
      ${policy}${ck("Sou responsável por esta pessoa e aceito a política de privacidade")}
      ${err()}<button class="btn" onclick="setup('child_create',{name:$('#cn').value,age:parseInt($('#ca').value),accept:S.ck},true)">Criar perfil</button>
      ${S.profiles.length ? `<button class="link" onclick="go('settings')">Cancelar</button>` : ""}`;
    return "";
  },

  // Preferências em telas curtas, uma pergunta por tela: interesses, tema principal, duração.
  interests: () => {
    const st = S.istep,
      tag = '<p class="tag">Cyancube · Seu jeito, seu começo</p>',
      prog = `<div class="steps" aria-hidden="true">${[0, 1, 2].map((n) => `<i class="${n <= st ? "on" : ""}"></i>`).join("")}</div><p class="sub small">Pergunta ${st + 1} de 3</p>`,
      chk = (on) =>
        `<span class="icheck ${on ? "" : "off"}" aria-hidden="true">${on ? ic("check") : ""}</span>`,
      multi = S.sel.size > 1;
    if (st === 0)
      return `${tag}${head("Do que você gosta?", "Escolha quantos quiser. Vamos usar isso nos vídeos e nos exemplos.")}${prog}
      <div class="igrid">${Object.entries(S.meta)
        .map(([k, l]) => {
          const on = S.sel.has(k);
          return `<button class="icard ${on ? "on" : ""}" aria-pressed="${on}" onclick="pick('${k}')">${ic(INT_IC[k] || "star")}<span>${esc(l)}</span>${on ? `<span class="icheck" aria-hidden="true">${ic("check")}</span>` : ""}</button>`;
        })
        .join("")}</div>
      <button class="btn" onclick="intNext()">Continuar</button><button class="link" onclick="intSkip()">Pular</button>`;
    if (st === 1)
      return `${tag}${head("Qual você mais gosta?", "Escolha só um. Ele aparece mais nas suas atividades.")}${prog}
      <div class="istack">${[...S.sel]
        .filter((k) => S.meta[k])
        .map((k) => {
          const on = S.main === k;
          return `<button class="icard wide ${on ? "on" : ""}" aria-pressed="${on}" onclick="S.main='${k}';draw()">${ic(INT_IC[k] || "star")}<span class="itxt"><b>${esc(S.meta[k])}</b></span>${chk(on)}</button>`;
        })
        .join("")}</div>${err()}
      <button class="btn" onclick="intNext()">Continuar</button><button class="link" onclick="intBack()">Voltar</button>`;
    return `${tag}${head("Como você prefere estudar?", "Você pode mudar quando quiser, em Ajustes.", "think")}${prog}
      <div class="istack">${LENS.map(([v, l, d]) => {
        const on = S.len === v;
        return `<button class="icard wide ${on ? "on" : ""}" aria-pressed="${on}" onclick="S.len='${v}';draw()"><span class="itxt"><b>${l}</b><small>${d}</small></span>${chk(on)}</button>`;
      }).join("")}</div>${err()}
      <button class="btn" onclick="intSave()">Salvar e continuar</button><button class="link" onclick="intBack()">Voltar</button>`;
  },

  // Trilha: cada missão é concluída (toque para rever), atual ou bloqueada. Sempre texto + ícone, nunca só cor.
  trail: () => {
    const subs = [...new Set(S.feed.map((a) => a.subject))],
      L = pathOf(S.subject),
      goal = dailyGoal(),
      pct = Math.min(100, (S.u.today / goal) * 100),
      nx = L.findIndex((l) => !lessonDone(l)),
      OFF = [0, 44, 64, 44, 0, -44, -64, -44],
      unitTitle =
        S.subject === "Inglês"
          ? "O inglês ao seu redor"
          : "A matemática ao seu redor";
    return `<div class="trail-main"><h1 class="sr">Sua trilha</h1>
    <div class="trail-top"><div class="row"><button class="pill" onclick="go('tower')">${ic("layers")} Torre: ${S.tw.floors}${S.tw.ready ? " · andar pronto" : ""}</button><div class="pill sun">${ic("gem")} ${S.u.crystals} cristais</div></div>
    <div class="row sp mt"><b>Meta de hoje</b><span class="sub">${Math.min(S.u.today, goal)} / ${goal} exercícios</span></div><div class="bar"><b style="width:${pct}%"></b></div></div>
    ${suggestion()}
    <div class="tabs">${subs.map((s) => `<button class="${s === S.subject ? "on" : ""}" onclick="S.subject='${s}';draw()">${s}</button>`).join("")}</div>
    <button class="unit" aria-expanded="${!S.closed}" aria-controls="path" onclick="S.closed=!S.closed;draw()"><span class="unit-txt"><small>UNIDADE 01 · ${S.subject.toUpperCase()}</small><b>${unitTitle}</b></span><span class="unit-ico" aria-hidden="true">${ic(S.closed ? "folder" : "folderOpen")}</span></button>
    <div class="path" id="path"${S.closed ? " hidden" : ""}>${L.map((l, k) => {
      const d = lessonDone(l),
        cur = k === nx,
        lock = !d && !cur,
        x = OFF[k % OFF.length],
        rv = !d && !lock && l.some((a) => a.video && a.video.rec),
        cls = d ? "dn" : cur ? "cur" : "lock",
        stt = d ? "Concluída · toque para rever" : cur ? "Atual" : "Bloqueada",
        ico = d
          ? theme()
            ? `${themeIc("check")}<em class="seal">${ic("check")}</em>`
            : ic("check")
          : cur
            ? themeIc("star")
            : ic("lock");
      return `<div class="pn ${x > 0 ? "ml" : "mr"}" style="--x:${x}px">
        ${cur ? '<span class="start">CONTINUAR</span>' : ""}
        <button class="node-btn ${cls}" ${lock ? 'disabled aria-disabled="true"' : `onclick="start(${k})"`} aria-label="${esc(l[0].ltitle)}, ${stt}"><span aria-hidden="true">${ico}</span></button>
        <span class="pl">${esc(l[0].ltitle)}<small>${stt}</small>${rv ? `<span class="badge rec">${ic("play")} Vídeo recomendado</span>` : ""}</span>
      </div>`;
    }).join("")}
      <div class="pn mr" style="--x:0px"><button class="node-btn chest" onclick="go('atelier')" aria-label="Ir para o meu Ateliê"><span aria-hidden="true">${ic("box")}</span></button><span class="pl">Meu Ateliê</span></div>
    </div></div>
    <aside class="trail-side" aria-label="Seu progresso">
      <section class="panel"><h2>Meta de hoje</h2><p class="sub">${Math.min(S.u.today, goal)} / ${goal} exercícios</p><div class="bar"><b style="width:${pct}%"></b></div></section>
      <section class="panel"><h2>Progresso</h2><p class="sub">${L.filter(lessonDone).length} de ${L.length} etapas em ${S.subject}</p><p class="mt">${ic("gem")} <b>${S.u.crystals}</b> cristais</p></section>
      <section class="panel"><h2>Torre</h2><p class="sub">${floorsTxt(S.tw.floors)}${S.tw.ready ? " · andar pronto" : ""}</p><button class="btn alt" onclick="go('tower')">Ver a Torre</button></section>
    </aside>`;
  },

  act: () => actView(), // ver games.js

  reward: () => {
    const l = S.les,
      go_ = Object.keys(S.inv).length ? "atelier" : "shop";
    return `<div class="center">${mascot("celebrate", "lg")}<span class="pill" style="display:inline-flex;flex:none">${themeIc("check")} Lição concluída!</span><div class="cube">${FACES}</div>
    <h1 class="mt">Mais uma ideia<br>para construir.</h1><span class="xp">+${l.xp} XP</span></div>
    <p class="tag mt">SEU NOVO MATERIAL</p><div class="grid2"><div class="prod"><h2>${themeIc("gem")} +${l.cr}</h2>Cristais</div><div class="prod"><h2>${themeIc("check")} ${l.ok}/${l.items.length}</h2>Acertos</div></div>
    <p class="sub mt">Agora você tem ${S.u.crystals} cristais para criar.</p>
    <div class="note"><b>Você praticou</b><br>${[...new Set(l.items.map((a) => a.title))].map(esc).join(", ")}.</div>
    <button class="btn" onclick="go('${go_}')">${go_ === "atelier" ? "Usar no meu Ateliê" : "Comprar blocos na loja"}</button><button class="btn alt" onclick="go('trail')">Continuar trilha</button>`;
  },

  tower: () => towerView(),

  shop: () => `${head("Loja de blocos", "Troque cristais por blocos e construa no Ateliê.")}
    ${wallet()}${err()}
    ${CATS.map(
      ([cat, title]) =>
        `<h2 class="mt">${title}</h2><div class="grid2">${S.blocks
          .filter((b) => b.cat === cat)
          .map(
            (
              b,
            ) => `<div class="prod">${cubeIcon(b)}<b>${b.name}</b><br><small class="sub">Você tem ×${S.inv[b.id] || 0}</small>
      <button data-buy="${b.id}" onclick="buy(${b.id})">${price(b.price)}</button></div>`,
          )
          .join("")}</div>`,
    ).join("")}
    <h2 class="mt">Melhorias</h2><div class="grid2">${UPS.map(
      ([k, i, t, txt]) => {
        const { price: cost, max } = S.upgrades[k],
          full = S.u[k] >= max;
        return `<div class="prod"><span class="prize-ico">${ic(i)}</span><br><b>${t}</b><br><small class="sub">Atual: ${txt(S.u[k])}</small>
      <button data-up="${k}" ${full ? 'disabled style="opacity:.55"' : ""} onclick="buyUpgrade('${k}')">${full ? "Nível máximo" : price(cost)}</button></div>`;
      },
    ).join("")}</div>`,

  atelier: () => {
    const used = (id) =>
        S.build.reduce((n, c) => n + c.filter((x) => x === id).length, 0),
      has = S.blocks.filter((b) => S.inv[b.id]);
    const cnt = {};
    S.build.forEach((c) =>
      c.forEach((id) => id != null && (cnt[id] = (cnt[id] || 0) + 1)),
    );
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0],
      tb = top && S.blocks.find((b) => b.id == top[0]);
    const tool = ([k, i, l]) =>
      `<button class="${S.tool === k ? "on" : ""}" aria-pressed="${S.tool === k}" onclick="tool('${k}')">${ic(i)}${l}</button>`;
    return `${head("Meu Ateliê", "Construa do seu jeito.")}
    <div class="at-main"><div class="row"><input id="wn" maxlength="40" aria-label="Nome do mundo" value="${esc(S.world)}" oninput="S.world=this.value;queueSave()"><button class="btn" style="width:auto;margin:10px 0 0;padding:14px 22px" onclick="saveWorld()">Salvar</button></div>
    <div class="stage">${worldHTML()}</div></div>
    <div class="at-side">
    ${
      S.selb
        ? `<div class="actionrow" role="status"><b>Bloco selecionado</b><button class="pill trash" onclick="erase(S.selb.i, S.selb.h)">${ic("trash")} Apagar</button></div>`
        : S.erased
          ? `<div class="actionrow" role="status"><b>Bloco apagado</b><button class="pill" onclick="undo()">${ic("undo")} Desfazer</button></div>`
          : `<p class="sub small layer-hint">Para apagar: segure o bloco, ou use Selecionar.</p>`
    }
    <div class="tools">${[
      ["place", "plus", "Colocar"],
      ["select", "box", "Selecionar"],
      ["paint", "brush", "Pintar"],
    ]
      .map(tool)
      .join(
        "",
      )}<button onclick="S.rot=Math.round(S.rot)+1;draw()">${ic("rotate")}Girar</button><button onclick="undo()">${ic("undo")}Desfazer</button></div>
    ${err()}${
      has.length
        ? CATS.map(([cat, title]) => {
            const list = has.filter((b) => b.cat === cat);
            return list.length
              ? `<p class="tag mt">${title.toUpperCase()}</p><div class="inv">${list.map((b) => `<button class="${S.blk === b.id ? "on" : ""}" aria-pressed="${S.blk === b.id}" data-blk="${b.id}" onclick="S.blk=${b.id};draw()">${cubeIcon(b)}${b.name} ×${S.inv[b.id] - used(b.id)}</button>`).join("")}</div>`
              : "";
          }).join("")
        : `<div class="note">Você ainda não tem blocos. Faça atividades, ganhe cristais e compre na loja.</div><button class="btn" onclick="go('shop')">Ir para a loja</button>`
    }</div>`;
  },

  avatar: () => `<h1>Meu personagem</h1><p class="sub">Monte do seu jeito.</p>
    <div class="av-preview"><div class="avatar big">${avatarSVG(S.av)}</div></div>
    ${Object.entries(PARTS)
      .map(
        ([k, [title, list, color]]) =>
          `<p class="tag mt">${title.toUpperCase()}</p><div class="chips">${list
            .map((o, i) =>
              color
                ? `<button class="swatch ${S.av[k] === i ? "on" : ""}" style="background:${o}" aria-label="${title} ${i + 1}" aria-pressed="${S.av[k] === i}" onclick="setAv('${k}',${i})"></button>`
                : `<button class="chip ${S.av[k] === i ? "on" : ""}" aria-pressed="${S.av[k] === i}" onclick="setAv('${k}',${i})">${o[0]}</button>`,
            )
            .join("")}</div>`,
      )
      .join("")}
    ${err()}<button class="btn" onclick="saveAvatar()">Salvar personagem</button><button class="btn alt" onclick="go('settings')">Cancelar</button>`,

  // Configurações: nada pesado no topo; nível e XP ficam discretos no fim
  settings: () => {
    const st = S.u.settings || {},
      len = st.sessionLength || "medium",
      seg = ([v, l]) =>
        `<button class="chip ${len === v ? "on" : ""}" aria-pressed="${len === v}" onclick="setSet('sessionLength','${v}')">${l}</button>`;
    return `<h1>Configurações</h1>
    <div class="acct"><button class="avatar sm" aria-label="Editar personagem" onclick="go('avatar')">${avatarSVG(S.u.avatar)}</button><div><b>${esc(S.u.name)}</b><small class="sub">${esc(S.u.email || (S.acct ? "Acompanhado por " + S.acct.name : ""))}</small></div></div>
    ${err()}
    <h2 class="mt">Como você prefere estudar?</h2>
    <div class="chips">${[
      ["short", "Curto"],
      ["medium", "Médio"],
      ["long", "Longo"],
    ]
      .map(seg)
      .join("")}</div>
    <p class="sub">Curto: 3 a 5 atividades · Médio: 6 a 8 · Longo: 10 ou mais. Você pode mudar quando quiser.</p>
    <h2 class="mt">Conforto</h2>
    ${sw("reducedMotion", "Animações reduzidas", "Menos movimento na tela.", !!st.reducedMotion)}
    ${sw("sound", "Sons suaves", "Sons curtos nas respostas.", st.sound !== false)}
    ${sw("textSize", "Texto maior", "Letras um pouco maiores.", st.textSize === "g")}
    <h2 class="mt">Seus interesses</h2><div class="chips">${
      S.u.tags
        .filter((t) => S.meta[t])
        .map(
          (t) =>
            `<span class="chip on">${t === S.u.theme_main ? ic("star") : ""}${esc(S.meta[t])}${t === S.u.theme_main ? " · principal" : ""}</span>`,
        )
        .join("") || '<p class="sub">Nenhum interesse escolhido ainda.</p>'
    }</div>
    <button class="btn alt" onclick="go('interests')">Editar interesses e duração</button>
    <button class="btn alt" onclick="go('avatar')">Personalizar personagem</button>
    ${
      S.acct && S.acct.role === "guardian"
        ? `<h2 class="mt">Perfis que você acompanha</h2><div class="chips">${S.profiles.map((p) => `<button class="chip ${p.id === S.u.id ? "on" : ""}" aria-pressed="${p.id === S.u.id}" onclick="switchP(${p.id})">${esc(p.name)}</button>`).join("")}</div>
    <button class="btn alt" onclick="addProfile()">Adicionar perfil</button><button class="btn alt" onclick="delProfile(${S.u.id})">Excluir este perfil</button>`
        : ""
    }
    <h2 class="mt">Conta</h2>
    ${S.inst ? `<button class="btn alt" onclick="installApp()">${ic("download")} Instalar na tela inicial</button>` : ""}
    <button class="btn alt" onclick="logout()">Sair</button>
    <p class="sub center mt small">Nível ${Math.floor(S.u.xp / 100) + 1} · ${S.u.xp} XP</p>
    <button class="link" onclick="delAccount()">Excluir minha conta e meus dados</button>`;
  },
};

// salva uma preferência e aplica na hora
async function setSet(k, v) {
  const r = await api("settings", { settings: { [k]: v } });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.err = "";
  S.u.settings = { ...S.u.settings, [k]: v };
  applyPrefs(S.u.settings);
  draw();
}

// ===== Instalação (PWA) e modo offline =====
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  S.inst = e;
  if (S.view === "settings" && S.u) draw();
});
addEventListener("appinstalled", () => {
  S.inst = null;
  if (S.view === "settings" && S.u) draw();
});
async function installApp() {
  if (!S.inst) return;
  S.inst.prompt();
  try {
    await S.inst.userChoice;
  } catch (e) {}
  S.inst = null;
  draw();
}
if ("serviceWorker" in navigator)
  addEventListener("load", () =>
    navigator.serviceWorker.register("sw.js").catch(() => {}),
  );

// ===== Login com Google =====
function initGoogle(n = 0) {
  const el = $("#g");
  if (!el || !S.gid) return;
  if (!(window.google && google.accounts && google.accounts.id)) {
    if (n < 20) setTimeout(() => initGoogle(n + 1), 300); // o script do Google ainda está carregando
    return;
  }
  google.accounts.id.initialize({ client_id: S.gid, callback: onGoogle });
  google.accounts.id.renderButton(el, {
    theme: "outline",
    size: "large",
    width: Math.min(330, innerWidth - 40),
    text: "continue_with",
    locale: "pt-BR",
  });
}
async function onGoogle(resp) {
  const r = await api("google", { credential: resp.credential });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  resetLocal();
  go("trail"); // se o cadastro estiver incompleto, o go leva para as telas de cadastro
}

async function auth() {
  const d = { name: $("#n")?.value, email: $("#e").value, pass: $("#p").value },
    r = await api(S.reg ? "register" : "login", d);
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  resetLocal();
  go("trail");
}
const logout = async () => {
  await flush();
  await api("logout");
  S.u = null;
  S.acct = null;
  S.step = null;
  resetLocal();
  applyPrefs({});
  go("auth");
};

// ===== Cadastro, perfis e exclusão de dados =====
async function setup(a, d, first) {
  keep();
  const r = await api(a, d);
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.ck = false;
  S.f = {};
  S.err = "";
  await load();
  if (S.step) {
    S.view = "setup";
    return draw(true);
  }
  go(first ? "interests" : "trail");
}
async function switchP(id) {
  await flush();
  const r = await api("switch", { id });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  resetLocal();
  go("settings");
}
const addProfile = () => {
  S.step = "child";
  S.view = "setup";
  S.ck = false;
  S.f = {};
  S.err = "";
  draw(true);
};
async function delProfile(id) {
  if (
    !confirm(
      "Apagar este perfil e tudo o que foi feito nele? Isso não pode ser desfeito.",
    )
  )
    return;
  const r = await api("delete_profile", { id });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  resetLocal();
  go("settings");
}
async function delAccount() {
  if (
    !confirm("Apagar sua conta e todos os dados? Isso não pode ser desfeito.")
  )
    return;
  const r = await api("delete_account", { confirm: true });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  S.acct = null;
  S.step = null;
  resetLocal();
  applyPrefs({});
  go("auth");
}

const pick = (k) => {
  S.sel.has(k) ? S.sel.delete(k) : S.sel.add(k);
  draw();
};
// vai para outra pergunta (foco no título, para quem usa leitor de tela ou teclado)
const intTo = (n) => {
  S.istep = n;
  S.err = "";
  draw(true);
  const h = app.querySelector("h1,h2");
  if (h) {
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
};
const intNext = () => {
  if (S.istep === 0) {
    S.intSkip = false;
    if (S.sel.size > 1) {
      if (!S.sel.has(S.main)) S.main = null;
      return intTo(1);
    }
    S.main = [...S.sel][0] || null; // 0 ou 1 interesse: não precisa escolher o principal
    return intTo(2);
  }
  if (!S.main) {
    S.err = "Escolha um para continuar.";
    return draw();
  }
  intTo(2);
};
const intSkip = () => {
  S.intSkip = true;
  intTo(2);
};
const intBack = () =>
  intTo(S.istep === 2 && S.sel.size > 1 && !S.intSkip ? 1 : 0);
async function intSave() {
  if (!S.intSkip) {
    const r = await api("interests", { tags: [...S.sel], main: S.main });
    if (r.error) {
      S.err = r.error;
      return draw();
    }
  }
  const r2 = await api("settings", { settings: { sessionLength: S.len } });
  if (r2.error) {
    S.err = r2.error;
    return draw();
  }
  S.err = "";
  go("trail");
}
// etapa concluída: 5 exercícios feitos (ou todas as perguntas, para quem já tinha concluído antes)
const lessonDone = (l) => {
  const quiz = l.filter((a) => a.type === "quiz");
  return (
    l.filter((a) => a.done).length >= Math.min(5, l.length) ||
    (quiz.length > 0 && quiz.every((a) => a.done))
  );
};
const lessonsOf = (s) => {
  const L = {};
  S.feed
    .filter((a) => a.subject === s)
    .forEach((a) => (L[a.lesson] ??= []).push(a));
  return Object.values(L).map((x) =>
    x.sort((p, q) => p.pos - q.pos || p.id - q.id),
  );
};
// trilha na ordem das lições (como um caminho)
const pathOf = (s) => lessonsOf(s).sort((x, y) => x[0].lesson - y[0].lesson);
// exercícios por etapa conforme a duração escolhida
const STEPS = { short: 5, medium: 6, long: 8 };
// abre uma missão; se já estava concluída, vira revisão (volta às etapas antigas da trilha)
const start = (k) => {
  const all = pathOf(S.subject)[k],
    practice = lessonDone(all),
    n = STEPS[((S.u || {}).settings || {}).sessionLength] || STEPS.medium,
    // quem pausou continua de onde parou
    count = practice ? n : n - all.filter((a) => a.done).length,
    // quem gosta de jogos recebe mais minijogos; depois pesam as tags em comum com os interesses
    rank = (a) => (S.u.theme_main === "games" && a.type === "quiz" ? 1 : 0),
    items = (practice ? [...all] : all.filter((a) => !a.done))
      .sort((x, y) => rank(x) - rank(y) || y.score - x.score || x.pos - y.pos)
      .slice(0, count)
      .sort((x, y) => x.pos - y.pos);
  S.les = {
    items,
    i: 0,
    cr: 0,
    xp: 0,
    ok: 0,
    practice,
    video: (
      all.find((a) => a.video && a.video.rec) ||
      all.find((a) => a.video) ||
      {}
    ).video,
  };
  resetExercise();
  // quem prefere assistir já vê o vídeo aberto antes da etapa (ele só toca se a pessoa apertar)
  S.vidOpen = S.u.theme_main === "videos" && !!S.les.video;
  S.view = "act";
  draw();
};
const nextStep = () => {
  // etapas longas têm uma pausa natural na metade
  if (S.les.items.length >= 7 && S.les.i === 3 && !S.les.rest) {
    S.les.rest = true;
    return draw(true);
  }
  S.les.rest = false;
  S.les.i++;
  resetExercise();
  draw(true);
};
async function finish() {
  await load();
  if (S.les.practice) return go("trail");
  S.view = "reward";
  draw();
}
const hint = () =>
  alert(
    "Leia com calma e elimine as opções que parecem erradas. Não há limite de tempo.",
  );
// ===== Torre: opcional, calma, só comparada consigo mesma =====
const floorsTxt = (n) => `${n} ${n === 1 ? "andar" : "andares"}`;
function towerView() {
  const t = S.tw,
    blocks = Array.from(
      { length: t.floors },
      (_, i) => `<i>${t.floors - i}</i>`,
    ).join("");
  // risco sempre visível antes da decisão: 10 quadrados, os marcados (!) são as chances de balançar
  const chances = t.risk / 10,
    risk = `<div class="risk" role="img" aria-label="Chance de cair: ${chances} em 10">${Array.from({ length: 10 }, (_, i) => `<i class="${i < chances ? "bad" : ""}">${i < chances ? "!" : ic("check")}</i>`).join("")}</div>
    <p class="center"><b>${chances ? `Chance de cair: ${chances} em 10` : "Sem chance de cair"}</b></p>`;
  let body;
  if (t.pending)
    body = `<div class="note"><b>A torre balançou.</b><br>Tudo bem. Escolha com calma, não há tempo.</div>
    ${
      S.twAsk
        ? `<div class="note"><b>Usar ${t.cost} cristais para segurar a torre?</b><br>Você tem ${S.u.crystals}. Vale 1 vez por torre e 1 vez por semana.</div>
      <button class="btn" onclick="tower('tower_save',{confirm:true})">Sim, usar ${t.cost}</button><button class="btn alt" onclick="S.twAsk=false;draw()">Não usar</button>`
        : `<button class="btn" onclick="tower('tower_accept')">Deixar cair e receber ${t.fall}</button>
      ${t.can_save && S.u.crystals >= t.cost ? `<button class="btn alt" onclick="S.twAsk=true;draw()">Segurar a torre (${t.cost} cristais)</button>` : ""}`
    }`;
  else {
    const full = t.floors >= t.max;
    body = `${
      t.floors
        ? `<div class="deal"><div><b>Recolher agora</b><span>${ic("gem")} ${t.pot}</span><small>garantido</small></div>
      ${full ? "" : `<div><b>Mais um andar</b><span>${ic("gem")} ${t.next}</span><small>se cair: ${t.fall}</small></div>`}</div>`
        : ""
    }
    ${full ? '<div class="note">Torre completa!</div>' : t.ready ? `${risk}<button class="btn" onclick="tower('tower_build')">Colocar um andar</button>` : `<div class="note">Cumpra a meta de um dia para ganhar um andar. Sua torre espera por você.</div>`}
    ${t.floors ? `<button class="btn alt" onclick="tower('tower_collect')">Parar e recolher ${t.pot}</button>` : ""}`;
  }
  return `${head("Torre", "Um desafio opcional, só seu.", "think")}
  <div class="row mt"><div class="pill">${ic("layers")} ${floorsTxt(t.floors)}</div><div class="pill">${ic("trophy")} Seu recorde: ${t.record}</div></div>
  <div class="towerbox ${t.pending ? "lean" : ""}" role="img" aria-label="Torre com ${floorsTxt(t.floors)}">${blocks || "<span class='sub'>Sem andares ainda</span>"}<b class="ground"></b></div>
  ${t.ready ? `<p class="center sub">Andares prontos para colocar: ${t.ready}</p>` : ""}
  ${S.twMsg ? `<div class="note" role="status">${S.twMsg}</div>` : ""}${err()}${body}
  <p class="sub small mt">A Torre é opcional. Trilha, meta, blocos e Ateliê nunca são afetados.</p>`;
}
async function tower(action, data) {
  if (S.twBusy) return;
  S.twBusy = true;
  const r = await api(action, data);
  S.twBusy = false;
  S.twAsk = false;
  S.twMsg = r.error
    ? ""
    : {
        up: "Andar colocado!",
        wobble: "",
        saved: "A torre ficou de pé.",
        collected: `Você recolheu ${r.pay} cristais.`,
        fell: `A torre desceu. Você recebeu ${r.pay} cristais.`,
      }[r.result];
  await load();
  S.err = r.error || "";
  draw();
}

async function buy(id) {
  const r = await api("buy", { id });
  S.err = r.error || "";
  await load();
  draw();
  if (!r.error) flashBuy(`[data-buy="${id}"]`);
}
async function buyUpgrade(type) {
  await flush();
  // o terreno só pode ser ampliado com a construção já salva no servidor
  if (S.unsaved) await saveWorld(true);
  if (S.unsaved) return draw();
  const r = await api("upgrade", { type });
  await load();
  if (!r.error) {
    S.hist = []; // o desfazer antigo usa o tamanho anterior
    S.falls = {};
  }
  S.err = r.error || "";
  draw();
  if (!r.error) flashBuy(`[data-up="${type}"]`);
}
// botão pisca em verde por 1s após a compra
function flashBuy(selector) {
  const b = app.querySelector(selector);
  if (!b) return;
  const t = b.innerHTML;
  b.classList.add("bought");
  b.innerHTML = `${ic("check")} Comprado`;
  setTimeout(() => {
    if (b.isConnected) {
      b.classList.remove("bought");
      b.innerHTML = t;
    }
  }, 1000);
}
const trim = (c) => {
  while (c.length && c[c.length - 1] == null) c.pop();
};
// direção de cada face no mundo: [linha, coluna, altura]
const DIRS = {
  t: [0, 0, 1],
  fr: [1, 0, 0],
  bk: [-1, 0, 0],
  rt: [0, 1, 0],
  lf: [0, -1, 0],
};
// apagar um bloco (lixeira, segurar, clique duplo ou tecla Delete): sempre com "Desfazer"
function erase(i, h) {
  const c = S.build[i];
  if (!c || c[h] == null) return;
  S.hist.push(JSON.stringify(S.build));
  c[h] = null;
  delete S.falls[i + "-" + h];
  trim(c);
  S.selb = null;
  S.erased = true;
  S.err = "";
  queueSave();
  draw();
}
let lastTap = { key: "", t: 0 },
  pointer = "",
  hold = null,
  held = false;
function cell(i, e) {
  const c = S.build[i],
    id = S.blk,
    used = S.build.reduce((n, x) => n + x.filter((y) => y === id).length, 0),
    ok = id && used < (S.inv[id] || 0),
    f = e && e.target.closest ? e.target.closest(".f") : null, // face clicada
    fh = f ? +f.parentElement.dataset.h : null,
    dir = f ? [...f.classList].find((k) => DIRS[k]) : null,
    at = f ? fh : c.length - 1; // bloco alvo ao remover / pintar (teclado = topo)
  S.err = "";
  S.erased = false;
  if (S.tool === "select") {
    const key = i + "-" + at,
      twice =
        pointer === "mouse" &&
        lastTap.key === key &&
        Date.now() - lastTap.t < 400;
    lastTap = { key, t: Date.now() };
    if (twice) return erase(i, at);
    S.selb = c[at] != null ? { i, h: at } : null;
    return draw();
  }
  const n = S.u.area,
    maxh = S.u.maxh;
  const snap = () => {
    S.hist.push(JSON.stringify(S.build));
    queueSave();
  };
  if (S.tool === "place") {
    let j = i,
      h = e ? 0 : c.length; // chão = altura 0; teclado = topo da pilha
    if (f && dir) {
      const [dr, dc, dh] = DIRS[dir],
        r = Math.floor(i / n) + dr,
        k = (i % n) + dc;
      if (r < 0 || r >= n || k < 0 || k >= n) {
        S.err = "Fora da área de construção.";
        return draw();
      }
      j = r * n + k;
      h = fh + dh;
    }
    const t = S.build[j];
    if (!ok) S.err = "Sem blocos desse tipo. Compre mais na loja.";
    else if (h >= maxh)
      S.err = `Altura máxima: ${maxh} blocos. Veja as melhorias na loja.`;
    else if (t[h] != null) S.err = "Já existe um bloco aí.";
    else {
      snap();
      while (t.length < h) t.push(null);
      t[h] = id;
      S.falls[j + "-" + h] = Date.now();
    }
  } else if (c[at] == null) S.err = "Clique em um bloco para pintar.";
  else if (!ok) S.err = "Sem blocos desse tipo. Compre mais na loja.";
  else {
    snap();
    c[at] = id;
  }
  draw();
}
const tool = (t) => {
  S.tool = t;
  S.selb = null;
  draw();
};
const undo = () => {
  S.selb = null;
  S.erased = false;
  if (S.hist.length) {
    S.build = JSON.parse(S.hist.pop());
    S.falls = {};
    queueSave();
  }
  draw();
};
async function saveWorld(silent) {
  clearTimeout(saveT);
  saveT = null;
  const r = await api("save", { build: S.build, name: S.world });
  S.unsaved = !!r.error;
  S.err = r.error || "";
  if (!silent || (r.error && S.view === "atelier")) draw();
  if (!silent && !r.error) alert("Seu mundo foi salvo!");
}

// Arrastar o mundo (mouse ou dedo) para mudar o ângulo. Clique simples continua colocando/removendo/pintando.
const PX_TURN = 220; // pixels arrastados para girar 90°
let drag = null,
  wasDrag = false;
app.addEventListener("pointerdown", (e) => {
  const st = e.target.closest(".stage");
  if (!st || (e.pointerType === "mouse" && e.button !== 0)) return;
  const b = st.getBoundingClientRect();
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    r: S.rot,
    t: S.tilt,
    // arrastar pela metade de baixo inverte o sentido do giro (como girar um prato)
    dir: e.clientY > b.top + b.height / 2 ? -1 : 1,
    on: false,
    st,
  };
});
addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!drag.on) {
    if (Math.hypot(dx, dy) < 6) return; // abaixo disso ainda é um clique
    drag.on = true;
    drag.st.classList.add("drag");
    try {
      drag.st.setPointerCapture(e.pointerId);
    } catch (_) {}
  }
  S.rot = drag.r + (drag.dir * dx) / PX_TURN;
  S.tilt = Math.min(80, Math.max(30, drag.t - dy * 0.3)); // arrastar para baixo = visão mais de cima
  const w = drag.st.querySelector(".world");
  if (!w) return;
  w.style.transform = worldTransform();
  [
    ["--sfr", 90],
    ["--srt", 0],
    ["--sbk", 270],
    ["--slf", 180],
  ].forEach(([k, b]) => w.style.setProperty(k, shade(b)));
});
const endDrag = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.on) {
    drag.st.classList.remove("drag");
    wasDrag = true; // evita que o fim do arrasto conte como clique em um bloco
    setTimeout(() => (wasDrag = false), 60);
  }
  drag = null;
};
addEventListener("pointerup", endDrag);
addEventListener("pointercancel", endDrag);
app.addEventListener(
  "click",
  (e) => {
    if (wasDrag) {
      e.stopPropagation();
      e.preventDefault();
      wasDrag = false;
    }
  },
  true,
);

// Pressionar e segurar um bloco apaga (toque ou mouse). Arrastar para girar cancela.
const cancelHold = () => {
  clearTimeout(hold);
  hold = null;
};
app.addEventListener("pointerdown", (e) => {
  cancelHold();
  held = false;
  pointer = e.pointerType;
  const f = e.target.closest(".stage .blk .f");
  if (!f || e.button !== 0) return;
  const i = +f.closest(".cell").dataset.i,
    h = +f.parentElement.dataset.h,
    x = e.clientX,
    y = e.clientY;
  const move = (m) => {
    if (Math.hypot(m.clientX - x, m.clientY - y) >= 6) cancelHold();
  };
  const end = () => {
    cancelHold();
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", end);
    removeEventListener("pointercancel", end);
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
  hold = setTimeout(() => {
    held = true; // o soltar não conta como clique
    drag = null;
    erase(i, h);
  }, 550);
});
app.addEventListener(
  "click",
  (e) => {
    if (held && e.target.closest(".stage")) {
      held = false;
      e.stopPropagation();
    }
  },
  true,
);
app.addEventListener("contextmenu", (e) => {
  if (e.target.closest(".stage")) e.preventDefault();
});
app.addEventListener("keydown", (e) => {
  const c = e.target.closest(".cell");
  if (c && (e.key === "Delete" || e.key === "Backspace")) {
    e.preventDefault();
    erase(+c.dataset.i, S.build[+c.dataset.i].length - 1);
  }
});

// Arrastar um bloco do inventário até o mundo: um cubo acompanha o ponteiro e, ao soltar, o bloco é colocado ali.
let idrag = null,
  ghost = null;
// encerra o arrasto e tira o cubo da tela (também limpa o que tiver ficado preso)
function stopIDrag() {
  if (idrag?.on) {
    wasDrag = true; // o fim do arrasto não conta como clique no botão
    setTimeout(() => (wasDrag = false), 60);
  }
  idrag = null;
  ghost?.remove();
  ghost = null;
  document.body.classList.remove("dragging-blk");
}
app.addEventListener("pointerdown", (e) => {
  stopIDrag();
  const bt = e.target.closest(".inv button[data-blk]");
  if (!bt || (e.pointerType === "mouse" && e.button !== 0)) return;
  idrag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    blk: +bt.dataset.blk,
    touch: e.pointerType !== "mouse",
    on: false,
  };
});
addEventListener("pointermove", (e) => {
  if (!idrag || e.pointerId !== idrag.id) return;
  // botão do mouse já foi solto sem o navegador avisar (ex.: fora da janela): cancela
  if (!idrag.touch && !(e.buttons & 1)) return stopIDrag();
  const dx = e.clientX - idrag.x,
    dy = e.clientY - idrag.y;
  if (!idrag.on) {
    if (Math.hypot(dx, dy) < 8) return;
    if (idrag.touch && Math.abs(dx) > Math.abs(dy)) {
      idrag = null; // no toque, arrasto horizontal rola a lista de blocos
      return;
    }
    const b = S.blocks.find((x) => x.id === idrag.blk);
    if (!b) {
      idrag = null;
      return;
    }
    idrag.on = true;
    ghost = document.createElement("div");
    ghost.className = "ghost";
    ghost.innerHTML = cubeIcon(b);
    document.body.append(ghost);
    document.body.classList.add("dragging-blk");
  }
  ghost.style.left = e.clientX + "px";
  ghost.style.top = e.clientY + "px";
});
const endIDrag = (e) => {
  if (!idrag || e.pointerId !== idrag.id) return;
  const d = idrag;
  stopIDrag();
  if (!d.on) return;
  if (e.type === "pointercancel") return;
  const el = document.elementFromPoint(e.clientX, e.clientY),
    c = el && el.closest(".cell");
  if (!c) return;
  S.blk = d.blk;
  S.tool = "place";
  cell(+c.dataset.i, { target: el }); // mesma regra do clique: topo empilha, lateral coloca ao lado, chão começa
};
addEventListener("pointerup", endIDrag);
addEventListener("pointercancel", endIDrag);
// outras situações em que o "soltar" pode se perder
addEventListener("blur", stopIDrag);
addEventListener("contextmenu", stopIDrag);
addEventListener("keydown", (e) => e.key === "Escape" && stopIDrag());
app.addEventListener("dragstart", (e) => e.preventDefault()); // evita o arrasto nativo do navegador

load().then((ok) => ok && go("trail"));
draw();
