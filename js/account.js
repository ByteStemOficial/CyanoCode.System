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
// abre uma missão; se já estava concluída, vira revisão (volta às etapas antigas da trilha)
const start = (k) => {
  const all = pathOf(S.subject)[k],
    practice = lessonDone(all),
    n = STEPS[((S.u || {}).settings || {}).sessionLength] || STEPS.medium,
    // quem pausou continua de onde parou
    count = practice ? n : n - all.filter((a) => a.done).length,
    // quem gosta de jogos recebe mais minijogos; depois pesam as tags em comum com os interesses
    rank = (a) =>
      S.u.theme_main === "games" && a.type === "quiz" ? 1 : 0,
    items = (practice ? [...all] : all.filter((a) => !a.done))
      .sort((x, y) => rank(x) - rank(y) || y.score - x.score || x.pos - y.pos)
      .slice(0, count)
      .sort((x, y) => x.pos - y.pos);
  S.les = {
    items,
    i: 0,
    cr: 0,
    xp: 0,
    ok: 0,
    practice,
    video: (all.find((a) => a.video && a.video.rec) || all.find((a) => a.video) || {}).video,
  };
  resetExercise();
  // quem prefere assistir já vê o vídeo aberto antes da etapa (ele só toca se a pessoa apertar)
  S.vidOpen = S.u.theme_main === "videos" && !!S.les.video;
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
