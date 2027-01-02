// ===== Atividades de desenho (traçar) e de música (ritmo). Entram nas telas de js/games.js =====

// guias em um quadro 100 × 100: cada forma é uma lista de linhas, cada linha uma lista de pontos
const arc = (cx, cy, r, from = 0, to = 360) =>
  Array.from({ length: 25 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 24) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
const SHAPES = {
  1: [[[35, 30], [52, 14], [52, 86]]],
  2: [[...arc(50, 33, 20, 180, 390), [30, 84], [72, 84]]],
  4: [[[62, 14], [26, 62], [78, 62]], [[62, 14], [62, 86]]],
  7: [[[26, 18], [74, 18], [42, 86]]],
  A: [[[24, 86], [50, 14], [76, 86]], [[34, 60], [66, 60]]],
  L: [[[32, 14], [32, 84], [72, 84]]],
  T: [[[22, 18], [78, 18]], [[50, 18], [50, 86]]],
  V: [[[22, 16], [50, 84], [78, 16]]],
  triangle: [[[50, 16], [82, 80], [18, 80], [50, 16]]],
  square: [[[22, 22], [78, 22], [78, 78], [22, 78], [22, 22]]],
  circle: [arc(50, 50, 32)],
  house: [[[24, 46], [24, 84], [76, 84], [76, 46]], [[16, 50], [50, 18], [84, 50]]],
  sun: [
    arc(50, 50, 18),
    ...[0, 90, 180, 270].map((d) => {
      const a = (d * Math.PI) / 180;
      return [26, 40].map((r) => [50 + r * Math.cos(a), 50 + r * Math.sin(a)]);
    }),
  ],
};
// pontos a cada ~2 unidades ao longo das linhas
const densify = (lines) =>
  lines.flatMap((l) =>
    l.slice(1).flatMap((b, i) => {
      const a = l[i],
        n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      return Array.from({ length: n + 1 }, (_, k) => [
        a[0] + ((b[0] - a[0]) * k) / n,
        a[1] + ((b[1] - a[1]) * k) / n,
      ]);
    }),
  );
// traço aceito: cobre a maior parte do guia (70%) e fica quase sempre perto dele (60%), sem exigir precisão
const TRACE = { radius: 9, cover: 0.7, near: 0.6 };
const traceOk = (shape, strokes) => {
  const guide = densify(SHAPES[shape] || []),
    ink = densify(strokes.filter((s) => s.length > 1));
  if (!guide.length || !ink.length) return false;
  const close = (p, list) =>
    list.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= TRACE.radius);
  return (
    guide.filter((p) => close(p, ink)).length / guide.length >= TRACE.cover &&
    ink.filter((p) => close(p, guide)).length / ink.length >= TRACE.near
  );
};
const linesSVG = (lines, cls) =>
  lines
    .map(
      (l) =>
        `<polyline class="${cls}" points="${l.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}"/>`,
    )
    .join("");

GAMES.draw = (c) =>
  `<p class="q">${esc(c.text)}</p>
  <svg class="pad${S.g.drawn ? " done" : ""}" viewBox="0 0 100 100" role="img" aria-label="Área de desenho. ${S.g.drawn ? "Desenho completo." : "Trace por cima do guia."}">${linesSVG(SHAPES[c.shape] || [], "guide")}<g class="ink">${linesSVG(S.g.strokes, "stroke")}</g></svg>
  ${
    S.res
      ? ""
      : `<div class="padrow"><span role="status">${S.g.drawn ? `${ic("check")} Ficou ótimo!` : "Passe o dedo por cima."}</span>
    <button class="chip" onclick="edit((g)=>{g.strokes=[];g.drawn=false})">${ic("eraser")} Limpar</button>
    <button class="chip" onclick="skipItem()">Pular desenho</button></div>`
  }`;
// quem não consegue desenhar (teclado, mobilidade) segue em frente, sem prêmio e sem perda
const skipItem = () => {
  if (S.les.i === S.les.items.length - 1) return finish();
  nextStep();
};

let pen = null;
const padPoint = (svg, e) => {
  const r = svg.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
};
app.addEventListener("pointerdown", (e) => {
  const svg = e.target.closest(".pad");
  if (!svg || S.res || S.g.busy) return;
  e.preventDefault();
  const stroke = [padPoint(svg, e)];
  S.g.strokes.push(stroke);
  pen = { id: e.pointerId, svg, stroke };
  try {
    svg.setPointerCapture(e.pointerId);
  } catch (_) {}
});
addEventListener("pointermove", (e) => {
  if (!pen || e.pointerId !== pen.id) return;
  pen.stroke.push(padPoint(pen.svg, e));
  pen.svg.querySelector(".ink").innerHTML = linesSVG(S.g.strokes, "stroke");
});
const endPen = (e) => {
  if (!pen || e.pointerId !== pen.id) return;
  pen = null;
  S.g.drawn = traceOk(current().c.shape, S.g.strokes);
  draw();
};
addEventListener("pointerup", endPen);
addEventListener("pointercancel", endPen);

// ===== Ritmo: dois tambores. Cada batida tem som E luz, então funciona também sem som =====
const DRUMS = [
  ["Tum", "grave", 196],
  ["Tim", "agudo", 523],
];
const soundOn = () => ((S.u || {}).settings || {}).sound !== false;
function beat(n) {
  const C = window.AudioContext || window.webkitAudioContext;
  if (C && soundOn()) {
    actx = actx || new C();
    const o = actx.createOscillator(),
      g = actx.createGain(),
      t = actx.currentTime;
    o.type = n ? "triangle" : "sine";
    o.frequency.value = DRUMS[n][2];
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + 0.3);
  }
  const el = app.querySelector(`.drum[data-n="${n}"]`);
  if (el) {
    el.classList.add("lit");
    setTimeout(() => el.classList.remove("lit"), 300);
  }
}
let playing = 0;
async function playPattern() {
  const g = S.g,
    tok = ++playing;
  for (const n of current().c.pattern) {
    if (tok !== playing || g !== S.g || S.view !== "act") return;
    beat(n);
    await sleep(600);
  }
}
const tapDrum = (n) => {
  if (S.res || S.g.busy) return;
  playing++; // para a demonstração
  if (S.g.beats.length >= current().c.pattern.length) S.g.beats = [];
  edit((g) => g.beats.push(n));
  beat(n);
};
GAMES.rhythm = (c) =>
  `<p class="q">${esc(c.text)}</p>
  <div class="center"><button class="listen" onclick="playPattern()">${SPEAKER}<span>Ouvir o ritmo</span></button></div>
  <div class="answerline beats" aria-label="Suas batidas">${c.pattern
    .map((_, i) => {
      const n = S.g.beats[i];
      return n == null
        ? '<span class="slot"></span>'
        : `<span class="piece b${n} ${S.g.wrong.includes(i) ? "soft" : ""} ${S.res ? "ok" : ""}">${DRUMS[n][0]}</span>`;
    })
    .join("")}</div>
  <div class="drums">${DRUMS.map(([l, d], n) => `<button class="drum b${n}" data-n="${n}" aria-label="${l}, som ${d}" onclick="tapDrum(${n})"><b>${l}</b><small>${d}</small></button>`).join("")}</div>
  ${S.res || !S.g.beats.length ? "" : '<button class="link" onclick="edit((g)=>(g.beats=[]))">Recomeçar as batidas</button>'}`;

// desenhos dos temas de hiperfoco
Object.assign(PICS, {
  dino: [
    "dinossauro",
    `<path d="M4 46q14 4 20-10t16-12V14q0-8 9-8h8q5 0 5 6v10H50v10q0 12-10 16v10h-7V48h-6v10h-7V46q-8 4-16 0Z" fill="#5cbf6a" ${O}/>${eyes(48, 48, 14)}<path d="M26 30l-2-9 9 5 1-9 7 6" fill="#f5b82e" ${O}/>`,
  ],
  crane: [
    "guindaste",
    `<path d="M12 58V8h8v50Z" fill="#f5b82e" ${O}/><path d="M12 8h46v8H20Z" fill="#f5b82e" ${O}/><path d="M50 16v16" fill="none" ${O}/><rect x="41" y="32" width="18" height="14" fill="#d9694b" ${O}/><path d="M4 58h26M12 20l8 9-8 9 8 9" fill="none" ${O}/>`,
  ],
  train: [
    "trem",
    `<path d="M8 24h24V10h22v36H8Z" fill="#e5484d" ${O}/><rect x="37" y="16" width="12" height="11" fill="#bfe9ee" ${O}/><rect x="12" y="14" width="9" height="10" fill="#33383d" ${O}/><g fill="#33383d" ${O}><circle cx="17" cy="50" r="7"/><circle cx="33" cy="50" r="7"/><circle cx="49" cy="50" r="7"/></g>`,
  ],
});
