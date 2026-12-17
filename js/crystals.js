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
  <div class="gems">${split(S.u.crystals)
    .map(([k, q]) => `<span class="gemchip">${gem(k)}<b>${q}</b> ${GEMS[k][0]}</span>`)
    .join("") || '<span class="sub">Nenhum ainda.</span>'}</div>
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
  o.setAttribute("aria-label", `5 cristais ${GEMS[k - 1][0]} viram 1 cristal ${GEMS[k][0]}`);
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
    return { errors: 0, stops: 0, ...JSON.parse(localStorage.getItem(signalKey())) };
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
