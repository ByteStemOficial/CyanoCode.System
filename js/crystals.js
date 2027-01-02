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
// joia hexagonal (mais alta que larga), lapidada; "empty" = espaço apagado; cls = classe extra (animações)
const HEX = "10,1 19,7 19,21 10,27 1,21 1,7";
const gem = (k, empty, cls = "") =>
  `<svg class="gem ${cls}" viewBox="0 0 20 28" aria-hidden="true"><polygon points="${HEX}" fill="${empty ? "none" : GEMS[k][1]}"/>${
    empty
      ? `<polygon class="slot-empty" points="${HEX}" fill="#dff3f5"/>`
      : '<polygon points="10,1 1,7 5,10.5 10,7" fill="#fff" opacity=".55"/><polygon points="1,7 1,21 5,17.5 5,10.5" fill="#fff" opacity=".25"/><polygon points="10,1 19,7 15,10.5 10,7" fill="#fff" opacity=".3"/><polygon points="19,7 19,21 15,17.5 15,10.5" fill="#000" opacity=".18"/><polygon points="19,21 10,27 10,21 15,17.5" fill="#000" opacity=".32"/><polygon points="10,27 1,21 5,17.5 10,21" fill="#000" opacity=".15"/><polygon points="10,7 15,10.5 15,17.5 10,21 5,17.5 5,10.5" fill="#fff" opacity=".2"/>'
  }</svg>`;
// maior nível que o total alcança
const levelOf = (n) => (split(n)[0] || [0])[0];

// quantidade de gemas por nível (índice = nível), a partir de um total
const counts = (n) => {
  const c = Array(9).fill(0);
  split(n).forEach(([k, q]) => (c[k] = q));
  return c;
};
// lista de níveis, do maior para o menor (a ordem em que as gemas aparecem na moldura)
const gemList = (c) => {
  const out = [];
  for (let k = 8; k >= 0; k--) for (let i = 0; i < c[k]; i++) out.push(k);
  return out;
};
// moldura horizontal: mostra todas as gemas (11 por linha), cada uma na cor do valor que representa.
// "born" = posição da gema que acabou de nascer de uma fusão
const SLOTS = 11; // mínimo de espaços; com mais gemas, abre novas linhas
const meterC = (c, born = -1) => {
  const have = gemList(c),
    label = c
      .map((q, k) => [k, q])
      .filter(([, q]) => q)
      .reverse()
      .map(([k, q]) => `${q} ${GEMS[k][0]}`)
      .join(", ");
  return `<div class="meter" role="img" aria-label="Suas gemas: ${label || "nenhuma"}">${Array.from({ length: Math.max(SLOTS, have.length) }, (_, i) => (i < have.length ? gem(have[i], false, i === born ? "born" : "") : gem(0, true))).join("")}</div>`;
};
const meter = (n) => meterC(counts(n));
const price = (n) =>
  `<span class="gems-only" role="img" aria-label="${split(n)
    .map(([k, q]) => `${q} ${GEMS[k][0]}`)
    .join(", ")}">${split(n)
    .map(([k, q]) => gem(k).repeat(q))
    .join("")}</span>`;

// ===== Ganho de cristais: as gemas voam até a moldura e a fusão acontece dentro dela =====
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const calmMotion = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.documentElement.classList.contains("calm");
const refreshMeters = () =>
  document
    .querySelectorAll(".cframe .meter")
    .forEach((m) => (m.outerHTML = meter(S.mshow ?? S.u.crystals)));
let gemTok = 0;
async function gainCrystals(n) {
  if (!n || n < 0) {
    S.mshow = null;
    return;
  }
  const tok = ++gemTok,
    old = S.u.crystals;
  S.u.crystals = old + n;
  let to = null;
  try {
    const m = document.querySelector(".cframe .meter");
    to = m && m.getBoundingClientRect();
  } catch (e) {}
  // sem moldura na tela, movimento reduzido ou ganho grande: só atualiza (nada quebra)
  if (!to || !to.width || n > 12 || calmMotion()) {
    S.mshow = null;
    return refreshMeters();
  }
  S.mshow = old;
  // de onde as gemas saem: do aviso de acerto (ou do meio da tela, se não achar)
  let sx = innerWidth / 2,
    sy = innerHeight * 0.7;
  try {
    const f = document.querySelector(".note.mrow");
    if (f) {
      const r = f.getBoundingClientRect();
      sx = r.left + 40;
      sy = r.top + r.height / 2;
    }
  } catch (e) {}
  const tx = to.left + to.width / 2,
    ty = to.top + to.height / 2,
    els = Array.from({ length: n }, () => {
      const e = document.createElement("div");
      e.className = "flygem";
      e.setAttribute("aria-hidden", "true");
      e.innerHTML = gem(0);
      document.body.append(e);
      return e;
    });
  const anims = els.map((e, i) =>
    e.animate(
      [
        { transform: `translate(${sx}px,${sy}px) scale(.5)`, opacity: 0 },
        {
          transform: `translate(${(sx + tx) / 2}px,${Math.min(sy, ty) - 40}px) scale(1.1)`,
          opacity: 1,
          offset: 0.45,
        },
        { transform: `translate(${tx}px,${ty}px) scale(.7)`, opacity: 0.9 },
      ],
      {
        duration: 750,
        delay: i * 90,
        easing: "cubic-bezier(.3,.7,.4,1)",
        fill: "both",
      },
    ),
  );
  await Promise.all(anims.map((a) => a.finished.catch(() => {})));
  els.forEach((e) => e.remove());
  if (tok !== gemTok) return;
  // dentro da moldura: as gemas entram sem juntar e, depois, cada 5 iguais se unem em 1 do próximo nível
  const c = counts(old);
  c[0] += n;
  const put = (born = -1) => {
    const m = document.querySelector(".cframe .meter");
    if (!m) return false;
    m.outerHTML = meterC(c, born);
    return true;
  };
  if (!put()) {
    S.mshow = null;
    return;
  }
  await sleep(450);
  for (let guard = 0; guard < 10; guard++) {
    const j = c.findIndex((q, k) => k < 8 && q >= 5);
    if (j < 0) break;
    const m = document.querySelector(".cframe .meter");
    if (!m || tok !== gemTok) break;
    const start = c.slice(j + 1).reduce((a, b) => a + b, 0),
      gs = [...m.querySelectorAll(".gem")].slice(start, start + 5),
      rc = gs.map((g) => g.getBoundingClientRect()),
      mid = rc[2];
    if (!mid) break;
    gs.forEach((g, i) =>
      g.animate(
        [
          { transform: "none", opacity: 1 },
          {
            transform: `translate(${mid.left - rc[i].left}px,${mid.top - rc[i].top}px) scale(.3)`,
            opacity: 0,
          },
        ],
        { duration: 520, easing: "ease-in", fill: "forwards" },
      ),
    );
    await sleep(560);
    if (tok !== gemTok) return;
    c[j] -= 5;
    c[j + 1]++;
    put(c.slice(j + 2).reduce((a, b) => a + b, 0) + c[j + 1] - 1);
    await sleep(500);
  }
  if (tok !== gemTok) return;
  S.mshow = null;
  refreshMeters();
}
// a fusão agora acontece dentro da moldura (gainCrystals); aqui só guardamos o último saldo visto
const checkFusion = () => {
  S.seen[S.u.id] = S.u.crystals;
};

// ===== Tema dos destaques (um só: o tema principal). Só muda ícones e desenhos, nunca posições ou botões. =====
const THEMES = {
  games: { icon: "games", pic: "gamepad" },
  videos: { icon: "circlePlay", pic: "play" },
  music: { icon: "music", pic: "note" },
  space: { icon: "rocket", pic: "rocket", many: "foguetes" },
  animals: { icon: "paw", pic: "paw", many: "patinhas" },
  dinos: { icon: "dino", pic: "dino", many: "dinossauros" },
  building: { icon: "crane", pic: "crane", many: "guindastes" },
  trains: { icon: "train", pic: "train", many: "trens" },
  sports: { icon: "trophy", pic: "ball", many: "bolas" },
  nature: { icon: "leaf", pic: "tree", many: "árvores" },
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
