// ===== Trilha, execução das lições e motor de interesses =====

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
const SUBJECTS = ["Matemática", "Inglês", "Ciências"];

// ===== Motor de interesses =====
// Cada atividade pertence a uma metodologia:
//   games = jogos (montar frase, contas, memória) · art = desenho/visual (ligar, montar palavra)
//   music = sonoras (ouvir e escolher) · learn = teoria (cartão) · quiz = perguntas (neutras)
// Peso de cada atividade na hora de montar a etapa:
//   sem nenhuma preferência marcada  → base (1.0) para todas
//   metodologia que a pessoa marcou   → pref  (2.0)
//   metodologia que não marcou        → other (0.7)
//   teoria e perguntas                → base  (1.0), sempre neutras
// Escolha: chave aleatória = sorteio^(1/peso) (quanto maior o peso, maior a chance de entrar e de vir antes).
// Cobertura: entra 1 cartão de teoria e 1 atividade de cada metodologia presente, quando a etapa comporta,
// então nenhuma metodologia some por completo. "maxRun" = teto de atividades seguidas da mesma metodologia.
// Vídeo: quem marcou "Vídeos" vê o cartão do vídeo no início e na metade da etapa; os demais, só no início.
const WEIGHTS = { base: 1.0, pref: 2.0, other: 0.7, maxRun: 2 };
const METHOD_OF = {
  sentence: "games",
  math: "games",
  memory: "games",
  match: "art",
  spell: "art",
  listen: "music",
};
const picked = () =>
  new Set(
    ((S.u && S.u.tags) || []).filter((t) =>
      ["games", "art", "music"].includes(t),
    ),
  );
const hasVideoPref = () => ((S.u && S.u.tags) || []).includes("videos");
const catOf = (a) =>
  a.type === "learn" ? "learn" : METHOD_OF[a.type] || "quiz";
const weightOf = (a) => {
  const p = picked(),
    m = METHOD_OF[a.type];
  if (!m || !p.size) return WEIGHTS.base;
  return p.has(m) ? WEIGHTS.pref : WEIGHTS.other;
};
// escolhe n atividades do conjunto e devolve já na ordem em que serão feitas
function pickItems(pool, n) {
  const left = pool.map((a) => ({
      a,
      k: Math.pow(Math.random(), 1 / weightOf(a)),
    })),
    out = [],
    take = (s) => {
      out.push(s);
      left.splice(left.indexOf(s), 1);
    },
    best = (l) => l.reduce((m, s) => (s.k > m.k ? s : m), l[0]);
  const theory = left.filter((s) => s.a.type === "learn");
  if (theory.length) take(best(theory)); // um cartão de teoria abre a etapa
  [...new Set(left.map((s) => catOf(s.a)))].forEach((c) => {
    const l = left.filter((s) => catOf(s.a) === c);
    if (out.length < n && l.length && !out.some((s) => catOf(s.a) === c))
      take(best(l));
  });
  while (out.length < n && left.length) take(best(left));
  // ordem: teoria primeiro; o resto pela chave, sem passar do teto de repetição seguida
  const first = out.filter((s) => s.a.type === "learn"),
    rest = out.filter((s) => s.a.type !== "learn").sort((x, y) => y.k - x.k),
    seq = [...first];
  let run = 0,
    last = null;
  while (rest.length) {
    let i = rest.findIndex(
      (s) => !(catOf(s.a) === last && run >= WEIGHTS.maxRun),
    );
    if (i < 0) i = 0;
    const s = rest.splice(i, 1)[0];
    run = catOf(s.a) === last ? run + 1 : 1;
    last = catOf(s.a);
    seq.push(s);
  }
  return seq.map((s) => s.a);
}

// abre uma missão; se já estava concluída, vira revisão (volta às etapas antigas da trilha)
const start = (k) => {
  const all = pathOf(S.subject)[k],
    practice = lessonDone(all),
    n = STEPS[((S.u || {}).settings || {}).sessionLength] || STEPS.medium,
    // quem pausou continua de onde parou
    count = Math.max(1, practice ? n : n - all.filter((a) => a.done).length),
    items = pickItems(practice ? [...all] : all.filter((a) => !a.done), count),
    video = (
      all.find((a) => a.video && a.video.rec) ||
      all.find((a) => a.video) ||
      {}
    ).video;
  S.les = {
    items,
    i: 0,
    cr: 0,
    xp: 0,
    ok: 0,
    practice,
    video,
    vids:
      hasVideoPref() && items.length >= 6
        ? [0, Math.floor(items.length / 2)]
        : [0],
  };
  S.mshow = null;
  S.pend = 0;
  resetExercise();
  // quem prefere vídeos já vê o vídeo aberto antes da etapa (ele só toca se a pessoa apertar)
  S.vidOpen = hasVideoPref() && !!video;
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

// ===== Balão de confirmação: abre abaixo do botão, com seta (Esc ou clique fora fecham; clique duplo não abre duas vezes) =====
let popClose = null;
function askStart(k, btn) {
  if (S.starting) return;
  if (popClose) popClose(); // já havia um balão aberto: fecha antes de abrir o novo
  const l = pathOf(S.subject)[k];
  if (!l || !btn) return;
  S.asking = true;
  const done = lessonDone(l),
    rec = l.some((a) => a.video && a.video.rec),
    o = document.createElement("div");
  o.className = "pop";
  o.setAttribute("role", "dialog");
  o.setAttribute("aria-label", l[0].ltitle);
  o.innerHTML = `<span class="pop-arrow" aria-hidden="true"></span>
    <b class="ptitle">${esc(l[0].ltitle)}</b>
    <p class="psub">${done ? "Quer rever? É só praticar de novo, sem pressa." : "Vamos começar? Sem cronômetro, no seu ritmo."}</p>
    ${rec ? `<span class="badge rec">${ic("play")} Vídeo recomendado</span>` : ""}
    <button class="btn alt" data-x>Cancelar</button><button class="btn go" data-go>Começar</button>`;
  document.body.append(o);

  // posição: logo abaixo do botão, centralizado nele e sem sair da tela
  const place = () => {
    const r = btn.getBoundingClientRect(),
      w = Math.min(340, innerWidth - 24),
      cx = r.left + r.width / 2,
      left = Math.max(12, Math.min(cx - w / 2, innerWidth - w - 12));
    o.style.width = w + "px";
    o.style.left = left + scrollX + "px";
    o.style.top = r.bottom + scrollY + 20 + "px";
    o.firstChild.style.left =
      Math.max(18, Math.min(cx - left, w - 18)) - 10 + "px";
  };
  place();
  // se a parte de baixo do balão ficar escondida (ou atrás da barra de abas), rola a página até ele aparecer
  const room = innerWidth < 1000 ? 96 : 20,
    over = o.getBoundingClientRect().bottom - (innerHeight - room);
  if (over > 0)
    scrollBy({ top: over, behavior: calmMotion() ? "auto" : "smooth" });

  const onKey = (e) => e.key === "Escape" && close(),
    onDown = (e) => {
      if (!o.contains(e.target)) close();
    },
    close = () => {
      removeEventListener("keydown", onKey);
      removeEventListener("pointerdown", onDown, true);
      removeEventListener("resize", close);
      o.remove();
      S.asking = false;
      popClose = null;
      if (btn.isConnected) btn.focus({ preventScroll: true });
    };
  popClose = close;
  addEventListener("keydown", onKey);
  addEventListener("pointerdown", onDown, true);
  addEventListener("resize", close);
  o.querySelector("[data-x]").onclick = close;
  o.querySelector("[data-go]").onclick = (e) => {
    if (S.starting) return;
    S.starting = true;
    e.currentTarget.disabled = true;
    popClose = null;
    removeEventListener("keydown", onKey);
    removeEventListener("pointerdown", onDown, true);
    removeEventListener("resize", close);
    o.remove();
    S.asking = false;
    start(k);
    S.starting = false;
  };
  o.querySelector("[data-go]").focus({ preventScroll: true });
}

// ===== Trilha: começa embaixo e a progressão sobe =====
const trailFocus = () => {
  const c = document.getElementById("curnode");
  if (c) c.scrollIntoView({ block: "center" });
};
const setSubject = (s) => {
  if (popClose) popClose();
  S.subject = s;
  draw();
  trailFocus();
  trailFade();
};

// Itens que se aproximam do topo fixo vão ficando transparentes até sumir
let fadeRaf = 0;
function trailFade() {
  if (S.view !== "trail") return;
  const hd = document.querySelector(".trail-sticky");
  if (!hd) return;
  const hb = hd.getBoundingClientRect().bottom;
  document.querySelectorAll(".path .pn, .ublock .unit").forEach((el) => {
    const o = Math.max(
      0,
      Math.min(1, (el.getBoundingClientRect().top - hb) / 110),
    );
    el.style.opacity = o >= 1 ? "" : o.toFixed(2);
  });
}
addEventListener(
  "scroll",
  () => {
    if (S.view !== "trail" || fadeRaf) return;
    fadeRaf = requestAnimationFrame(() => {
      fadeRaf = 0;
      trailFade();
    });
  },
  { passive: true },
);
addEventListener("resize", trailFade);

VIEWS.trail = () => {
  const subs = SUBJECTS.filter((s) => S.feed.some((a) => a.subject === s));
  if (!subs.includes(S.subject)) S.subject = subs[0] || S.subject;
  const L = pathOf(S.subject),
    goal = dailyGoal(),
    pct = Math.min(100, (S.u.today / goal) * 100),
    nx = L.findIndex((l) => !lessonDone(l)),
    OFF = [0, 44, 64, 44, 0, -44, -64, -44],
    units = [];
  L.forEach((l, k) => {
    const u = l[0].unit;
    (units[u] ??= { u, title: l[0].utitle, items: [] }).items.push([l, k]);
  });
  const node = ([l, k]) => {
    const d = lessonDone(l),
      cur = k === nx,
      lock = !d && !cur,
      x = OFF[k % OFF.length],
      cls = d ? "dn" : cur ? "cur" : "lock",
      stt = d ? "concluída, toque para rever" : cur ? "atual" : "bloqueada",
      // o ícone da etapa fica no centro; o símbolo de feito vai para o canto superior direito
      ico = lock ? ic("lock") : themeIc("star"),
      seal = d ? `<em class="seal" aria-hidden="true">${ic("check")}</em>` : "";
    return `<div class="pn ${x > 0 ? "ml" : "mr"}" style="--x:${x}px">
      ${cur ? '<span class="start">CONTINUAR</span>' : ""}
      <button class="node-btn ${cls}"${cur ? ' id="curnode"' : ""} ${lock ? 'disabled aria-disabled="true"' : `onclick="askStart(${k},this)"`} aria-label="${esc(l[0].ltitle)}, ${stt}"><span aria-hidden="true">${ico}</span>${seal}</button>
    </div>`;
  };
  // cabeçalho da unidade: o bloco que representa o desbloqueio dela
  const header = (g) => {
    const done = g.items.every(([l]) => lessonDone(l));
    return `<div class="unit${done ? " done" : ""}"><span class="unit-txt"><small>UNIDADE ${String(g.u + 1).padStart(2, "0")} · ${esc(S.subject.toUpperCase())}</small><b>${esc(g.title)}</b></span><span class="unit-ico" role="img" aria-label="${done ? "Bloco da unidade desbloqueado" : "Bloco da unidade ainda bloqueado"}">${ic("box")}<em class="seal${done ? "" : " lockd"}">${ic(done ? "check" : "lock")}</em></span></div>`;
  };
  return `<div class="trail-main"><h1 class="sr">Sua trilha</h1>
    <div class="trail-sticky">
      <div class="trail-top"><div class="row sp"><button class="pill" aria-label="Torre: ${floorsTxt(S.tw.floors)}${S.tw.ready ? ", andar pronto" : ""}" onclick="go('tower')">${ic("layers")} ${S.tw.floors}${S.tw.ready ? " · pronto" : ""}</button>${meter(S.u.crystals)}</div>
      <div class="row sp mt-s"><b>Meta de hoje</b><span class="sub">${Math.min(S.u.today, goal)} / ${goal}</span></div><div class="bar"><b style="width:${pct}%"></b></div></div>
      <div class="tabs">${subs.map((s) => `<button class="${s === S.subject ? "on" : ""}" aria-pressed="${s === S.subject}" onclick="setSubject('${s}')">${s}</button>`).join("")}</div>
    </div>
    ${suggestion()}
    <div class="units">${units
      .filter(Boolean)
      .map(
        (g) =>
          `<section class="ublock">${header(g)}<div class="path">${g.items.map(node).join("")}</div></section>`,
      )
      .join("")}</div></div>
    <aside class="trail-side" aria-label="Seu progresso">
      <section class="panel"><h2>Meta de hoje</h2><p class="sub">${Math.min(S.u.today, goal)} / ${goal} exercícios</p><div class="bar"><b style="width:${pct}%"></b></div></section>
      <section class="panel"><h2>Progresso</h2><p class="sub">${L.filter(lessonDone).length} de ${L.length} etapas em ${S.subject}</p>${meter(S.u.crystals)}</section>
      <section class="panel"><h2>Torre</h2><p class="sub">${floorsTxt(S.tw.floors)}${S.tw.ready ? " · andar pronto" : ""}</p><button class="btn alt" onclick="go('tower')">Ver a Torre</button></section>
    </aside>`;
};
