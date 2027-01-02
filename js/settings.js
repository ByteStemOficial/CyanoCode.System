// ===== Ajustes (5 abas), perfil/personagem e perguntas iniciais =====
const TABS = [
  ["comfort", "Conforto", "leaf"],
  ["profile", "Perfil", "smile"],
  ["interests", "Interesses", "star"],
  ["account", "Conta", "lock"],
];
const st_ = () => (S.u && S.u.settings) || {};
const level = () => Math.floor(S.u.xp / 100) + 1;

// interruptor: o estado aparece na posição, no símbolo e para o leitor de tela (sem "ligado/desligado")
const sw = (k, label, sub, on, val = !on) =>
  `<div class="setrow"><div><b>${label}</b><small class="sub">${sub}</small></div><button class="switch ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${label}" onclick="setSet('${k}',${JSON.stringify(val).replace(/"/g, "'")})"><i></i></button></div>`;
// escolha única em botões
const seg = (k, cur, opts, label) =>
  `<div class="chips" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button class="chip ${cur === v ? "on" : ""}" aria-pressed="${cur === v}" onclick="setSet('${k}','${v}')">${cur === v ? ic("check") : ""}${l}</button>`).join("")}</div>`;

const comfortHTML = () => {
  const s = st_();
  return `<section class="panel-s"><h2>Tamanho da letra</h2>${seg(
    "textSize",
    s.textSize || "m",
    [
      ["m", "Normal"],
      ["g", "Grande"],
      ["gg", "Muito grande"],
    ],
    "Tamanho da letra",
  )}</section>
  <section class="panel-s"><h2>Tema</h2>${seg(
    "theme",
    s.theme || "light",
    [
      ["light", "Claro"],
      ["dark", "Escuro"],
    ],
    "Tema",
  )}</section>
  <section class="panel-s"><h2>Telas com</h2>${seg(
    "density",
    s.density || "mix",
    [
      ["img", "Mais imagens"],
      ["mix", "Equilibrado"],
      ["text", "Mais texto"],
    ],
    "Densidade visual",
  )}</section>
  ${sw("reducedMotion", "Animações reduzidas", "Menos movimento na tela.", !!s.reducedMotion)}
  ${sw("sound", "Som", "Sons curtos nas respostas e nos ritmos.", s.sound !== false)}`;
};

// ----- interesses: metodologias (várias) e temas de hiperfoco (vários, um principal) -----
const METHOD_DESC = {
  games: "Jogos e desafios",
  videos: "Assistir explicações",
  music: "Sons e ritmos",
  art: "Traçar e ver imagens",
};
const methodCards = (sel, fn) =>
  `<div class="igrid">${(S.cfg.methods || [])
    .map((k) => {
      const on = sel.has(k);
      return `<button class="icard ${on ? "on" : ""}" aria-pressed="${on}" onclick="${fn}('${k}')">${ic(INT_IC[k] || "star")}<span>${esc(S.meta[k])}</span><small class="dx">${METHOD_DESC[k] || ""}</small>${on ? `<span class="icheck" aria-hidden="true">${ic("check")}</span>` : ""}</button>`;
    })
    .join("")}</div>`;
const themeCards = (sel, main, fn) =>
  `<div class="igrid themes">${(S.cfg.themes || [])
    .map((k) => {
      const on = sel.has(k);
      return `<button class="icard ${on ? "on" : ""}" aria-pressed="${on}" onclick="${fn}('${k}')">${pic((THEMES[k] || {}).pic || "star")}<span>${esc(S.meta[k])}</span>${on ? `<span class="icheck" aria-hidden="true">${ic(k === main ? "star" : "check")}</span>` : ""}</button>`;
    })
    .join("")}</div>`;
const themesOf = (sel) => (S.cfg.themes || []).filter((k) => sel.has(k));
const mainChips = (sel, main, fn) => {
  const t = themesOf(sel);
  return t.length > 1
    ? `<p class="tag mt">QUAL APARECE MAIS?</p><div class="chips">${t.map((k) => `<button class="chip ${k === main ? "on" : ""}" aria-pressed="${k === main}" onclick="${fn}('${k}')">${k === main ? ic("star") : ""}${esc(S.meta[k])}</button>`).join("")}</div>`
    : "";
};
async function saveInterests(tags, main) {
  const r = await api("interests", { tags, main });
  S.err = r.error || "";
  if (!r.error) {
    S.u.tags = tags;
    S.u.theme_main =
      tags.includes(main) && (S.cfg.themes || []).includes(main)
        ? main
        : themesOf(new Set(tags))[0] || null;
  }
  draw();
}
const toggleTag = (k) => {
  const s = new Set(S.u.tags);
  s.has(k) ? s.delete(k) : s.add(k);
  saveInterests([...s], S.u.theme_main);
};
const setMain = (k) => saveInterests([...S.u.tags], k);

// ----- neurodivergência: opcional -----
const NEURO = [
  ["adhd", "TDAH", { sessionLength: "short" }, "etapas curtas"],
  ["autism", "Autismo (TEA)", { reducedMotion: true }, "menos animações"],
  ["dyslexia", "Dislexia", { textSize: "g" }, "letra maior"],
  ["dyscalculia", "Discalculia", { density: "img" }, "mais imagens"],
  ["other", "Outra", {}, ""],
];
const neuroChips = (list, fn) =>
  `<div class="chips">${NEURO.map(([k, l]) => {
    const on = list.includes(k);
    return `<button class="chip ${on ? "on" : ""}" aria-pressed="${on}" onclick="${fn}('${k}')">${on ? ic("check") : ""}${l}</button>`;
  }).join("")}</div>`;
const NEURO_NOTE =
  "Opcional. Serve só para sugerir ajustes. Não é diagnóstico, não aparece para outras pessoas e você pode apagar quando quiser.";
const neuroTips = (list) => NEURO.filter(([k, , , t]) => t && list.includes(k));
const flip_ = (list, k) =>
  list.includes(k) ? list.filter((x) => x !== k) : [...list, k];
const toggleNeuro = (k) => setSet("neuro", flip_(st_().neuro || [], k));
async function applyNeuro() {
  const patch = Object.assign(
    {},
    ...neuroTips(st_().neuro || []).map((n) => n[2]),
  );
  for (const [k, v] of Object.entries(patch)) await setSet(k, v);
}

// ----- perfil e personagem -----
const profileHTML = () => {
  const av = avatarSVG(S.av);
  return `<header class="pf-head"><button class="pf-back" aria-label="Voltar" onclick="setTab('comfort')">${ic("back")}</button><div class="avatar pf-mini">${av}</div><div class="pf-id"><b>${esc(S.u.name)}</b><small>Nível ${level()} · ${S.u.xp} XP</small></div></header>
  <div class="pf">
    <div class="pf-form">
      <label class="pf-label" for="pname">Nome</label>
      <div class="row"><input id="pname" maxlength="40" autocomplete="off" value="${esc(S.nameDraft ?? S.u.name)}" oninput="S.nameDraft=this.value"><button class="btn pf-save" onclick="saveName()">Salvar nome</button></div>
      ${Object.entries(PARTS)
        .map(
          ([k, [title, list, color]]) =>
            `<p class="tag mt">${title.toUpperCase()}</p><div class="chips">${list
              .map((o, i) =>
                color
                  ? `<button class="swatch ${S.av[k] === i ? "on" : ""}" style="background:${o}" aria-label="${title} ${i + 1}" aria-pressed="${S.av[k] === i}" onclick="setAv('${k}',${i})"></button>`
                  : `<button class="chip ${S.av[k] === i ? "on" : ""}" aria-pressed="${S.av[k] === i}" onclick="setAv('${k}',${i})">${o[0]}</button>`,
              )
              .join("")}</div>`,
        )
        .join("")}
      <button class="btn" onclick="saveAvatar()">Salvar personagem</button>
    </div>
    <aside class="pf-side" aria-label="Seu personagem">
      <div class="avatar xl">${av}</div><b>${esc(S.u.name)}</b><span>Nível ${level()} · ${S.u.xp} XP</span>
      <div class="bar" role="img" aria-label="${S.u.xp % 100} de 100 XP para o próximo nível"><b style="width:${S.u.xp % 100}%"></b></div>
    </aside>
  </div>`;
};
async function saveName() {
  const name = (S.nameDraft ?? S.u.name).trim(),
    r = await api("profile", { name });
  S.err = r.error || "";
  if (!r.error) {
    S.u.name = name;
    S.nameDraft = null;
    S.saved = "Nome salvo.";
    await load();
  }
  draw();
}
async function saveAvatar() {
  const r = await api("avatar", { avatar: S.av });
  S.err = r.error || "";
  if (!r.error) {
    S.u.avatar = { ...S.av };
    S.saved = "Personagem salvo.";
  }
  draw();
}
const setTab = (t) => {
  S.tab = t;
  S.err = "";
  S.saved = "";
  draw(true);
  app.querySelector(`[data-tab="${t}"]`)?.focus({ preventScroll: true });
};

VIEWS.settings = () => {
  const t = S.tab || "comfort",
    s = st_();
  app.dataset.sub = t;
  const panel = {
    comfort: () => `<section class="panel-s"><h2>Duração das etapas</h2>${seg(
      "sessionLength",
      s.sessionLength || "medium",
      [
        ["short", "Curta"],
        ["medium", "Média"],
        ["long", "Longa"],
      ],
      "Duração das etapas",
    )}
        <p class="sub small">Meta por dia: curta 3, média 6, longa 10 exercícios.</p></section>
      ${comfortHTML()}`,
    profile: profileHTML,
    interests:
      () => `<section class="panel-s"><h2>Como você prefere estudar?</h2><p class="sub dx">O que você marcar aparece mais vezes. O resto continua aparecendo.</p>${methodCards(new Set(S.u.tags), "toggleTag")}</section>
      <section class="panel-s"><h2>Temas favoritos</h2>${themeCards(new Set(S.u.tags), S.u.theme_main, "toggleTag")}${mainChips(new Set(S.u.tags), S.u.theme_main, "setMain")}</section>
      <section class="panel-s"><h2>Adaptações</h2><p class="sub small">${NEURO_NOTE}</p>${neuroChips(s.neuro || [], "toggleNeuro")}
        ${
          neuroTips(s.neuro || []).length
            ? `<button class="btn alt" onclick="applyNeuro()">Aplicar sugestão: ${neuroTips(
                s.neuro,
              )
                .map((n) => n[3])
                .join(", ")}</button>`
            : ""
        }</section>`,
    account:
      () => `<section class="panel-s"><h2>Sua conta</h2><p class="sub">${esc(S.u.email || (S.acct ? "Acompanhado por " + S.acct.name : ""))}</p>
        <button class="btn alt" onclick="logout()">Sair</button></section>
      ${S.inst ? `<section class="panel-s"><h2>Aplicativo</h2><button class="btn alt" onclick="installApp()">${ic("download")} Instalar na tela inicial</button></section>` : ""}
      ${
        S.acct && S.acct.role === "guardian"
          ? `<section class="panel-s"><h2>Perfis que você acompanha</h2><div class="chips">${S.profiles.map((p) => `<button class="chip ${p.id === S.u.id ? "on" : ""}" aria-pressed="${p.id === S.u.id}" onclick="switchP(${p.id})">${esc(p.name)}</button>`).join("")}</div>
          <button class="btn alt" onclick="addProfile()">Adicionar perfil</button><button class="btn alt" onclick="delProfile(${S.u.id})">Excluir este perfil</button></section>`
          : ""
      }
      <button class="link" onclick="delAccount()">Excluir minha conta e meus dados</button>`,
  };
  return `<div class="page-top set-title"><h1>Ajustes</h1></div>
  <nav class="tabs set-tabs" aria-label="Categorias dos ajustes">${TABS.map(([k, l, i]) => `<button data-tab="${k}" class="${t === k ? "on" : ""}" ${t === k ? 'aria-current="true"' : ""} onclick="setTab('${k}')">${ic(i)}<span>${l}</span></button>`).join("")}</nav>
  ${err()}${S.saved ? `<div class="note" role="status">${ic("check")} ${S.saved}</div>` : ""}
  <div class="set-body set-${t}">${panel[t]()}</div>`;
};

// ----- perguntas iniciais: 1 metodologia · 2 conforto · 3 temas · 4 neurodivergência (opcional) -----
const STEPS_TXT = [
  ["Como você prefere aprender?", "Pode marcar mais de um."],
  ["Do seu jeito", "Ajuste agora. Dá para mudar depois."],
  ["Seus temas favoritos", "Eles aparecem nos exemplos."],
  ["Quer contar mais uma coisa?", "Você pode pular."],
];
VIEWS.interests = () => {
  const n = S.istep,
    [t, sub] = STEPS_TXT[n],
    body = [
      () => methodCards(S.sel, "obPick"),
      comfortHTML,
      () =>
        themeCards(S.sel, S.main, "obPick") +
        mainChips(S.sel, S.main, "obMain"),
      () => `<p class="note">Você tem alguma neurodivergência? ${NEURO_NOTE}</p>${neuroChips(S.neuro, "obNeuro")}
        ${
          neuroTips(S.neuro).length
            ? `<label class="check"><input type="checkbox" ${S.neuroApply ? "checked" : ""} onchange="S.neuroApply=this.checked"><span>Aplicar os ajustes sugeridos: ${neuroTips(
                S.neuro,
              )
                .map((x) => x[3])
                .join(", ")}.</span></label>`
            : ""
        }`,
    ][n];
  return `${head(t, sub, n === 3 ? "think" : "happy")}<div class="steps" aria-hidden="true">${STEPS_TXT.map((_, i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div><p class="sub small">Pergunta ${n + 1} de ${STEPS_TXT.length}</p>
  <div class="ob">${body()}</div>${err()}
  <button class="btn" onclick="obNext()">${n === 3 ? "Começar" : "Continuar"}</button>
  <div class="obrow">${n ? '<button class="link" onclick="obTo(S.istep-1)">Voltar</button>' : ""}<button class="link" onclick="obNext(true)">Pular</button></div>`;
};
const obPick = (k) => {
  S.sel.has(k) ? S.sel.delete(k) : S.sel.add(k);
  if (!S.sel.has(S.main)) S.main = null;
  draw();
};
const obMain = (k) => {
  S.main = k;
  draw();
};
const obNeuro = (k) => {
  S.neuro = flip_(S.neuro, k);
  draw();
};
const obTo = (n) => {
  S.istep = n;
  S.err = "";
  draw(true);
  const h = app.querySelector("h1,h2");
  if (h) {
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
};
async function obNext(skip) {
  if (skip && S.istep === 3) S.neuro = [];
  if (S.istep < 3) return obTo(S.istep + 1);
  const r = await api("interests", {
    tags: [...S.sel],
    main: S.main || themesOf(S.sel)[0] || null,
  });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  const patch = S.neuroApply
    ? Object.assign({}, ...neuroTips(S.neuro).map((x) => x[2]))
    : {};
  const r2 = await api("settings", { settings: { neuro: S.neuro, ...patch } });
  if (r2.error) {
    S.err = r2.error;
    return draw();
  }
  S.err = "";
  go("trail");
}
