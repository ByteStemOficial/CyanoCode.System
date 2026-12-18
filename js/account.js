// salva uma preferência e aplica na hora
async function setSet(k, v) {
  const r = await api("settings", { settings: { [k]: v } });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.err = "";
  S.u.settings = { ...S.u.settings, [k]: v };
  applyPrefs(S.u.settings);
  draw();
}

// ===== Instalação (PWA) e modo offline =====
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  S.inst = e;
  if (S.view === "settings" && S.u) draw();
});
addEventListener("appinstalled", () => {
  S.inst = null;
  if (S.view === "settings" && S.u) draw();
});
async function installApp() {
  if (!S.inst) return;
  S.inst.prompt();
  try {
    await S.inst.userChoice;
  } catch (e) {}
  S.inst = null;
  draw();
}
if ("serviceWorker" in navigator)
  addEventListener("load", () =>
    navigator.serviceWorker.register("sw.js").catch(() => {}),
  );

// ===== Login com Google =====
function initGoogle(n = 0) {
  const el = $("#g");
  if (!el || !S.gid) return;
  if (!(window.google && google.accounts && google.accounts.id)) {
    if (n < 20) setTimeout(() => initGoogle(n + 1), 300); // o script do Google ainda está carregando
    return;
  }
  google.accounts.id.initialize({ client_id: S.gid, callback: onGoogle });
  google.accounts.id.renderButton(el, {
    theme: "outline",
    size: "large",
    width: Math.min(330, innerWidth - 40),
    text: "continue_with",
    locale: "pt-BR",
  });
}
async function onGoogle(resp) {
  const r = await api("google", { credential: resp.credential });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  resetLocal();
  go("trail"); // se o cadastro estiver incompleto, o go leva para as telas de cadastro
}

async function auth() {
  const d = { name: $("#n")?.value, email: $("#e").value, pass: $("#p").value },
    r = await api(S.reg ? "register" : "login", d);
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  resetLocal();
  go("trail");
}
const logout = async () => {
  await flush();
  await api("logout");
  S.u = null;
  S.acct = null;
  S.step = null;
  resetLocal();
  applyPrefs({});
  go("auth");
};

// ===== Cadastro, perfis e exclusão de dados =====
async function setup(a, d, first) {
  keep();
  const r = await api(a, d);
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.ck = false;
  S.f = {};
  S.err = "";
  await load();
  if (S.step) {
    S.view = "setup";
    return draw(true);
  }
  go(first ? "interests" : "trail");
}
async function switchP(id) {
  await flush();
  const r = await api("switch", { id });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  resetLocal();
  go("settings");
}
const addProfile = () => {
  S.step = "child";
  S.view = "setup";
  S.ck = false;
  S.f = {};
  S.err = "";
  draw(true);
};
async function delProfile(id) {
  if (
    !confirm(
      "Apagar este perfil e tudo o que foi feito nele? Isso não pode ser desfeito.",
    )
  )
    return;
  const r = await api("delete_profile", { id });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  resetLocal();
  go("settings");
}
async function delAccount() {
  if (
    !confirm("Apagar sua conta e todos os dados? Isso não pode ser desfeito.")
  )
    return;
  const r = await api("delete_account", { confirm: true });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.u = null;
  S.acct = null;
  S.step = null;
  resetLocal();
  applyPrefs({});
  go("auth");
}

const pick = (k) => {
  S.sel.has(k) ? S.sel.delete(k) : S.sel.add(k);
  draw();
};
// vai para outra pergunta (foco no título, para quem usa leitor de tela ou teclado)
const intTo = (n) => {
  S.istep = n;
  S.err = "";
  draw(true);
  const h = app.querySelector("h1,h2");
  if (h) {
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
};
const intNext = () => {
  if (S.istep === 0) {
    S.intSkip = false;
    if (S.sel.size > 1) {
      if (!S.sel.has(S.main)) S.main = null;
      return intTo(1);
    }
    S.main = [...S.sel][0] || null; // 0 ou 1 interesse: não precisa escolher o principal
    return intTo(2);
  }
  if (!S.main) {
    S.err = "Escolha um para continuar.";
    return draw();
  }
  intTo(2);
};
const intSkip = () => {
  S.intSkip = true;
  intTo(2);
};
const intBack = () =>
  intTo(S.istep === 2 && S.sel.size > 1 && !S.intSkip ? 1 : 0);
async function intSave() {
  if (!S.intSkip) {
    const r = await api("interests", { tags: [...S.sel], main: S.main });
    if (r.error) {
      S.err = r.error;
      return draw();
    }
  }
  const r2 = await api("settings", { settings: { sessionLength: S.len } });
  if (r2.error) {
    S.err = r2.error;
    return draw();
  }
  S.err = "";
  go("trail");
}
// As lições (lessonDone, pathOf, start, nextStep, finish) e o motor de interesses ficam em js/trail.js.
