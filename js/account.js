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

// As lições (lessonDone, pathOf, start, nextStep, finish) e o motor de interesses ficam em js/trail.js.
// Ajustes e perguntas iniciais ficam em js/settings.js.
