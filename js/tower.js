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
        ? `<div class="note"><b>Usar ${t.cost} cristais para segurar a torre?</b><br>${meter(S.u.crystals)}Vale 1 vez por torre e 1 vez por semana.</div>
      <button class="btn" onclick="tower('tower_save',{confirm:true})">Sim, usar ${t.cost}</button><button class="btn alt" onclick="S.twAsk=false;draw()">Não usar</button>`
        : `<button class="btn" onclick="tower('tower_accept')">Deixar cair e receber ${t.fall}</button>
      ${t.can_save && S.u.crystals >= t.cost ? `<button class="btn alt" onclick="S.twAsk=true;draw()">Segurar a torre (${t.cost} cristais)</button>` : ""}`
    }`;
  else {
    const full = t.floors >= t.max;
    body = `${
      t.floors
        ? `<div class="deal"><div><b>Recolher agora</b><span>${gem(levelOf(t.pot))} ${t.pot}</span><small>garantido</small></div>
      ${full ? "" : `<div><b>Mais um andar</b><span>${gem(levelOf(t.next))} ${t.next}</span><small>se cair: ${t.fall}</small></div>`}</div>`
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
