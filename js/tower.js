// ===== Torre: opcional, calma, só comparada consigo mesma =====
// HUD minimalista: a torre (com o cenário atrás), o andar atual e o recorde. Embaixo, só as ações.
// Os valores de prêmio vêm do servidor (lib/tower.php): prêmio = BASE × andares × (1 + K × andares).
const floorsTxt = (n) => `${n} ${n === 1 ? "andar" : "andares"}`;

function towerView() {
  const t = S.tw,
    n = t.floors,
    full = n >= t.max,
    alt = Math.min(1, n / t.max), // altitude de 0 a 1: o cenário acompanha
    chances = t.risk / 10,
    // andares de cima para baixo; a cada 5 andares há o marco do bloco
    stack = Array.from({ length: n }, (_, i) => {
      const f = n - i,
        ms = f % t.milestone === 0;
      return `<div class="tw-floor${ms ? " ms" : ""}" ${ms ? `aria-label="Andar ${f}, marco de bloco"` : ""}>${ms ? ic("box") : ""}<b>${f}</b></div>`;
    }).join(""),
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
  return `<h1 class="sr">Torre</h1>
  <div class="tw-scene${t.pending ? " lean" : ""}" style="--alt:${alt}">
    <div class="tw-sky"></div><div class="tw-stars"></div>
    <div class="tw-cl a"></div><div class="tw-cl b"></div><div class="tw-hills"></div>
    <div class="tw-hud"><span class="tw-chip">${ic("layers")} Andar ${n}</span><span class="tw-chip">${ic("trophy")} Recorde ${t.record}</span></div>
    <div class="tw-stack" role="img" aria-label="Torre com ${floorsTxt(n)}">${stack}</div>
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
