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
  String(s ?? "").replace(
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
  falls: {},
  build: [],
  meta: {}, // interesses (tag => rótulo)
  cfg: null, // configuração pública vinda do servidor
  gid: "", // ID de cliente do Google
  step: null, // etapa de cadastro que falta
  acct: null, // conta que fez login
  profiles: [], // perfis acompanhados (responsável)
  f: {}, // valores digitados nas telas de cadastro
  ck: false, // aceite marcado
  inst: null, // evento de instalação do PWA
  vidOpen: false, // vídeo da etapa aberto
  g: null, // exercício em andamento
  marks: [], // blocos selecionados no Ateliê ("casa-altura")
  erased: false, // mostra o "Desfazer" depois de apagar
  seen: {}, // último saldo visto por perfil (para mostrar a fusão)
  fuse: 0, // nível da fusão a mostrar
  tw: null, // Torre
  twMsg: "", // resultado da última escolha na Torre
  twAsk: false, // confirmação para usar cristais
  istep: 0, // pergunta inicial atual (0 metodologia, 1 conforto, 2 temas, 3 neurodivergência)
  main: null, // tema principal escolhido
  tab: "comfort", // aba dos Ajustes
  neuro: [], // respostas da 4ª pergunta
};
