// ===== Torre: opcional, calma, só comparada consigo mesma =====
// HUD minimalista: a torre (com o cenário atrás), o andar atual e o recorde. Embaixo, só as ações.
// Os valores de prêmio vêm do servidor (lib/tower.php): prêmio = BASE × andares × (1 + K × andares).
const floorsTxt = (n) => `${n} ${n === 1 ? "andar" : "andares"}`;

// ===== Peças da torre (SVG inline, estilo medieval): 5 tipos de andar que se repetem + o topo com bandeira =====
// 1 porta e tochas · 2 seteiras e correntes · 3 sacada de madeira · 4 escudos · 5 estandartes
// Ordem de cima para baixo no desenho; o tipo do andar f é ((f - 1) % 5) + 1.
const TW_TYPES = 5;
// Definições compartilhadas (pedra, madeira, sombra, brilho das tochas): declaradas uma vez por tela
const TW_DEFS = `<svg class="tw-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  <pattern id="twStone" width="24" height="12" patternUnits="userSpaceOnUse">
    <rect width="24" height="12" fill="#bdb6a8"/>
    <rect x="2" y="2" width="8" height="2" fill="#cfc9bc" opacity=".7"/><rect x="14" y="8" width="8" height="2" fill="#cfc9bc" opacity=".7"/>
    <rect x="13" y="2" width="6" height="2" fill="#a59e90" opacity=".6"/><rect x="3" y="8" width="5" height="2" fill="#a59e90" opacity=".6"/>
    <path d="M0 .5H24M0 6.5H24M.5 0V6M12.5 6V12" stroke="#8f887c" stroke-width="1" fill="none"/>
  </pattern>
  <linearGradient id="twShade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".84" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient>
  <linearGradient id="twWood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#a8692f"/><stop offset="1" stop-color="#6e4220"/></linearGradient>
  <radialGradient id="twGlow"><stop offset="0" stop-color="#ffb23d" stop-opacity=".55"/><stop offset="1" stop-color="#ffb23d" stop-opacity="0"/></radialGradient>
</defs></svg>`;
// base comum de todo andar: parede de pedra, sombra lateral, borda de cima e cornija de baixo
const twWall = `<rect width="120" height="46" fill="url(#twStone)"/><rect width="120" height="46" fill="url(#twShade)"/>
  <path d="M8 0V46M112 0V46" stroke="#8f887c" stroke-width="1" opacity=".55"/>
  <rect width="120" height="2" fill="#d8d2c4"/><rect y="43" width="120" height="3" fill="#7d776b"/><rect y="42" width="120" height="1" fill="#a39c8f"/>`;
const twTorch = (x, d) =>
  `<circle cx="${x}" cy="14" r="13" fill="url(#twGlow)" class="tw-glow" style="animation-delay:${d}s"/>
   <rect x="${x - 1.5}" y="22" width="3" height="12" rx="1" fill="#3a2a1c"/><path d="M${x - 4} 22h8l-1.5-4h-5z" fill="#2c2a28"/>
   <g class="tw-fl" style="animation-delay:${d}s"><path d="M${x} 8c4 4.5 5 7.5 0 11c-5-3.5-4-6.5 0-11z" fill="#ff8a1f"/><path d="M${x} 12.5c2 2.3 2.4 4 0 6c-2.4-2-2-3.7 0-6z" fill="#ffe27a"/></g>`;
const twSlit = (x, y, w, h) =>
  `<rect x="${x - 1.5}" y="${y - 1.5}" width="${w + 3}" height="${h + 3}" rx="${(w + 3) / 2}" fill="#6f695e"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="#25221f"/>`;
const twShield = (x) =>
  `<g transform="translate(${x} 0)"><path d="M0 7h20v15c0 10-6 15-10 17C6 37 0 32 0 22z" fill="#b8453c" stroke="#3a2a2a" stroke-width="1.5" stroke-linejoin="round"/>
   <path d="M10 7v32M0 19h20" stroke="#8c8a86" stroke-width="3"/><circle cx="10" cy="19" r="3.2" fill="#d9d4c8" stroke="#3a2a2a" stroke-width="1"/></g>`;
const twBanner = (x, d) =>
  `<g class="tw-bn" style="animation-delay:${d}s" transform="translate(${x} 0)"><rect x="-2" y="2" width="22" height="3" rx="1.5" fill="#3a2a1c"/>
   <path d="M0 5h18v33l-9-7-9 7z" fill="#8a3d3a" stroke="#3a2a2a" stroke-width="1.2" stroke-linejoin="round"/><path d="M9 11v17" stroke="#d9b45a" stroke-width="2.5" stroke-linecap="round"/><circle cx="9" cy="30" r="0"/></g>`;
const TW_FLOORS = [
  // 1: porta de madeira com arco de pedra e duas tochas
  `${twWall}<path d="M41 46V22a19 19 0 0 1 38 0V46z" fill="#6f695e"/><path d="M45 46V23a15 15 0 0 1 30 0V46z" fill="url(#twWood)"/>
   <path d="M53 10V46M60 8V46M67 10V46" stroke="#4d2d14" stroke-width="1.2"/><path d="M45 28H75M45 38H75" stroke="#2c2a28" stroke-width="2.6"/>
   <circle cx="69" cy="34" r="2.2" fill="none" stroke="#2c2a28" stroke-width="1.6"/>${twTorch(22, 0)}${twTorch(98, 0.35)}`,
  // 2: seteira central, duas seteiras menores e correntes com argola nas laterais
  `${twWall}${twSlit(57, 6, 6, 32)}<rect x="55" y="19" width="10" height="2.4" fill="#6f695e"/>${twSlit(30, 13, 4, 22)}${twSlit(86, 13, 4, 22)}
   <g class="tw-ch" style="animation-delay:0s"><path d="M14 0V30" stroke="#2c2a28" stroke-width="2.4" stroke-dasharray="4 2"/><circle cx="14" cy="33" r="3.2" fill="none" stroke="#2c2a28" stroke-width="2"/></g>
   <g class="tw-ch" style="animation-delay:.6s"><path d="M106 0V30" stroke="#2c2a28" stroke-width="2.4" stroke-dasharray="4 2"/><circle cx="106" cy="33" r="3.2" fill="none" stroke="#2c2a28" stroke-width="2"/></g>`,
  // 3: sacada de madeira com telhadinho e abertura escura
  `${twWall}<path d="M32 5h56l7 9H25z" fill="#5a3a1e" stroke="#3a2412" stroke-width="1.2" stroke-linejoin="round"/><path d="M40 5l-3 9M52 5l-1 9M64 5v9M76 5l1 9M88 5l3 9" stroke="#3a2412" stroke-width="1" opacity=".7"/>
   <rect x="27" y="14" width="66" height="19" fill="url(#twWood)" stroke="#3a2412" stroke-width="1.2"/><rect x="37" y="17" width="46" height="12" fill="#25221f"/>
   <path d="M48.5 17V29M60 17V29M71.5 17V29" stroke="#8a5a2c" stroke-width="3"/><path d="M29 33h62l-5 8H34z" fill="#4d2d14" stroke="#3a2412" stroke-width="1" stroke-linejoin="round"/>`,
  // 4: dois escudos vermelhos com cruz de ferro e uma seteira no meio
  `${twWall}${twShield(18)}${twShield(82)}${twSlit(57, 10, 6, 26)}`,
  // 5: dois estandartes pendurados e janela em arco no centro
  `${twWall}<path d="M52 36V19a8 8 0 0 1 16 0V36z" fill="#6f695e"/><path d="M55 36V19.5a5 5 0 0 1 10 0V36z" fill="#25221f"/>${twBanner(18, 0)}${twBanner(84, 0.9)}`,
];
// topo: ameias, base em cornija e bandeira que balança (a haste passa do topo do desenho)
const TW_CAP = `<svg viewBox="0 0 132 40" class="tw-cap-svg" aria-hidden="true" focusable="false">
  <path d="M66 3V-30" stroke="#3a2a1c" stroke-width="2.4" stroke-linecap="round"/><circle cx="66" cy="-31" r="2.4" fill="#d9b45a"/>
  <g class="tw-flag"><path d="M67 -29h26l-7 6 7 6H67z" fill="#00b8c8" stroke="#00828f" stroke-width="1.2" stroke-linejoin="round"/></g>
  <g fill="url(#twStone)" stroke="#8f887c" stroke-width="1"><rect x="0.5" y="4" width="16" height="14"/><rect x="29.5" y="4" width="16" height="14"/><rect x="58.5" y="4" width="16" height="14"/><rect x="87.5" y="4" width="16" height="14"/><rect x="115.5" y="4" width="16" height="14"/></g>
  <g fill="#000" opacity=".16"><rect x="0.5" y="4" width="16" height="14"/><rect x="29.5" y="4" width="16" height="14"/><rect x="58.5" y="4" width="16" height="14"/><rect x="87.5" y="4" width="16" height="14"/><rect x="115.5" y="4" width="16" height="14"/></g>
  <rect y="18" width="132" height="14" fill="url(#twStone)"/><rect y="18" width="132" height="14" fill="url(#twShade)"/><rect y="18" width="132" height="2" fill="#d8d2c4"/>
  <path d="M4 32h124l-6 8H10z" fill="#7d776b"/><path d="M14 32v8M30 32v8M46 32v8M62 32v8M78 32v8M94 32v8M110 32v8" stroke="#6f695e" stroke-width="1"/>
</svg>`;
let twShown = null; // andares já mostrados: só o andar novo ganha a animação de entrada

function towerView() {
  const t = S.tw,
    n = t.floors,
    full = n >= t.max,
    alt = Math.min(1, n / t.max), // altitude de 0 a 1: o cenário acompanha
    chances = t.risk / 10,
    isNew = twShown !== null && n > twShown, // acabou de colocar um andar
    // peças de cima para baixo: o topo (bandeira) e os andares; a cada 5 andares há o marco do bloco
    stack =
      (n ? `<div class="tw-cap${isNew ? " new" : ""}">${TW_CAP}</div>` : "") +
      Array.from({ length: n }, (_, i) => {
        const f = n - i,
          ms = f % t.milestone === 0,
          ty = ((f - 1) % TW_TYPES) + 1;
        return `<div class="tw-floor ty${ty}${ms ? " ms" : ""}${i === 0 ? " top" : ""}${i === 0 && isNew ? " new" : ""}" ${ms ? `aria-label="Andar ${f}, marco de bloco"` : ""}><svg viewBox="0 0 120 46" aria-hidden="true" focusable="false">${TW_FLOORS[ty - 1]}</svg><span class="tw-num">${ms ? ic("box") : ""}<b>${f}</b></span></div>`;
      }).join(""),
    // a torre encolhe para caber no cenário (46 por andar + topo e bandeira)
    scale = Math.min(1, 350 / (n * 46 + 80)),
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
    body = `${n && !full ? "" : ""}<div class="tw-act">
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
  <div class="tw-scene${t.pending ? " lean" : ""}" style="--alt:${alt}">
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
