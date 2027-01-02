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

// limpa o que é do perfil anterior (troca de conta ou de perfil)
const resetLocal = () => {
  S.unsaved = false;
  S.hist = [];
  S.falls = {};
  S.blk = null;
  S.marks = [];
  S.erased = false;
  S.mshow = null;
  S.pend = 0;
  S.twMsg = "";
  S.twAsk = false;
  S.res = null;
  S.les = null;
  S.vidOpen = false;
  S.feed = null;
};

// aplica as preferências do perfil (tema, letra, densidade, animações)
// uma cópia fica no aparelho para a abertura já vir no tema certo; o servidor continua sendo a fonte
const PREFS_KEY = "cy_prefs";
const applyPrefs = (st = {}) => {
  const h = document.documentElement.classList;
  h.toggle("calm", !!st.reducedMotion);
  h.toggle("big", st.textSize === "g");
  h.toggle("huge", st.textSize === "gg");
  h.toggle("dark", st.theme === "dark");
  h.toggle("dens-img", st.density === "img");
  h.toggle("dens-text", st.density === "text");
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", st.theme === "dark" ? "#0c1d26" : "#00b8c8");
  try {
    const { reducedMotion, textSize, theme, density } = st;
    localStorage.setItem(PREFS_KEY, JSON.stringify({ reducedMotion, textSize, theme, density }));
  } catch (e) {}
};
try {
  applyPrefs(JSON.parse(localStorage.getItem(PREFS_KEY)) || {});
} catch (e) {}

// tela de abertura: some quando a primeira tela está pronta
const hideSplash = () => {
  const s = $("#splash");
  if (!s) return;
  s.classList.add("out");
  setTimeout(() => s.remove(), 450);
};
setTimeout(hideSplash, 4000);

// ===== Barra de abas no celular: sempre colada na parte realmente visível da tela =====
// (navegadores com barra que aparece e some deixam a barra fixa cortada; aqui a posição é recalculada)
let navRaf = 0;
function fitNav() {
  if (innerWidth >= 1000) {
    nav.style.top = nav.style.bottom = "";
    return;
  }
  const h = nav.offsetHeight;
  if (!h || nav.hidden) return;
  const vv = window.visualViewport,
    top = vv ? vv.offsetTop + vv.height : innerHeight;
  nav.style.bottom = "auto";
  nav.style.top = Math.round(top - h) + "px";
}
const fitNavSoon = () => {
  if (navRaf) return;
  navRaf = requestAnimationFrame(() => {
    navRaf = 0;
    fitNav();
  });
};
addEventListener("resize", fitNavSoon);
addEventListener("orientationchange", () => setTimeout(fitNav, 250));
addEventListener("scroll", fitNavSoon, { passive: true });
if (window.visualViewport) {
  visualViewport.addEventListener("resize", fitNavSoon);
  visualViewport.addEventListener("scroll", fitNavSoon);
}

async function load() {
  await flush();
  const r = await api("me");
  if (r.error) return go("auth");
  S.step = r.step || null;
  S.acct = r.account || null;
  S.profiles = r.profiles || [];
  if (!r.user) {
    S.u = null; // cadastro incompleto: ainda não há perfil para usar
    return true;
  }
  Object.assign(S, {
    u: r.user,
    inv: r.inv,
    blocks: r.blocks,
    upgrades: r.upgrades,
    tw: r.tower,
  });
  applyPrefs(r.user.settings);
  checkFusion();
  // não sobrescreve uma construção em andamento no Ateliê (só se o terreno mudou de tamanho)
  const size = r.user.area ** 2,
    editing = S.view === "atelier" && S.build && S.build.length === size;
  if (!S.unsaved && !saveT && !editing) {
    S.world = r.user.world;
    S.build = Array.from({ length: size }, (_, i) =>
      (r.user.build[i] || []).slice(),
    );
  }
  S.blk = S.blk ?? (S.blocks[0] || {}).id;
  return true;
}
// prepara o que cada tela precisa antes de desenhar
const prep = (v) => {
  if (v === "interests") {
    S.sel = new Set(S.u.tags);
    S.main = S.u.theme_main || null;
    S.neuro = [...((S.u.settings || {}).neuro || [])];
    S.neuroApply = false;
    S.istep = 0;
  }
  if (v === "settings") {
    S.av = { ...AV0, ...S.u.avatar };
    S.nameDraft = null;
    S.saved = "";
  }
};
async function go(v) {
  S.err = "";
  const from = S.shown;
  S.view = v;
  if (v !== "tower") {
    S.twMsg = "";
    S.twAsk = false;
  }
  // Troca rápida: se já temos os dados, desenha na hora e atualiza em segundo plano
  const warm =
    v !== "auth" &&
    S.u &&
    !S.step &&
    S.cfg &&
    VIEWS[v] &&
    (v !== "trail" || S.feed) &&
    !["act", "reward", "setup", "auth", "interests"].includes(from);
  if (warm) {
    prep(v);
    draw();
    hideSplash();
    const nb = S.build ? S.build.length : 0;
    if (!(await load())) return;
    if (S.step) {
      S.view = "setup";
      return draw(true);
    }
    if (v === "trail")
      try {
        S.feed = await (await fetch("api.php?a=feed")).json();
      } catch (e) {}
    if (S.view !== v || S.asking) return;
    const grew = (S.build ? S.build.length : 0) !== nb;
    if (
      ["trail", "tower", "shop", "settings"].includes(v) ||
      (v === "atelier" && grew)
    )
      draw();
    return;
  }
  if (!S.cfg)
    try {
      S.cfg = await (await fetch("api.php?a=meta")).json();
      S.meta = S.cfg.interests || {};
      S.gid = S.cfg.googleClientId || "";
    } catch (e) {}
  if (v !== "auth") {
    if (!(await load())) return;
    if (S.step)
      v = S.view = "setup"; // cadastro incompleto: continua de onde parou
    else if (v === "setup") v = S.view = "trail";
  }
  if (v === "trail") S.feed = await (await fetch("api.php?a=feed")).json();
  prep(v);
  draw();
  hideSplash();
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
  nav.hidden = !NAVVIEWS.includes(v);
  nav.innerHTML = `<div class="brand">${mascot("happy", "sm")}<b>CyanCube</b></div>` + NAV.map(
    ([k, i, l]) =>
      `<button class="${v === k ? "on" : ""}" aria-label="${l}"${v === k ? ' aria-current="page"' : ""} onclick="go('${k}')">${ic(i)}<span>${l}</span></button>`,
  ).join("");
  fitNav();
  app.className = same && !top ? "" : "enter";
  app.dataset.view = v; // o layout de computador muda conforme a tela
  app.innerHTML = VIEWS[v]();
  window.scrollTo(0, top || !same ? 0 : y);
  if (same)
    app.querySelectorAll(".inv").forEach((e, i) => (e.scrollLeft = sx[i] || 0));
  S.shown = v;
  if (v === "auth") initGoogle();
  if (v === "trail" && !same) trailFocus(); // a trilha começa embaixo: leva até a etapa atual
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
  if (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("calm")
  )
    return;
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
