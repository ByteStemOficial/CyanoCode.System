// ===== Torre: opcional, calma, só comparada consigo mesma =====
// HUD minimalista: a torre (com o cenário atrás), o andar atual e o recorde. Embaixo, só as ações.
// Os valores de prêmio vêm do servidor (lib/tower.php): prêmio = BASE × andares × (1 + K × andares).
const floorsTxt = (n) => `${n} ${n === 1 ? "andar" : "andares"}`;

// ===== Peças da torre (SVG inline, estilo medieval) =====
// Térreo (andar 1): porta e tochas. Andares de cima repetem 4 tipos, com tudo preso na parede de pedra:
// 2 seteiras e lanternas · 3 sacada de madeira · 4 escudos · 5 estandartes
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
  // 3: sacada de madeira que avança além da parede, com telhadinho
  `${twWall}<path d="M18 4h84l12 14H6z" fill="#5a3a1e" stroke="#3a2412" stroke-width="1.2" stroke-linejoin="round"/><path d="M34 4l-5 14M50 4l-2 14M66 4v14M82 4l2 14M98 4l5 14" stroke="#3a2412" stroke-width="1" opacity=".7"/>
   <rect x="8" y="18" width="104" height="22" fill="url(#twWood)" stroke="#3a2412" stroke-width="1.2"/><rect x="20" y="22" width="80" height="14" fill="#25221f"/>
   <path d="M34 22V36M47 22V36M60 22V36M73 22V36M86 22V36" stroke="#8a5a2c" stroke-width="3"/><path d="M12 40h96l-8 11H20z" fill="#4d2d14" stroke="#3a2412" stroke-width="1" stroke-linejoin="round"/>
   <path d="M20 40l4 11M100 40l-4 11" stroke="#3a2412" stroke-width="1.4"/>`,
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
      xs = odd ? [18, ...Array.from({ length: 6 }, (_, c) => 24 + c * 12), 96] : Array.from({ length: 7 }, (_, c) => 18 + c * 12);
    xs.forEach((x, c) => {
      const w = odd && (c === 0 || c === xs.length - 1) ? 6 : 12;
      bricks += `<rect class="tw-brk" x="${x + 0.4}" y="${y + 0.4}" width="${w - 0.8}" height="6.2" rx="1" fill="${cols[(r * 3 + c) % 3]}" stroke="#8f887c" stroke-width=".8" style="animation-delay:${(r * 0.16 + ((c * 37) % 5) * 0.025).toFixed(2)}s"/>`;
    });
  }
  const smoke = [[30, 36, 11], [48, 26, 13], [66, 34, 14], [84, 26, 12], [98, 38, 10], [58, 44, 12]]
      .map(([x, y, r], i) => `<circle class="tw-sm" cx="${x}" cy="${y}" r="${r}" fill="#f6f3ec" stroke="#d9d4c8" stroke-width="1" style="animation-delay:${(1.5 + i * 0.06).toFixed(2)}s"/>`)
      .join(""),
    stars = [[10, 12], [110, 18], [30, 4], [92, 6], [60, 22], [112, 46], [8, 44], [74, 40]]
      .map(([x, y], i) => `<g transform="translate(${x} ${y})"><path class="tw-sp" d="M0-8C1-2 2-1 8 0C2 1 1 2 0 8C-1 2-2 1-8 0C-2-1-1-2 0-8z" fill="${i % 2 ? "#fff" : "#ffe27a"}" stroke="#f0b429" stroke-width=".6" style="animation-delay:${(1.55 + i * 0.09).toFixed(2)}s"/></g>`)
      .join("");
  return `<svg class="tw-bld" viewBox="0 0 120 58" aria-hidden="true" focusable="false"><g class="tw-bricks">${bricks}</g>${smoke}${stars}</svg>`;
};
let twShown = null; // andares já mostrados: só o andar novo ganha a animação de entrada
// altura do cenário (mesma conta do CSS: 68% da tela, entre 440 e 540 px)
const twSceneH = () => Math.max(440, Math.min(540, innerHeight * 0.68));

function towerView() {
  if (S.shown !== "tower") twShown = null; // ao entrar na tela (ou trocar de perfil) nenhum andar é "novo"
  const t = S.tw,
    n = t.floors,
    full = n >= t.max,
    alt = Math.min(1, n / t.max), // altitude de 0 a 1: o cenário acompanha
    chances = t.risk / 10,
    isNew = twShown !== null && n > twShown, // acabou de colocar um andar
    // um andar da torre; a cada 5 andares há o marco do bloco
    floor = (i) => {
      const f = n - i,
        ms = f % t.milestone === 0,
        ty = twTypeOf(f),
        nw = i === 0 && isNew;
      return `<div class="tw-floor ty${ty}${ms ? " ms" : ""}${i === 0 ? " top" : ""}${nw ? " new" : ""}" ${ms ? `aria-label="Andar ${f}, marco de bloco"` : ""}><svg class="tw-real" viewBox="0 0 120 58" aria-hidden="true" focusable="false">${TW_FLOORS[ty - 1]}</svg>${nw ? twBuild() : ""}<span class="tw-num">${ms ? ic("box") : ""}<b>${f}</b></span></div>`;
    },
    // de cima para baixo: o topo (ameias e bandeira) e o último andar formam uma peça só, que balança junta
    stack = n
      ? `<div class="tw-crown"><div class="tw-cap${isNew ? " new" : ""}">${TW_CAP}</div>${floor(0)}</div>` +
        Array.from({ length: n - 1 }, (_, i) => floor(i + 1)).join("")
      : "",
    // a torre encolhe um pouco para caber no cenário e, se ainda for alta demais, a "câmera" acompanha o topo
    // (o térreo desce para fora do cenário). 62 px no alto são do HUD e 30 px embaixo são do chão.
    total = n * TW_H + TW_CAP_H,
    avail = twSceneH() - 62 - 30,
    scale = n ? Math.max(0.66, Math.min(1, avail / total)) : 1,
    pan = Math.max(0, Math.round(total * scale - avail)),
    gemPay = (v) => `<span class="tw-pay">${gem(levelOf(v))} ${v}</span>`,
    blockIcon = t.block_fall
      ? `<span class="tw-blk" title="Bloco se cair">${ic("box")}<span class="sr">mais 1 bloco</span></span>`
      : "";
  let body;
  if (t.pending)
    body = S.twAsk
      ? `<div class="note"><b>Usar ${t.cost} cristais para segurar a torre?</b><br>${meter(S.u.crystals)}Vale 1 vez por torre e 1 vez por semana.</div>
        <div class="tw-act"><button class="btn alt" onclick="S.twAsk=false;draw()">Não usar</button><button class="btn" onclick="tower('tower_save',{confirm:true})">Sim, usar ${t.cost}</button></div>`
      : `<p class="tw-msg" role="status">A torre balançou. Escolha com calma, não há tempo.</p>
        <div class="tw-act"><button class="btn alt tw-collect" onclick="tower('tower_accept')"><span>Deixar cair</span><span class="tw-pay">${gem(levelOf(t.fall))} ${t.fall}${blockIcon}</span></button>
        ${t.can_save && S.u.crystals >= t.cost ? `<button class="btn" onclick="S.twAsk=true;draw()">Segurar (${t.cost})</button>` : "<span></span>"}</div>`;
  else
    body = `<div class="tw-act">
      ${
        t.ready && !full
          ? `<button class="btn tw-build" onclick="tower('tower_build')">Colocar andar<small>Chance de cair: ${chances} em 10</small></button>`
          : ""
      }
      ${
        n
          ? `<button class="btn alt tw-collect" onclick="tower('tower_collect')"><span>Parar e recolher</span>${gemPay(t.pot)}</button>
        <div class="tw-next" aria-label="${full ? "Torre completa" : `Com mais um andar: ${t.next} cristais. Se cair: ${t.fall}`}">${
          full
            ? "<b>Torre completa!</b>"
            : `<small>Mais um andar</small>${gemPay(t.next)}<small>se cair: ${t.fall}${blockIcon}</small>`
        }</div>`
          : ""
      }
    </div>${!t.ready && !full && !n ? '<p class="sub center small">Cumpra a meta de hoje para ganhar um andar.</p>' : !t.ready && !full ? '<p class="sub center small">Cumpra a meta de hoje para ganhar outro andar.</p>' : ""}`;
  twShown = n;
  return `<h1 class="sr">Torre</h1>
  ${TW_DEFS}
  <div class="tw-scene${t.pending ? " lean" : ""}" style="--alt:${alt};--ty:${pan}px">
    <div class="tw-sky"></div><div class="tw-stars"></div>
    <div class="tw-cl a"></div><div class="tw-cl b"></div><div class="tw-hills"></div>
    <div class="tw-hud"><span class="tw-chip">${ic("layers")} Andar ${n}</span><span class="tw-chip">${ic("trophy")} Recorde ${t.record}</span></div>
    <div class="tw-stack${isNew ? " drop" : ""}" style="--s:${scale.toFixed(3)}" role="img" aria-label="Torre com ${floorsTxt(n)}"><div class="tw-tower">${stack}</div></div>
    <i class="tw-ground"></i>
  </div>
  ${S.twMsg ? `<div class="note" role="status">${S.twMsg}</div>` : ""}${err()}${body}`;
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
        fell: `A torre desceu. Você recebeu ${r.pay} cristais${r.block ? ` e o bloco ${esc(r.block)}` : ""}.`,
      }[r.result] || "";
  await load();
  S.err = r.error || "";
  draw();
}
