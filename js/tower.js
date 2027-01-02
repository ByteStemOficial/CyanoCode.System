// ===== Torre: opcional, calma, só comparada consigo mesma =====
// HUD minimalista: a torre (com o cenário atrás), o andar atual e o recorde. Embaixo, só as ações.
// Os valores de prêmio vêm do servidor (lib/tower.php): prêmio = BASE × andares × (1 + K × andares).
const floorsTxt = (n) => `${n} ${n === 1 ? "andar" : "andares"}`;

// ===== Peças da torre (SVG inline, estilo medieval) =====
// Térreo (andar 1): porta e tochas. Andares de cima repetem 4 tipos, com tudo preso na parede de pedra:
// 2 seteiras e lanternas · 3 galeria de pedra · 4 escudos · 5 estandartes
const TW_TYPES = 4;
const TW_H = 60; // altura (px) de um andar na escala 1
const TW_CAP_H = 78; // topo (ameias) + espaço da bandeira, na escala 1
const twTypeOf = (f) => (f === 1 ? 1 : ((f - 2) % TW_TYPES) + 2);
// Definições compartilhadas (pedra, madeira, sombra, brilho das tochas): declaradas uma vez por tela
const TW_DEFS = `<svg class="tw-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  <pattern id="twStone" width="24" height="12" patternUnits="userSpaceOnUse">
    <rect width="24" height="12" fill="#bdb6a8"/>
    <rect x="2" y="2" width="8" height="2" fill="#cfc9bc" opacity=".7"/><rect x="14" y="8" width="8" height="2" fill="#cfc9bc" opacity=".7"/>
    <rect x="13" y="2" width="6" height="2" fill="#a59e90" opacity=".6"/><rect x="3" y="8" width="5" height="2" fill="#a59e90" opacity=".6"/>
    <path d="M0 .5H24M0 6.5H24M.5 0V6M12.5 6V12" stroke="#8f887c" stroke-width="1" fill="none"/>
  </pattern>
  <linearGradient id="twShade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>
  <linearGradient id="twWood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#a8692f"/><stop offset="1" stop-color="#6e4220"/></linearGradient>
  <radialGradient id="twGlow"><stop offset="0" stop-color="#ffb23d" stop-opacity=".6"/><stop offset="1" stop-color="#ffb23d" stop-opacity="0"/></radialGradient>
</defs></svg>`;
// base de todo andar (120 × 58): corpo de pedra no miolo (x 18 a 102), com a cornija de baixo mais larga que a parede
const twWall = `<rect x="18" width="84" height="58" fill="url(#twStone)"/><rect x="18" width="84" height="58" fill="url(#twShade)"/>
  <path d="M26 0V58M94 0V58" stroke="#8f887c" stroke-width="1" opacity=".5"/>
  <rect x="16" width="88" height="3" rx="1" fill="#d8d2c4"/>
  <rect x="13" y="51" width="94" height="7" rx="1.5" fill="#a39c8f"/><rect x="13" y="51" width="94" height="1.6" fill="#cfc9bc"/><rect x="13" y="56" width="94" height="2" fill="#6f695e"/>`;
// tocha de parede: placa de ferro na pedra, haste e copo com a chama (tudo em cima da parede)
const twTorch = (x, d) =>
  `<circle cx="${x}" cy="17" r="15" fill="url(#twGlow)" class="tw-glow" style="animation-delay:${d}s"/>
   <rect x="${x - 3.5}" y="38" width="7" height="8" rx="1.6" fill="#2c2a28"/><circle cx="${x}" cy="42" r="1.2" fill="#6f695e"/>
   <rect x="${x - 1.7}" y="27" width="3.4" height="14" rx="1.2" fill="#3a2a1c"/><path d="M${x - 5} 28h10l-2.4-5.6h-5.2z" fill="#2c2a28"/>
   <g class="tw-fl" style="animation-delay:${d}s"><path d="M${x} 9c5 5.5 6.5 9.5 0 14c-6.5-4.5-5-8.5 0-14z" fill="#ff8a1f"/><path d="M${x} 14.5c2.6 3 3 5 0 7.6c-3-2.6-2.6-4.6 0-7.6z" fill="#ffe27a"/></g>`;
const twSlit = (x, y, w, h) =>
  `<rect x="${x - 1.5}" y="${y - 1.5}" width="${w + 3}" height="${h + 3}" rx="${(w + 3) / 2}" fill="#6f695e"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="#25221f"/>`;
// lanterna pendurada: a viga de ferro sai da parede (w = borda da parede), a corrente e a lanterna ficam na ponta de fora
const twLamp = (x, w, d) => {
  const e = x + (x < w ? -3.5 : 3.5);
  return `<path d="M${w} 23L${x} 12.5" stroke="#2c2a28" stroke-width="2.2" stroke-linecap="round"/>
   <path d="M${w} 12H${e}" stroke="#2c2a28" stroke-width="3.6" stroke-linecap="round"/>
   <g class="tw-ch" style="animation-delay:${d}s"><path d="M${x} 13V32" stroke="#2c2a28" stroke-width="2.4" stroke-dasharray="4 2"/><circle cx="${x}" cy="34.5" r="3" fill="none" stroke="#2c2a28" stroke-width="2.2"/>
   <circle cx="${x}" cy="46" r="12" fill="url(#twGlow)" class="tw-glow" style="animation-delay:${d}s"/>
   <path d="M${x - 6} 43l6-5 6 5z" fill="#2c2a28"/><rect x="${x - 5}" y="43" width="10" height="9" fill="#ffd66b" stroke="#2c2a28" stroke-width="1.6"/><path d="M${x} 43v9M${x - 5} 47.5h10" stroke="#2c2a28" stroke-width="1"/><rect x="${x - 6.5}" y="52" width="13" height="2.6" rx="1" fill="#2c2a28"/></g>`;
};
// escudo pendurado num prego, preso na face da parede (balança de leve)
const twShield = (x, d) =>
  `<g transform="translate(${x} 0)"><circle cx="11" cy="5" r="1.7" fill="#2c2a28"/><g class="tw-sh" style="animation-delay:${d}s"><path d="M0 6h22v17c0 11-7 16-11 18C7 39 0 34 0 23z" fill="#b8453c" stroke="#3a2a2a" stroke-width="1.5" stroke-linejoin="round"/>
   <path d="M11 6v35M0 20h22" stroke="#8c8a86" stroke-width="3"/><circle cx="11" cy="20" r="3.4" fill="#d9d4c8" stroke="#3a2a2a" stroke-width="1"/></g></g>`;
// estandarte longo, preso numa haste que atravessa a quina da parede
const twBanner = (x, d) =>
  `<g transform="translate(${x} 0)"><rect x="-3" y="3" width="28" height="3.4" rx="1.7" fill="#3a2a1c"/>
   <g class="tw-bn" style="animation-delay:${d}s"><path d="M0 6h22v43l-11-8-11 8z" fill="#8a3d3a" stroke="#3a2a2a" stroke-width="1.2" stroke-linejoin="round"/><path d="M11 12v22" stroke="#d9b45a" stroke-width="2.6" stroke-linecap="round"/><path d="M5 40l6 4 6-4" stroke="#d9b45a" stroke-width="1.6" fill="none"/></g></g>`;
const TW_FLOORS = [
  // 1 (térreo): porta de madeira com arco de pedra e duas tochas na parede, uma de cada lado
  `${twWall}<path d="M43 58V32a17 17 0 0 1 34 0V58z" fill="#6f695e"/><path d="M47 58V33a13 13 0 0 1 26 0V58z" fill="url(#twWood)"/>
   <path d="M54 22V58M60 20V58M66 22V58" stroke="#4d2d14" stroke-width="1.2"/><path d="M47 36H73M47 47H73" stroke="#2c2a28" stroke-width="2.6"/>
   <circle cx="68" cy="43" r="2.2" fill="none" stroke="#2c2a28" stroke-width="1.6"/>${twTorch(30, 0)}${twTorch(90, 0.35)}`,
  // 2: seteiras e, nas laterais, vigas que saem da parede com lanternas penduradas
  `${twWall}${twSlit(57, 6, 6, 16)}<rect x="55" y="12.5" width="10" height="2.4" fill="#6f695e"/>${twSlit(35, 14, 4, 24)}${twSlit(81, 14, 4, 24)}${twLamp(6, 18, 0)}${twLamp(114, 102, 0.7)}`,
  // 3: galeria de pedra que avança além da parede, com ameias e mata-cães
  `${twWall}<g fill="url(#twStone)" stroke="#8f887c" stroke-width="1">${[8, 24, 40, 56, 72, 88, 104].map((x) => `<rect x="${x}" y="2" width="8" height="8"/>`).join("")}</g>
   <rect x="8" y="9" width="104" height="5" rx="1" fill="#d8d2c4" stroke="#8f887c" stroke-width="1"/>
   <rect x="10" y="14" width="100" height="23" fill="url(#twStone)" stroke="#8f887c" stroke-width="1"/><rect x="10" y="14" width="100" height="23" fill="url(#twShade)"/>
   ${[22, 39, 60, 81, 98].map((x) => `<path d="M${x - 6} 34V25a6 6 0 0 1 12 0v9z" fill="#6f695e"/><path d="M${x - 3.6} 34V25a3.6 3.6 0 0 1 7.2 0v9z" fill="#25221f"/>`).join("")}
   <rect x="8" y="36" width="104" height="4" rx="1" fill="#a39c8f"/>
   ${[15, 33, 51, 69, 87, 105].map((x) => `<path d="M${x - 5} 40h10v4h-2.5v4h-5v-4H${x - 5}z" fill="#a39c8f" stroke="#6f695e" stroke-width=".8"/>`).join("")}`,
  // 4: dois escudos pendurados na face da parede, com uma seteira no meio
  `${twWall}${twSlit(57, 6, 6, 16)}${twShield(23, 0)}${twShield(75, 0.8)}`,
  // 5: estandartes compridos nas laterais e janela em arco
  `${twWall}<path d="M51.5 22V13a8.5 8.5 0 0 1 17 0V22z" fill="#6f695e"/><path d="M54.5 22V13.5a5.5 5.5 0 0 1 11 0V22z" fill="#25221f"/>${twBanner(6, 0)}${twBanner(92, 1)}`,
];
// topo: cinco ameias (a do meio segura a haste), cornija e bandeira que balança (a haste passa do topo do desenho)
const TW_CAP = `<svg viewBox="0 0 100 40" class="tw-cap-svg" aria-hidden="true" focusable="false">
  <path d="M50 6V-30" stroke="#3a2a1c" stroke-width="2.4" stroke-linecap="round"/><circle cx="50" cy="-31" r="2.4" fill="#d9b45a"/>
  <g class="tw-flag"><path d="M51 -29h26l-7 6 7 6H51z" fill="#00b8c8" stroke="#00828f" stroke-width="1.2" stroke-linejoin="round"/></g>
  <g fill="url(#twStone)" stroke="#8f887c" stroke-width="1"><rect x=".25" y="4" width="13.5" height="14"/><rect x="21.75" y="4" width="13.5" height="14"/><rect x="43.25" y="4" width="13.5" height="14"/><rect x="64.75" y="4" width="13.5" height="14"/><rect x="86.25" y="4" width="13.5" height="14"/></g>
  <g fill="#000" opacity=".16"><rect x=".25" y="4" width="13.5" height="14"/><rect x="21.75" y="4" width="13.5" height="14"/><rect x="43.25" y="4" width="13.5" height="14"/><rect x="64.75" y="4" width="13.5" height="14"/><rect x="86.25" y="4" width="13.5" height="14"/></g>
  <rect x="46.6" y="1.6" width="6.8" height="4.4" rx="1.2" fill="#4a463f" stroke="#2c2a28" stroke-width=".8"/>
  <rect y="18" width="100" height="14" fill="url(#twStone)"/><rect y="18" width="100" height="14" fill="url(#twShade)"/><rect y="18" width="100" height="2" fill="#d8d2c4"/>
  <path d="M3 32h94l-5 8H8z" fill="#7d776b"/><path d="M14 32v8M30 32v8M46 32v8M62 32v8M78 32v8M90 32v8" stroke="#6f695e" stroke-width="1"/>
</svg>`;
// animação do andar novo: tijolos sendo assentados de baixo para cima, fumaça com brilhos e, por fim, o topo surge
const twBuild = () => {
  const cols = ["#bdb6a8", "#aaa395", "#cfc9bc"];
  let bricks = "";
  for (let r = 0; r < 8; r++) {
    const y = 51 - r * 7,
      odd = r % 2,
      xs = odd
        ? [18, ...Array.from({ length: 6 }, (_, c) => 24 + c * 12), 96]
        : Array.from({ length: 7 }, (_, c) => 18 + c * 12);
    xs.forEach((x, c) => {
      const w = odd && (c === 0 || c === xs.length - 1) ? 6 : 12;
      bricks += `<rect class="tw-brk" x="${x + 0.4}" y="${y + 0.4}" width="${w - 0.8}" height="6.2" rx="1" fill="${cols[(r * 3 + c) % 3]}" stroke="#8f887c" stroke-width=".8" style="animation-delay:${(r * 0.16 + ((c * 37) % 5) * 0.025).toFixed(2)}s"/>`;
    });
  }
  const smoke = [
      [30, 36, 11],
      [48, 26, 13],
      [66, 34, 14],
      [84, 26, 12],
      [98, 38, 10],
      [58, 44, 12],
    ]
      .map(
        ([x, y, r], i) =>
          `<circle class="tw-sm" cx="${x}" cy="${y}" r="${r}" fill="#f6f3ec" stroke="#d9d4c8" stroke-width="1" style="animation-delay:${(1.5 + i * 0.06).toFixed(2)}s"/>`,
      )
      .join(""),
    stars = [
      [10, 12],
      [110, 18],
      [30, 4],
      [92, 6],
      [60, 22],
      [112, 46],
      [8, 44],
      [74, 40],
    ]
      .map(
        ([x, y], i) =>
          `<g transform="translate(${x} ${y})"><path class="tw-sp" d="M0-8C1-2 2-1 8 0C2 1 1 2 0 8C-1 2-2 1-8 0C-2-1-1-2 0-8z" fill="${i % 2 ? "#fff" : "#ffe27a"}" stroke="#f0b429" stroke-width=".6" style="animation-delay:${(1.55 + i * 0.09).toFixed(2)}s"/></g>`,
      )
      .join("");
  return `<svg class="tw-bld" viewBox="0 0 120 58" aria-hidden="true" focusable="false"><g class="tw-bricks">${bricks}</g>${smoke}${stars}</svg>`;
};
// a torre ocupa a tela toda; os botões ficam por cima, embaixo. Aqui ela é ajustada ao espaço que sobra:
// encolhe (ou cresce um pouco) para caber e, se for alta demais, a "câmera" acompanha o topo
function twFit() {
  const scene = app.querySelector(".tw-scene"),
    dock = app.querySelector(".tw-dock");
  if (!scene || !dock) return;
  const ground = dock.offsetHeight + 32, // 14 px de margem do painel + folga para o chão aparecer
    avail = scene.clientHeight - 70 - ground,
    total = S.tw.floors * TW_H + TW_CAP_H,
    scale = S.tw.floors ? Math.max(0.66, Math.min(1.4, avail / total)) : 1;
  scene.style.setProperty("--ground", `${ground}px`);
  scene.style.setProperty(
    "--ty",
    `${Math.max(0, Math.round(total * scale - avail))}px`,
  );
  scene.querySelector(".tw-stack").style.setProperty("--s", scale.toFixed(3));
}
addEventListener("resize", twFit);

function towerView() {
  const t = S.tw,
    n = t.floors,
    full = n >= t.max,
    alt = Math.min(1, n / t.max), // altitude de 0 a 1: o cenário acompanha
    seen = twSeen(),
    isNew = seen.floors != null && n > seen.floors, // andar conquistado desde a última visita
    held = !!t.shield_used && seen.used !== t.shield_used, // a proteção segurou a torre sozinha
    // um andar da torre; a cada 5 andares há o marco do bloco
    floor = (i) => {
      const f = n - i,
        ms = f % t.milestone === 0,
        ty = twTypeOf(f),
        nw = i === 0 && isNew;
      return `<div class="tw-floor ty${ty}${ms ? " ms" : ""}${i === 0 ? " top" : ""}${nw ? " new" : ""}" ${ms ? `aria-label="Andar ${f}, marco de bloco"` : ""}><svg class="tw-real" viewBox="0 0 120 58" aria-hidden="true" focusable="false">${TW_FLOORS[ty - 1]}</svg>${nw ? twBuild() : ""}<span class="tw-num">${ms ? ic("box") : ""}<b>${f}</b></span></div>`;
    },
    // de cima para baixo: o topo (ameias e bandeira) e o último andar formam uma peça só
    stack = n
      ? `<div class="tw-crown"><div class="tw-cap${isNew ? " new" : ""}">${TW_CAP}</div>${floor(0)}</div>` +
        Array.from({ length: n - 1 }, (_, i) => floor(i + 1)).join("")
      : "",
    poor = S.u.crystals < t.cost,
    // botão que gasta cristais: sempre aparece; sem saldo, fica apagado com cadeado
    spend = (label) =>
      `<button class="tw-btn" ${poor ? 'disabled aria-disabled="true"' : 'onclick="S.twAsk=true;draw()"'}>${poor ? ic("lock") : ""}${label} ${price(t.cost)}</button>`;
  let body = "";
  if (S.twAsk)
    body = `<button class="tw-btn quiet" onclick="S.twAsk=false;draw()">Não usar</button><button class="tw-btn" onclick="tower('${t.pending ? "tower_save" : "tower_shield"}',{confirm:true})">Sim, usar ${price(t.cost)}</button>`;
  else if (t.pending)
    body = `<button class="tw-btn fall" onclick="tower('tower_accept')">Deixar cair ${price(t.fall)}</button>${spend("Proteger")}`;
  else if (n)
    body = `${full ? `<button class="tw-btn go" onclick="tower('tower_collect')">Recolher prêmio ${price(t.pot)}</button>` : ""}
      ${t.shield ? `<button class="tw-btn quiet" disabled>${ic("shield")} Torre protegida</button>` : spend("Proteger torre")}`;
  if (n !== seen.floors || held) twRemember({ floors: n, used: t.shield_used });
  queueMicrotask(() => {
    twFit(); // mede depois que a tela entra no documento
    if (t.pending) twLean();
    else if (held) twRecover();
  });
  return `<h1 class="sr">Torre</h1>
  ${TW_DEFS}
  <div class="tw-scene${t.pending ? " lean" : ""}" style="--alt:${alt}">
    <div class="tw-sky"></div><div class="tw-stars"></div>
    <div class="tw-cl a"></div><div class="tw-cl b"></div><div class="tw-hills"></div>
    <div class="tw-hud"><span class="tw-chip">${ic("layers")} Andar ${n}</span><span class="tw-chip">${ic("trophy")} Recorde ${t.record}</span></div>
    <div class="tw-stack${isNew ? " drop" : ""}" role="img" aria-label="Torre com ${floorsTxt(n)}${t.shield ? ", protegida" : ""}">${t.shield && n ? '<span class="tw-dome"></span>' : ""}<div class="tw-tower">${stack}</div></div>
    <i class="tw-ground"></i>
  </div>
  <div class="tw-dock"><p class="sr" role="status">${t.pending ? "Você perdeu a sequência e a torre está balançando." : S.twMsg}</p>${err()}<div class="tw-act">${body}</div></div>`;
}

// o que já foi mostrado neste aparelho (para animar só a novidade)
const twKey = () => "cy_tw_" + S.u.id;
const twSeen = () => {
  try {
    return JSON.parse(localStorage.getItem(twKey())) || S.twMem || {};
  } catch (e) {
    return S.twMem || {};
  }
};
const twRemember = (v) => {
  S.twMem = v;
  try {
    localStorage.setItem(twKey(), JSON.stringify(v));
  } catch (e) {}
};

// ===== Animações da torre =====
// A torre não gira como uma peça dura: cada andar se inclina um pouco mais que o de baixo e chega com um
// pequeno atraso, então ela enverga. twBend calcula a posição de cada andar para uma inclinação (graus no topo).
const twParts = () => [...app.querySelectorAll(".tw-tower > *")].reverse(); // de baixo para cima
function twBend(count, angleAt) {
  let x = 0;
  return Array.from({ length: count }, (_, k) => {
    const deg = angleAt(k) * ((k + 1) / count),
      pos = { x, deg };
    x += TW_H * Math.sin((deg * Math.PI) / 180);
    return pos;
  });
}
const twAt = (p) =>
  `translateX(${p.x.toFixed(2)}px) rotate(${p.deg.toFixed(2)}deg)`;
// anima todos os andares a partir de uma função inclinação(tempo de 0 a 1, andar)
function twPlay(fn, opts, steps = 48) {
  const parts = twParts(),
    frames = parts.map(() => []);
  for (let s = 0; s <= steps; s++)
    twBend(parts.length, (k) => fn(s / steps, k)).forEach((p, k) =>
      frames[k].push({ transform: twAt(p) }),
    );
  return parts.map((el, k) => {
    el.style.transformOrigin = "50% 100%";
    return el.animate(frames[k], opts);
  });
}
// inclinação enquanto a pessoa decide: vai e volta, com o topo atrasado (como um pêndulo pesado)
const twSwayAt = (u, k) => {
  const a = 2 * Math.PI * u - k * 0.16;
  return 7 + 4.5 * Math.sin(a) + 0.9 * Math.sin(2 * a + 1);
};
function twLean() {
  const parts = twParts();
  if (!parts.length) return;
  if (calmMotion())
    return twBend(parts.length, () => 9).forEach((p, k) => {
      parts[k].style.transformOrigin = "50% 100%";
      parts[k].style.transform = twAt(p);
    });
  twPlay(twSwayAt, { duration: 3400, iterations: Infinity, easing: "linear" });
  twPebbles();
}
// pedrinhas que se soltam enquanto balança
function twPebbles() {
  const scene = app.querySelector(".tw-scene"),
    top = app.querySelector(".tw-crown");
  if (!scene || !top) return;
  const s = scene.getBoundingClientRect(),
    r = top.getBoundingClientRect();
  for (let i = 0; i < 7; i++) {
    const p = document.createElement("i");
    p.className = "tw-pebble";
    p.style.left =
      r.left - s.left + r.width * (0.2 + ((i * 0.37) % 0.7)) + "px";
    p.style.top = r.top - s.top + r.height * 0.7 + "px";
    p.style.animationDelay = (i * 0.48).toFixed(2) + "s";
    p.style.setProperty("--dx", (i % 2 ? 1 : -1) * (14 + i * 3) + "px");
    scene.append(p);
  }
}
const twStop = () => {
  twParts().forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  app.querySelectorAll(".tw-pebble").forEach((p) => p.remove());
};
// protegida: volta ao lugar balançando cada vez menos, e um brilho sobe pela torre
async function twRecover() {
  if (calmMotion() || !twParts().length) return;
  twStop();
  twShine();
  await twPlay(
    (u, k) => {
      const v = Math.max(0, u - k * 0.012);
      return (
        10 * Math.exp(-4.2 * v) * Math.cos(2 * Math.PI * 2.4 * v) * (1 - u)
      );
    },
    { duration: 1900, easing: "linear" },
    72,
  )[0]?.finished.catch(() => {});
}
// brilho da proteção: uma bolha que cresce do chão e envolve a torre
function twShine() {
  const stack = app.querySelector(".tw-stack");
  if (!stack || calmMotion()) return;
  const b = document.createElement("span");
  b.className = "tw-burst";
  b.innerHTML = Array.from(
    { length: 10 },
    (_, i) =>
      `<i style="--a:${i * 36}deg;animation-delay:${(i % 5) * 0.06}s"></i>`,
  ).join("");
  stack.append(b);
  setTimeout(() => b.remove(), 1600);
}
// deixar cair: pega impulso, tomba e os andares se soltam de cima para baixo, quicando no chão
async function twFall(pay, block) {
  const parts = twParts();
  if (calmMotion() || !parts.length) return;
  const now = parts.map((el) => getComputedStyle(el).transform); // posição atual, para não dar salto
  twStop();
  const n = parts.length,
    end = twBend(n, () => 24),
    back = twBend(n, () => -4),
    anims = parts.map((el, k) => {
      const dir = 1,
        drop = k * TW_H - 4, // até o chão
        dx = end[k].x + 16 + k * 17 * dir + (k % 2 ? -22 : 14),
        spin = end[k].deg + (k % 2 ? -1 : 1) * (25 + ((k * 47) % 60)),
        frames = [
          {
            transform: now[k] === "none" ? "none" : now[k],
            offset: 0,
            easing: "ease-out",
          },
          { transform: twAt(back[k]), offset: 0.16, easing: "ease-in" },
          {
            transform: twAt(end[k]),
            offset: 0.4,
            easing: "cubic-bezier(.45,0,.85,.4)",
          },
          {
            transform: `translate(${dx}px,${drop}px) rotate(${spin}deg)`,
            offset: 0.7,
            easing: "cubic-bezier(.2,.7,.4,1)",
            opacity: 1,
          },
          {
            transform: `translate(${dx + 12}px,${drop - 22}px) rotate(${spin + 14}deg)`,
            offset: 0.8,
            easing: "cubic-bezier(.6,0,.8,.4)",
            opacity: 1,
          },
          {
            transform: `translate(${dx + 22}px,${drop}px) rotate(${spin + 22}deg)`,
            offset: 0.9,
            opacity: 1,
          },
          {
            transform: `translate(${dx + 24}px,${drop + 4}px) rotate(${spin + 22}deg)`,
            offset: 1,
            opacity: 0,
          },
        ];
      el.style.transformOrigin = "50% 50%";
      return el.animate(frames, {
        duration: 2100,
        delay: (n - 1 - k) * 55,
        fill: "forwards",
      });
    });
  setTimeout(twDust, 1400);
  await Promise.all(anims.map((a) => a.finished.catch(() => {})));
  await twPrize(pay, block);
}
function twDust() {
  const scene = app.querySelector(".tw-scene"),
    ground = app.querySelector(".tw-ground");
  if (!scene || !ground) return;
  const s = scene.getBoundingClientRect(),
    g = ground.getBoundingClientRect();
  for (let i = 0; i < 12; i++) {
    const d = document.createElement("i");
    d.className = "tw-dust";
    d.style.left = g.left - s.left + g.width / 2 + (i - 5.5) * 16 + "px";
    d.style.top = g.top - s.top + "px";
    d.style.setProperty("--dx", (i - 5.5) * 12 + "px");
    d.style.animationDelay = (i % 4) * 0.07 + "s";
    scene.append(d);
  }
}
// o que sobrou da torre: as gemas (e o bloco do marco) sobem do chão
async function twPrize(pay, block) {
  const scene = app.querySelector(".tw-scene"),
    b = block && S.blocks.find((x) => x.name === block);
  if (!scene || !pay) return;
  const p = document.createElement("div");
  p.className = "tw-prize";
  p.innerHTML = price(pay) + (b ? cubeIcon(b) : "");
  scene.append(p);
  await sleep(1300);
}

async function tower(action, data) {
  if (S.twBusy) return;
  S.twBusy = true;
  const r = await api(action, data);
  S.twAsk = false;
  if (!r.error) {
    app.querySelector(".tw-dock")?.classList.add("busy", r.result);
    if (r.result === "fell") await twFall(r.pay, r.block);
    if (r.result === "saved") await twRecover();
    if (r.result === "shield") {
      twShine();
      await sleep(calmMotion() ? 0 : 900);
    }
  }
  S.twBusy = false;
  S.twMsg = r.error
    ? ""
    : {
        shield: "Torre protegida.",
        saved: "A torre ficou de pé.",
        collected: `Você recolheu ${r.pay} cristais.`,
        fell: `A torre desceu. Você recebeu ${r.pay} cristais${r.block ? ` e o bloco ${esc(r.block)}` : ""}.`,
      }[r.result] || "";
  if (r.result === "fell" || r.result === "collected")
    twRemember({ floors: 0, used: S.tw.shield_used });
  await load();
  S.err = r.error || "";
  if (S.view === "tower") draw();
}

// toque nos botões 3D: uma onda sai do ponto tocado
addEventListener("pointerdown", (e) => {
  const b = e.target.closest && e.target.closest(".tw-btn, .pop .btn");
  if (!b || b.disabled || calmMotion()) return;
  const r = b.getBoundingClientRect(),
    z = r.width / b.offsetWidth || 1,
    w = document.createElement("span");
  w.className = "ripple";
  w.setAttribute("aria-hidden", "true");
  w.style.left = (e.clientX - r.left) / z + "px";
  w.style.top = (e.clientY - r.top) / z + "px";
  b.append(w);
  setTimeout(() => w.remove(), 600);
});
