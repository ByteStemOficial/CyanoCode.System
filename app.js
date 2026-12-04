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
  hist: [],
  build: [],
};
const NAV = [
  ["trail", "🧭", "Trilha"],
  ["practice", "🔁", "Praticar"],
  ["shop", "💎", "Loja"],
  ["atelier", "🧱", "Ateliê"],
  ["profile", "🙂", "Perfil"],
];
const DAILY = 5,
  SIZE = 64;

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
  if ((v === "interests" || v === "profile") && !S.meta)
    S.meta = (await (await fetch("api.php?a=meta")).json()).interests;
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
  app.innerHTML = VIEWS[v]();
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
  `<div class="row sp"><div><h1>${t}</h1><p class="sub">${s}</p></div><div class="mascot"><i></i></div></div>`;
const err = () =>
  S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : "";

// Cubo 3D real: cada bloco tem topo + 4 laterais (altura = largura). Sombras seguem a rotação da tela.
const FACES =
  '<i class="f t"></i><i class="f fr"></i><i class="f rt"></i><i class="f bk"></i><i class="f lf"></i>';
const tx = (b) => (b.tex ? ` tx-${b.tex}` : "");
const CATS = [
  ["build", "Blocos de construção"],
  ["color", "Blocos de cor"],
];
const cubeIcon = (b) =>
  `<span class="ico${tx(b)}" style="--c:${b.color}"><span class="cb">${FACES}</span></span>`;
const shade = (base) => ((base + 45 + S.rot * 90) % 360 < 90 ? 0.3 : 0.15);
const worldHTML = () =>
  `<div class="world" style="--sfr:${shade(90)};--srt:${shade(0)};--sbk:${shade(270)};--slf:${shade(180)};transform:translateY(18px) rotateX(55deg) rotateZ(${45 + S.rot * 90}deg)">${S.build
    .map(
      (c, i) =>
        `<div class="cell" role="button" tabindex="0" aria-label="Casa ${i + 1}" onclick="cell(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();cell(${i})}">${c
          .map((id, h) => {
            const b = S.blocks.find((x) => x.id === id);
            return `<span class="blk${tx(b)}${S.pop === i + "-" + h ? " new" : ""}" style="--c:${b.color};--h:${h}">${FACES}</span>`;
          })
          .join("")}</div>`,
    )
    .join("")}</div>`;

const comboHTML = () => {
  const c = (S.u && S.u.combo) || 0;
  return `<div class="combo" aria-label="${c} de 5 acertos seguidos">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < c ? "on" : ""}"></i>`).join("")}<span>${c ? `${c}/5 · ` : ""}5 acertos seguidos = baú</span></div>`;
};
const chestHTML = (c) => {
  const prize =
    c.type === "crystals"
      ? `<span class="prize-ico">💎</span><b>+${c.amount} cristais</b>`
      : `${cubeIcon(c.block)}<b>${esc(c.block.name)}</b><small class="sub">${c.type === "color" ? "Bloco de cor" : "Bloco de construção"}</small>`;
  return `<div class="chest" role="status"><p class="tag center">BAÚ DE 5 ACERTOS SEGUIDOS!</p><div class="chest-stage"><div class="chest-prize">${prize}</div>
    <svg class="chest-box" viewBox="0 0 64 56" aria-hidden="true"><rect x="6" y="28" width="52" height="24" rx="4" fill="#a8672f"/><rect x="6" y="28" width="52" height="5" fill="#f2b84b"/><g class="chest-lid"><path d="M6 28V22C6 6 58 6 58 22V28Z" fill="#c9843f"/><rect x="6" y="22" width="52" height="5" fill="#f2b84b"/></g><rect x="26" y="25" width="12" height="12" rx="2" fill="#ffc757" stroke="#8a5a20" stroke-width="1.5"/><rect x="30" y="29" width="4" height="5" fill="#8a5a20"/></svg></div></div>`;
};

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
    return `<h1>Sua trilha</h1><p class="sub">Aprender vira criação.</p>
    <div class="row mt"><div class="pill"><span class="flame">🔥</span> ${S.u.streak} ${S.u.streak === 1 ? "dia" : "dias"}</div><div class="pill sun">💎 ${S.u.crystals} cristais</div></div>
    <div class="row sp mt"><b>Meta de hoje</b><span class="sub">${Math.min(S.u.today, DAILY)} / ${DAILY} etapas</span></div><div class="bar"><b style="width:${pct}%"></b></div>
    <div class="tabs">${subs.map((s) => `<button class="${s === S.subject ? "on" : ""}" onclick="S.subject='${s}';draw()">${s}</button>`).join("")}</div>
    <h2 class="mt">${S.subject === "Inglês" ? "O inglês ao seu redor" : "A matemática ao seu redor"}</h2><p class="tag">UNIDADE 01 · ${S.subject.toUpperCase()}</p>
    ${L.map((l, k) => {
      const d = l.every((a) => a.done),
        sc = l.reduce((n, a) => n + a.score, 0);
      return `<button class="step ${d ? "dn" : k === nx ? "go" : ""}" onclick="start(${k})"><span class="node">${d ? "✓" : "▶"}</span>
      <span><b>${esc(l[0].ltitle)}</b>${sc && !d ? '<span class="badge">Para você</span>' : ""}<small>${d ? "Concluído · refazer vale +1 cristal por acerto" : l.length + " etapas · +" + l.length * 2 + " cristais"}</small></span></button>`;
    }).join("")}
    <button class="btn" style="background:var(--ink);color:#fff;text-align:left" onclick="go('atelier')"><b>Ir para o meu Ateliê</b><br><small>Seu mundo está esperando.</small></button>`;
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
    <div class="opts">${a.options.map((o, i) => `<button class="opt ${r ? (i === r.right ? "ok" : i === r.pick ? "no" : "") : ""}" ${r ? "disabled" : ""} onclick="answer(${i})">${esc(o)}</button>`).join("")}</div>${r && r.chest ? chestHTML(r.chest) : ""}
    ${
      r
        ? `<div class="note">${r.correct ? `<b>Muito bem!</b> ${r.crystals ? `+${r.crystals} ${r.crystals > 1 ? "cristais" : "cristal"}${r.xp ? ` · +${r.xp} XP` : ""}` : ""}` : "<b>Quase lá.</b> A resposta certa está em verde."}</div>
      <button class="btn" onclick="${last ? "finish()" : "S.les.i++;S.res=null;draw(true)"}">${last ? "Concluir lição" : "Próxima etapa"}</button>`
        : `<div class="note">${a.done ? "Revisão: cada acerto vale +1 cristal." : "Cada etapa rende material. Esta vale +2 cristais."}</div><button class="link" onclick="hint()">Preciso de ajuda</button>`
    }`;
  },

  reward: () => {
    const l = S.les,
      go_ = Object.keys(S.inv).length ? "atelier" : "shop";
    return `<div class="center"><span class="pill" style="display:inline-flex;flex:none">✓ Lição concluída!</span><div class="cube">${FACES}</div>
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
    S.build.forEach((c) => c.forEach((id) => (cnt[id] = (cnt[id] || 0) + 1)));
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
      )}<button onclick="S.rot++;draw()">↻ Girar</button><button onclick="undo()">↩ Desfazer</button></div>
    <div class="note"><b>O que esta criação mostra</b><br>${tb ? `Você usou ${top[1]} ${top[1] > 1 ? "blocos" : "bloco"} de ${tb.name}!` : "Coloque seu primeiro bloco."}<br><span class="sub">Crie seu próprio mundo.</span></div>
    ${err()}${
      has.length
        ? CATS.map(([cat, title]) => {
            const list = has.filter((b) => b.cat === cat);
            return list.length
              ? `<p class="tag mt">${title.toUpperCase()}</p><div class="inv">${list.map((b) => `<button class="${S.blk === b.id ? "on" : ""}" aria-pressed="${S.blk === b.id}" onclick="S.blk=${b.id};draw()">${cubeIcon(b)}${b.name} ×${S.inv[b.id] - used(b.id)}</button>`).join("")}</div>`
              : "";
          }).join("")
        : `<div class="note">Você ainda não tem blocos. Faça atividades, ganhe cristais e compre na loja.</div><button class="btn" onclick="go('shop')">Ir para a loja</button>`
    }`;
  },

  profile: () => `<h1>${esc(S.u.name)}</h1><p class="sub">${esc(S.u.email)}</p>
    <div class="grid2"><div class="prod"><h2><span class="flame">🔥</span> ${S.u.streak}</h2>dias seguidos</div><div class="prod"><h2>⭐ ${S.u.xp}</h2>XP</div><div class="prod"><h2>🏅 ${Math.floor(S.u.xp / 100) + 1}</h2>nível</div><div class="prod"><h2>💎 ${S.u.crystals}</h2>cristais</div></div>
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
const start = (k) => {
  S.les = { items: lessonsOf(S.subject)[k], i: 0, cr: 0, xp: 0, ok: 0 };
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
  S.res = { ...r, pick: i };
  S.u.combo = r.combo || 0;
  draw();
  if (r.chest) setTimeout(burst, 1100);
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
function cell(i) {
  const c = S.build[i],
    id = S.blk,
    used = S.build.reduce((n, x) => n + x.filter((y) => y === id).length, 0),
    ok = id && used < (S.inv[id] || 0);
  S.err = "";
  const snap = () => {
    S.hist.push(JSON.stringify(S.build));
    queueSave();
  };
  if (S.tool === "place") {
    if (!ok) S.err = "Sem blocos desse tipo. Compre mais na loja.";
    else if (c.length >= 4) S.err = "Altura máxima: 4 blocos.";
    else {
      snap();
      c.push(id);
      S.pop = i + "-" + (c.length - 1);
    }
  } else if (S.tool === "remove") {
    if (c.length) {
      snap();
      c.pop();
    }
  } else if (!c.length) S.err = "Coloque um bloco antes de pintar.";
  else if (!ok) S.err = "Sem blocos desse tipo. Compre mais na loja.";
  else {
    snap();
    c[c.length - 1] = id;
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

load().then((ok) => ok && go("trail"));
draw();
