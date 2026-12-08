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
  String(s).replace(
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
  build: [],
};
const NAV = [
  ["trail", "🧭", "Trilha"],
  ["practice", "🔁", "Praticar"],
  ["shop", "💎", "Loja"],
  ["atelier", "🧱", "Ateliê"],
];
const DAILY = 5,
  SIZE = 64,
  MAXH = 4;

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

async function load() {
  await flush();
  const r = await api("me");
  if (r.error) return go("auth");
  Object.assign(S, { u: r.user, inv: r.inv, blocks: r.blocks });
  if (!S.unsaved) {
    S.world = r.user.world;
    S.build = Array.from({ length: SIZE }, (_, i) =>
      (r.user.build[i] || []).slice(),
    );
  }
  S.blk = S.blk ?? (S.blocks[0] || {}).id;
  return true;
}
async function go(v) {
  S.err = "";
  S.view = v;
  if (v !== "auth") {
    if (!S.u && !(await load())) return;
    await load();
  }
  if (v === "trail" || v === "practice")
    S.feed = await (await fetch("api.php?a=feed")).json();
  if ((v === "interests" || v === "profile" || v === "customize") && !S.meta) {
    const m = await (await fetch("api.php?a=meta")).json();
    S.meta = m.interests;
    S.avOpts = m.avatar;
  }
  if (v === "customize") S.avDraft = { ...avOf() };
  if (v === "interests") S.sel = new Set(S.u.tags);
  draw();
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
  nav.hidden = !["trail", "practice", "shop", "atelier", "profile"].includes(v);
  nav.innerHTML = NAV.map(
    ([k, i, l]) =>
      `<button class="${v === k ? "on" : ""}" onclick="go('${k}')">${i}<br>${l}</button>`,
  ).join("");
  app.className = same && !top ? "" : "enter";
  app.innerHTML = (nav.hidden ? "" : topbar()) + VIEWS[v]();
  S.pop = null;
  window.scrollTo(0, top || !same ? 0 : y);
  if (same)
    app.querySelectorAll(".inv").forEach((e, i) => (e.scrollLeft = sx[i] || 0));
  S.shown = v;
  if (v === "reward" && !same) burst();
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
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
const head = (t, s) =>
  `<div class="row sp"><div><h1>${t}</h1><p class="sub">${s}</p></div></div>`;
// Personagem (avatar): animal + cor de fundo + acessório, salvo na conta
const AV0 = { animal: "🐵", bg: "#00b8c8", acc: "" };
const ACC_POS = { "👓": "eyes", "🕶️": "eyes" };
const avOf = () => ({ ...AV0, ...((S.u && S.u.avatar) || {}) });
const avatarHTML = (a, cls = "") =>
  `<span class="av ${cls}" style="--bg:${a.bg}" aria-hidden="true"><span class="av-a">${a.animal}</span>${a.acc ? `<span class="av-x ${ACC_POS[a.acc] || "top"}">${a.acc}</span>` : ""}</span>`;
function pickAv(k, i) {
  S.avDraft[{ animals: "animal", colors: "bg", accs: "acc" }[k]] =
    S.avOpts[k][i][0];
  draw();
}
async function saveAv() {
  const r = await api("avatar", S.avDraft);
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  go("profile");
}
// Barra superior: perfil (ícone do personagem) no canto esquerdo + sequência e cristais
const topbar = () =>
  `<div class="topbar"><button class="avatar ${S.view === "profile" ? "on" : ""}" onclick="go('profile')" aria-label="Meu perfil e personagem">${avatarHTML(avOf())}</button>
  <div class="stat"><img class="flame" src="public/flame.gif" alt="" width="28" height="28" /> ${S.u.streak}<span class="sr"> ${S.u.streak === 1 ? "dia" : "dias"} seguidos</span></div><div class="stat sun">💎 ${S.u.crystals}<span class="sr"> cristais</span></div></div>`;
const OFF = [0, 46, 70, 46, 0, -46, -70, -46];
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
const worldHTML = () =>
  `<div class="world" style="--sfr:${shade(90)};--srt:${shade(0)};--sbk:${shade(270)};--slf:${shade(180)};transform:translateY(18px) rotateX(${S.tilt}deg) rotateZ(${45 + S.rot * 90}deg)">${S.build
    .map(
      (c, i) =>
        `<div class="cell" role="button" tabindex="0" aria-label="Casa ${i + 1}" data-i="${i}" onclick="cell(${i},event)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();cell(${i})}">${c
          .map((id, h) => {
            if (id == null) return ""; // camada vazia (bloco flutuando acima)
            const b = S.blocks.find((x) => x.id === id);
            return `<span class="blk${tx(b)}${S.pop === i + "-" + h ? " new" : ""}" data-h="${h}" style="--c:${b.color};--h:${h}">${FACES}</span>`;
          })
          .join("")}</div>`,
    )
    .join("")}</div>`;

const comboHTML = () => {
  const c = (S.u && S.u.combo) || 0;
  return `<div class="combo" aria-label="${c} de 5 acertos seguidos">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < c ? "on" : ""}"></i>`).join("")}<span>${c ? `${c}/5 · ` : ""}5 acertos seguidos = baú</span></div>`;
};
const chestText = (c) =>
  c.type === "crystals" ? `+${c.amount} cristais` : `bloco ${c.block.name}`;
// Baú em tela cheia: fica fechado (fechadura tremendo) até a pessoa tocar em qualquer lugar
const chestHTML = (c) => {
  const prize =
    c.type === "crystals"
      ? `<span class="prize-ico">💎</span><b>+${c.amount} cristais</b>`
      : `${cubeIcon(c.block)}<b>${esc(c.block.name)}</b><small>${c.type === "color" ? "Bloco de cor" : "Bloco de construção"}</small>`;
  return `<div class="chest-overlay${S.chestOpen ? " open" : ""}" role="button" tabindex="0" aria-label="Baú de 5 acertos seguidos. Toque para abrir." onclick="chestTap()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();chestTap()}">
    <p class="chest-title">BAÚ DE 5 ACERTOS SEGUIDOS!</p>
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
// Fim de lição: bloco especial aparece girando, sem baú
const unlockHTML = (b) =>
  `<div class="chest-overlay open unlock" role="button" tabindex="0" aria-label="Novo bloco especial desbloqueado: ${esc(b.name)}. Toque para continuar." onclick="unlockTap()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();unlockTap()}">
    <p class="chest-title">LIÇÃO CONCLUÍDA!</p>
    <div class="chest-scene"><span class="chest-rays"></span><span class="chest-glow"></span>
      <div class="chest-prize">${cubeIcon(b)}<b>${esc(b.name)}</b><small>Novo bloco especial desbloqueado</small></div></div>
    <p class="chest-hint">Toque para continuar</p>
  </div>`;
function unlockTap() {
  if (Date.now() - (S.unlockAt || 0) < 900) return;
  S.unlockDone = true;
  draw();
}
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

const VIEWS = {
  auth: () => `<p class="tag">CyanoCode</p>${head("Seu jeito, seu começo", S.reg ? "Crie sua conta para começar." : "Entre para continuar sua trilha.")}
    <div class="mt">${S.reg ? '<input id="n" placeholder="Seu nome" autocomplete="name">' : ""}
    <input id="e" type="email" placeholder="E-mail" autocomplete="email"><input id="p" type="password" placeholder="Senha (6+ caracteres)" autocomplete="${S.reg ? "new" : "current"}-password">
    ${err()}<button class="btn" onclick="auth()">${S.reg ? "Criar conta" : "Entrar"}</button>
    <button class="link" onclick="S.reg=!S.reg;S.err='';draw()">${S.reg ? "Já tenho conta" : "Criar uma conta"}</button></div>`,

  interests:
    () => `<p class="tag">CyanoCode · Seu jeito, seu começo</p>${head("Selecione seus interesses", "Obtenha recomendações de aulas personalizadas.")}
    <p class="tag mt">ESCOLHA QUANTOS QUISER</p>
    <div class="chips">${Object.entries(S.meta)
      .map(
        ([k, l]) =>
          `<button class="chip ${S.sel.has(k) ? "on" : ""}" aria-pressed="${S.sel.has(k)}" onclick="pick('${k}')">${l}</button>`,
      )
      .join("")}</div>
    <button class="btn" onclick="saveInt()">Continuar</button><button class="link" onclick="go('trail')">Pular e configurar depois</button>`,

  trail: () => {
    const subs = [...new Set(S.feed.map((a) => a.subject))],
      L = lessonsOf(S.subject),
      pct = Math.min(100, (S.u.today / DAILY) * 100),
      nx = L.findIndex((l) => !l.every((a) => a.done));
    let n = 0;
    const path = L.map((l, k) => {
      const dn = l.every((a) => a.done),
        sc = l.reduce((t, a) => t + a.score, 0),
        cur = l.findIndex((a) => !a.done);
      const nodes = l
        .map((a, j) => {
          const st = a.done ? "dn" : k === nx && j === cur ? "go" : "up",
            ic = j === l.length - 1 ? "🏆" : a.done ? "✓" : "★",
            x = OFF[n++ % OFF.length];
          return `<div class="pn" style="--x:${x}px">${st === "go" ? '<span class="start">COMEÇAR</span>' : ""}<button class="pbtn ${st}" onclick="start(${k},${j})" aria-label="${esc(a.title)}, etapa ${j + 1} de ${l.length}${a.done ? ", concluída" : ""}">${ic}</button></div>`;
        })
        .join("");
      return `<section class="unit"><div class="ubanner"><span><small>LIÇÃO ${l[0].lesson + 1} · ${S.subject.toUpperCase()}${sc && !dn ? " · PARA VOCÊ" : ""}</small><b>${esc(l[0].ltitle)}</b></span><span class="uic" aria-hidden="true">${cubeIcon({ color: "#2b3036" })}</span></div>${nodes}</section>`;
    }).join("");
    return `<h1 class="sr">Sua trilha</h1>
    <div class="row sp"><b>Meta de hoje</b><span class="sub">${Math.min(S.u.today, DAILY)} / ${DAILY} etapas</span></div><div class="bar"><b style="width:${pct}%"></b></div>
    <div class="tabs">${subs.map((s) => `<button class="${s === S.subject ? "on" : ""}" onclick="S.subject='${s}';draw()">${s}</button>`).join("")}</div>
    <div class="path">${path}<section class="unit"><div class="pn" style="--x:${OFF[n % OFF.length]}px"><button class="pbtn atl" onclick="go('atelier')" aria-label="Ir para o meu Ateliê">🧱</button></div><p class="plabel">Ateliê · seu mundo está esperando</p></section></div>`;
  },

  act: () => {
    const l = S.les,
      a = l.items[l.i],
      r = S.res,
      n = l.items.length,
      last = l.i === n - 1;
    return `<div class="row sp"><span class="tag">${a.subject.toUpperCase()}</span><button class="pill" style="flex:none" onclick="go('${l.practice ? "practice" : "trail"}')">Pausar</button></div>
    <h2 class="mt">${esc(a.ltitle)}</h2><p class="sub">Etapa ${l.i + 1} de ${n}</p><div class="bar"><b style="width:${((l.i + (r ? 1 : 0)) / n) * 100}%"></b></div>${comboHTML()}
    <p class="q">${esc(a.q)}</p><p class="sub">Toque na resposta.</p>
    <div class="opts">${a.options.map((o, i) => `<button class="opt ${r ? (i === r.right ? "ok" : i === r.pick ? "no" : "") : ""}" ${r ? "disabled" : ""} onclick="answer(${i})">${esc(o)}</button>`).join("")}</div>${r && r.chest && !S.chestDone ? chestHTML(r.chest) : ""}
    ${
      r
        ? `<div class="note">${r.correct ? `<b>Muito bem!</b> ${r.crystals ? `+${r.crystals} ${r.crystals > 1 ? "cristais" : "cristal"}${r.xp ? ` · +${r.xp} XP` : ""}` : ""}${r.chest ? `<br>🎁 Baú: ${chestText(r.chest)}` : ""}` : "<b>Quase lá.</b> A resposta certa está em verde."}</div>
      <button class="btn" onclick="${last ? "finish()" : "S.les.i++;S.res=null;draw(true)"}">${last ? "Concluir lição" : "Próxima etapa"}</button>`
        : `<div class="note">${a.done ? "Revisão: cada acerto vale +1 cristal." : "Cada etapa rende material. Esta vale +2 cristais."}</div><button class="link" onclick="hint()">Preciso de ajuda</button>`
    }`;
  },

  reward: () => {
    const l = S.les,
      go_ = Object.keys(S.inv).length ? "atelier" : "shop";
    if (l.unlock && !S.unlockDone && S.shown !== "reward")
      S.unlockAt = Date.now();
    return `${l.unlock && !S.unlockDone ? unlockHTML(l.unlock) : ""}<div class="center"><span class="pill" style="display:inline-flex;flex:none">✓ Lição concluída!</span><div class="cube">${FACES}</div>
    <h1 class="mt">Mais uma ideia<br>para construir.</h1><span class="xp">+${l.xp} XP</span></div>
    <p class="tag mt">SEU NOVO MATERIAL</p><div class="grid2"><div class="prod"><h2>💎 +${l.cr}</h2>Cristais</div><div class="prod"><h2>✔ ${l.ok}/${l.items.length}</h2>Acertos</div></div>
    <p class="sub mt">Agora você tem ${S.u.crystals} cristais para criar.</p>
    <div class="note"><b>Você praticou</b><br>${l.items.map((a) => esc(a.title)).join(", ")}.</div>
    <button class="btn" onclick="go('${go_}')">${go_ === "atelier" ? "Usar no meu Ateliê" : "Comprar blocos na loja"}</button><button class="btn alt" onclick="go('trail')">Continuar trilha</button>`;
  },

  practice: () => {
    const d = S.feed.filter((a) => a.done);
    return `<h1>Praticar</h1><p class="sub">Revise o que já aprendeu, sem pressão e sem limite de tempo.</p>
    ${
      d.length
        ? d
            .map(
              (a) =>
                `<button class="step" onclick="startPractice(${a.id})"><span class="node dn">↻</span><span><b>${esc(a.title)}</b><small>${a.subject} · revisão</small></span></button>`,
            )
            .join("")
        : '<div class="note mt">Conclua uma etapa na trilha para liberar a revisão.</div><button class="btn" onclick="go(\'trail\')">Ir para a trilha</button>'
    }`;
  },

  shop: () => `<h1>Loja de blocos</h1><p class="sub">Troque cristais por blocos e construa no Ateliê.</p>
    <div class="row mt"><div class="pill sun">💎 ${S.u.crystals} cristais</div></div>${err()}
    ${CATS.map(
      ([cat, title]) =>
        `<h2 class="mt">${title}</h2><div class="grid2">${S.blocks
          .filter((b) => b.cat === cat)
          .map(
            (
              b,
            ) => `<div class="prod">${cubeIcon(b)}<b>${b.name}</b><br><small class="sub">Você tem ×${S.inv[b.id] || 0}</small>
      <button data-buy="${b.id}" onclick="buy(${b.id})">💎 ${b.price}</button></div>`,
          )
          .join("")}</div>`,
    ).join("")}`,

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
    const tool = ([k, l]) =>
      `<button class="${S.tool === k ? "on" : ""}" onclick="tool('${k}')">${l}</button>`;
    return `<h1>Meu Ateliê</h1>
    <div class="row"><input id="wn" maxlength="40" aria-label="Nome do mundo" value="${esc(S.world)}" oninput="S.world=this.value;queueSave()"><button class="btn" style="width:auto;margin:10px 0 0;padding:14px 22px" onclick="saveWorld()">Salvar</button></div>
    <div class="stage">${worldHTML()}</div>
    <div class="tools">${[
      ["place", "＋ Colocar"],
      ["remove", "◇ Remover"],
      ["paint", "🖌 Pintar"],
    ]
      .map(tool)
      .join(
        "",
      )}<button onclick="S.rot=Math.round(S.rot)+1;draw()">↻ Girar</button><button onclick="undo()">↩ Desfazer</button></div>
    ${err()}${
      has.length
        ? [...CATS, ["special", "Blocos especiais"]]
            .map(([cat, title]) => {
              const list = has.filter((b) => b.cat === cat);
              return list.length
                ? `<p class="tag mt">${title.toUpperCase()}</p><div class="inv">${list.map((b) => `<button class="${S.blk === b.id ? "on" : ""}" aria-pressed="${S.blk === b.id}" data-blk="${b.id}" onclick="S.blk=${b.id};draw()">${cubeIcon(b)}${b.name} ×${S.inv[b.id] - used(b.id)}</button>`).join("")}</div>`
                : "";
            })
            .join("")
        : `<div class="note">Você ainda não tem blocos. Faça atividades, ganhe cristais e compre na loja.</div><button class="btn" onclick="go('shop')">Ir para a loja</button>`
    }`;
  },

  customize: () => {
    const d = S.avDraft,
      o = S.avOpts,
      opts = (k, key, fn) =>
        o[k]
          .map(
            ([v, l], i) =>
              `<button class="av-opt ${d[key] === v ? "on" : ""}" aria-pressed="${d[key] === v}" aria-label="${esc(l)}" onclick="pickAv('${k}',${i})">${fn(v)}</button>`,
          )
          .join("");
    return `<h1>Seu personagem</h1><p class="sub">Escolha como você aparece no app.</p>
    <div class="av-stage">${avatarHTML(d, "big")}</div>
    <h2>Personagem</h2><div class="av-opts">${opts("animals", "animal", (v) => v)}</div>
    <h2 class="mt">Cor de fundo</h2><div class="av-opts">${opts("colors", "bg", (v) => `<span class="sw" style="background:${v}"></span>`)}</div>
    <h2 class="mt">Acessório</h2><div class="av-opts">${opts("accs", "acc", (v) => v || "✕")}</div>
    ${err()}<button class="btn mt" onclick="saveAv()">Salvar personagem</button><button class="btn alt" onclick="go('profile')">Cancelar</button>`;
  },

  profile:
    () => `<div class="prof-head">${avatarHTML(avOf(), "big")}<div><h1>${esc(S.u.name)}</h1><p class="sub">${esc(S.u.email)}</p></div></div>
    <button class="btn" onclick="go('customize')">🎨 Customizar personagem</button>
    <div class="grid2"><div class="prod"><h2><img class="flame" src="public/flame.gif" alt="" width="32" height="32" /> ${S.u.streak}</h2>dias seguidos</div><div class="prod"><h2>⭐ ${S.u.xp}</h2>XP</div><div class="prod"><h2>🏅 ${Math.floor(S.u.xp / 100) + 1}</h2>nível</div><div class="prod"><h2>💎 ${S.u.crystals}</h2>cristais</div></div>
    <h2 class="mt">Seus interesses</h2><div class="chips">${S.u.tags.map((t) => `<span class="chip on">${S.meta[t]}</span>`).join("") || '<p class="sub">Nenhum interesse escolhido ainda.</p>'}</div>
    <button class="btn alt" onclick="go('interests')">Editar interesses</button><button class="btn alt" onclick="logout()">Sair</button>`,
};

async function auth() {
  const d = { name: $("#n")?.value, email: $("#e").value, pass: $("#p").value },
    r = await api(S.reg ? "register" : "login", d);
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  go(S.reg ? "interests" : "trail");
}
const logout = async () => {
  await api("logout");
  S.u = null;
  go("auth");
};
const pick = (k) => {
  S.sel.has(k) ? S.sel.delete(k) : S.sel.add(k);
  draw();
};
const saveInt = async () => {
  await api("interests", { tags: [...S.sel] });
  go("trail");
};
const lessonsOf = (s) => {
  const L = {};
  S.feed
    .filter((a) => a.subject === s)
    .forEach((a) => (L[a.lesson] ??= []).push(a));
  return Object.values(L)
    .map((x) => x.sort((p, q) => p.id - q.id))
    .sort(
      (x, y) =>
        +!x.every((a) => a.done) - +!y.every((a) => a.done) ||
        y.reduce((n, a) => n + a.score, 0) - x.reduce((n, a) => n + a.score, 0),
    );
};
const start = (k, j = 0) => {
  S.les = { items: lessonsOf(S.subject)[k], i: j, cr: 0, xp: 0, ok: 0 };
  S.unlockDone = false;
  S.res = null;
  S.view = "act";
  draw();
};
const startPractice = (id) => {
  S.les = {
    items: [S.feed.find((a) => a.id === id)],
    i: 0,
    cr: 0,
    xp: 0,
    ok: 0,
    practice: true,
  };
  S.res = null;
  S.view = "act";
  draw();
};
async function answer(i) {
  const r = await api("answer", { id: S.les.items[S.les.i].id, choice: i });
  S.les.cr += r.crystals;
  S.les.xp += r.xp;
  S.les.ok += r.correct ? 1 : 0;
  if (r.unlock) S.les.unlock = r.unlock;
  S.res = { ...r, pick: i };
  S.u.combo = r.combo || 0;
  draw();
  if (r.chest) {
    S.chestOpen = false;
    S.chestDone = false;
    draw();
    document.querySelector(".chest-overlay")?.focus();
  }
}
async function finish() {
  await load();
  if (S.les.practice) return go("practice");
  S.view = "reward";
  draw();
}
const hint = () =>
  alert(
    "Leia com calma e elimine as opções que parecem erradas. Não há limite de tempo.",
  );
async function buy(id) {
  const r = await api("buy", { id });
  S.err = r.error || "";
  await load();
  draw();
  if (!r.error) flashBuy(id);
}
// botão pisca em verde por 1s após a compra
function flashBuy(id) {
  const b = app.querySelector(`[data-buy="${id}"]`);
  if (!b) return;
  const t = b.innerHTML;
  b.classList.add("bought");
  b.textContent = "✓ Comprado";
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
  const snap = () => {
    S.hist.push(JSON.stringify(S.build));
    queueSave();
  };
  if (S.tool === "place") {
    let j = i,
      h = e ? 0 : c.length; // chão = altura 0; teclado = topo da pilha
    if (f && dir) {
      const [dr, dc, dh] = DIRS[dir],
        r = Math.floor(i / 8) + dr,
        k = (i % 8) + dc;
      if (r < 0 || r > 7 || k < 0 || k > 7) {
        S.err = "Fora da área de construção.";
        return draw();
      }
      j = r * 8 + k;
      h = fh + dh;
    }
    const t = S.build[j];
    if (!ok) S.err = "Sem blocos desse tipo. Compre mais na loja.";
    else if (h >= MAXH) S.err = "Altura máxima: 4 blocos.";
    else if (t[h] != null) S.err = "Já existe um bloco aí.";
    else {
      snap();
      while (t.length < h) t.push(null);
      t[h] = id;
      S.pop = j + "-" + h;
    }
  } else if (S.tool === "remove") {
    if (c[at] != null) {
      snap();
      c[at] = null;
      trim(c);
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
  draw();
};
const undo = () => {
  if (S.hist.length) {
    S.build = JSON.parse(S.hist.pop());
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
  w.style.transform = `translateY(18px) rotateX(${S.tilt}deg) rotateZ(${45 + S.rot * 90}deg)`;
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
