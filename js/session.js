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
  S.selb = null;
  S.erased = false;
  S.fuse = 0;
  S.twMsg = "";
  S.twAsk = false;
  S.res = null;
  S.les = null;
  S.vidOpen = false;
};

// aplica as preferências do perfil (animações reduzidas, texto maior)
const applyPrefs = (st = {}) => {
  const h = document.documentElement.classList;
  h.toggle("calm", !!st.reducedMotion);
  h.toggle("big", st.textSize === "g");
};

// tela de abertura: some quando a primeira tela está pronta
const hideSplash = () => {
  const s = $("#splash");
  if (!s) return;
  s.classList.add("out");
  setTimeout(() => s.remove(), 450);
};
setTimeout(hideSplash, 4000);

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
  if (!S.unsaved) {
    S.world = r.user.world;
    S.build = Array.from({ length: r.user.area ** 2 }, (_, i) =>
      (r.user.build[i] || []).slice(),
    );
  }
  S.blk = S.blk ?? (S.blocks[0] || {}).id;
  return true;
}
async function go(v) {
  S.err = "";
  S.view = v;
  if (v !== "tower") {
    S.twMsg = "";
    S.twAsk = false;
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
  if (v === "interests") {
    S.sel = new Set(S.u.tags);
    S.main = S.u.theme_main || null;
    S.len = (S.u.settings || {}).sessionLength || "medium";
    S.istep = 0;
    S.intSkip = false;
  }
  if (v === "avatar") S.av = { ...AV0, ...S.u.avatar };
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
  nav.innerHTML = NAV.map(
    ([k, i, l]) =>
      `<button class="${v === k ? "on" : ""}"${v === k ? ' aria-current="page"' : ""} onclick="go('${k}')">${ic(i)}<span>${l}</span></button>`,
  ).join("");
  app.className = same && !top ? "" : "enter";
  app.dataset.view = v; // o layout de computador muda conforme a tela
  app.innerHTML = VIEWS[v]();
  window.scrollTo(0, top || !same ? 0 : y);
  if (same)
    app.querySelectorAll(".inv").forEach((e, i) => (e.scrollLeft = sx[i] || 0));
  S.shown = v;
  if (v === "auth") initGoogle();
  if (v === "reward" && !same) burst();
  if (S.fuse && ["trail", "tower", "shop", "atelier", "reward"].includes(v)) {
    showFusion(S.fuse);
    S.fuse = 0;
  }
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
