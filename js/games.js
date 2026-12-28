// Cyancube – minijogos. Cada exercício vem do banco como { type, c }: nenhum conteúdo fica fixo aqui.

// ===== Desenhos usados como pista (sem emojis). Conteúdo novo também pode apontar para um arquivo de imagem. =====
const O =
  'stroke="#0f2a3a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const eyes = (a, b, y) =>
  `<circle cx="${a}" cy="${y}" r="3" fill="#0f2a3a"/><circle cx="${b}" cy="${y}" r="3" fill="#0f2a3a"/>`;
const PICS = {
  cat: [
    "gato",
    `<path d="M14 54V10l13 12h10l13-12v44Q32 64 14 54Z" fill="#f5a84b" ${O}/>${eyes(25, 39, 34)}<path d="M28 44l4 3 4-3M6 40l12 3M6 50l12-2M58 40l-12 3M58 50l-12-2" fill="none" ${O}/>`,
  ],
  dog: [
    "cachorro",
    `<rect x="14" y="12" width="36" height="42" rx="17" fill="#d9a066" ${O}/><path d="M16 16Q2 16 7 36q4 7 11-2ZM48 16q14 0 9 20-4 7-11-2Z" fill="#8a5a3b" ${O}/>${eyes(25, 39, 29)}<ellipse cx="32" cy="39" rx="5" ry="4" fill="#0f2a3a"/><path d="M27 47q5 4 10 0" fill="none" ${O}/>`,
  ],
  bird: [
    "pássaro",
    `<circle cx="30" cy="34" r="20" fill="#4f9fe0" ${O}/><path d="M48 28l13 5-13 7Z" fill="#f5b82e" ${O}/><path d="M16 34q10 14 24 2" fill="#2f7fc4" ${O}/><path d="M26 54v7M36 53v8" ${O}/>${eyes(38, 38, 27)}`,
  ],
  fish: [
    "peixe",
    `<path d="M44 32l16-14v28Z" fill="#f5832a" ${O}/><ellipse cx="27" cy="32" rx="22" ry="16" fill="#f5a84b" ${O}/>${eyes(17, 17, 28)}<path d="M30 20q8 12 0 24" fill="none" ${O}/>`,
  ],
  apple: [
    "maçã",
    `<path d="M32 20C14 8 4 26 12 44c6 14 14 16 20 11 6 5 14 3 20-11 8-18-2-36-20-24Z" fill="#e5484d" ${O}/><path d="M32 20q0-9 5-13" fill="none" ${O}/><path d="M36 11q9-8 16-3-6 10-16 3Z" fill="#35a853" ${O}/>`,
  ],
  banana: [
    "banana",
    `<path d="M46 8q18 34-10 48Q18 62 7 49q24 2 32-14 6-11 2-25Z" fill="#f7d231" ${O}/>`,
  ],
  orange: [
    "laranja",
    `<circle cx="32" cy="36" r="22" fill="#f5832a" ${O}/><path d="M32 14q6-10 18-6-6 11-18 6Z" fill="#35a853" ${O}/>`,
  ],
  book: [
    "livro",
    `<path d="M32 16Q20 8 5 13v38q15-4 27 4 12-8 27-4V13q-15-5-27 3Z" fill="#fff" ${O}/><path d="M32 16v39M12 23l13 2M12 33l13 2M52 23l-13 2M52 33l-13 2" fill="none" ${O}/>`,
  ],
  sun: [
    "sol",
    `<circle cx="32" cy="32" r="13" fill="#ffc757" ${O}/><path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M52 12l-6 6M18 46l-6 6" ${O}/>`,
  ],
  moon: [
    "lua",
    `<path d="M40 7a26 26 0 1 0 17 39A22 22 0 0 1 40 7Z" fill="#f7e08a" ${O}/>`,
  ],
  star: [
    "estrela",
    `<path d="M32 6l8 17 18 2-13 13 4 19-17-10-17 10 4-19L6 25l18-2Z" fill="#ffc757" ${O}/>`,
  ],
  house: [
    "casa",
    `<path d="M12 30v28h40V30" fill="#f0d9a8" ${O}/><path d="M5 33 32 8l27 25Z" fill="#d9694b" ${O}/><rect x="26" y="40" width="12" height="18" fill="#8a5a3b" ${O}/>`,
  ],
  tree: [
    "árvore",
    `<rect x="27" y="38" width="10" height="22" fill="#8a5a3b" ${O}/><circle cx="32" cy="25" r="20" fill="#35a853" ${O}/>`,
  ],
  ball: [
    "bola",
    `<circle cx="32" cy="32" r="25" fill="#fff" ${O}/><path d="M32 21l11 8-4 13H25l-4-13Z" fill="#0f2a3a"/><path d="M32 21V8M43 29l13-5M39 42l8 11M25 42l-8 11M21 29 8 24" ${O}/>`,
  ],
  car: [
    "carro",
    `<path d="M5 44V32l9-3 7-13h22l9 13 7 3v12Z" fill="#3563d9" ${O}/><path d="M22 28l4-7h12l5 7Z" fill="#bfe9ee" ${O}/><circle cx="18" cy="46" r="7" fill="#33383d" ${O}/><circle cx="46" cy="46" r="7" fill="#33383d" ${O}/>`,
  ],
  hand: [
    "mão",
    `<path d="M20 58 8 38q-1-7 6-4l6 8V14q4-6 8 0v18V9q4-6 8 0v23V12q4-6 8 0v22-13q4-6 8 0v24q-2 15-14 15Z" fill="#f5c6a0" ${O}/>`,
  ],
  eye: [
    "olho",
    `<path d="M4 32q28-32 56 0-28 32-56 0Z" fill="#fff" ${O}/><circle cx="32" cy="32" r="11" fill="#2f6fc4" ${O}/><circle cx="32" cy="32" r="4" fill="#0f2a3a"/>`,
  ],
  foot: [
    "pé",
    `<path d="M22 6h16v30q20 4 20 16 0 6-10 6H20q-8 0-6-12 8-10 8-22Z" fill="#f5c6a0" ${O}/><path d="M46 50v8M52 52v5" ${O}/>`,
  ],
  balloon: [
    "balão",
    `<ellipse cx="32" cy="25" rx="18" ry="21" fill="#ee7fb2" ${O}/><path d="M29 46h6l-3 5q-5 5 2 11" fill="none" ${O}/>`,
  ],
};
Object.assign(PICS, {
  rocket: [
    "foguete",
    `<path d="M32 4q17 14 12 38H20Q15 18 32 4Z" fill="#fff" ${O}/><circle cx="32" cy="23" r="6" fill="#4f9fe0" ${O}/><path d="M20 30 8 48l13-4M44 30l12 18-13-4" fill="#e5484d" ${O}/><path d="M26 46q6 18 12 0" fill="#f5b82e" ${O}/>`,
  ],
  paw: [
    "patinha",
    `<ellipse cx="32" cy="43" rx="15" ry="13" fill="#d9a066" ${O}/><g fill="#d9a066" ${O}><circle cx="11" cy="29" r="6"/><circle cx="23" cy="15" r="7"/><circle cx="41" cy="15" r="7"/><circle cx="53" cy="29" r="6"/></g>`,
  ],
  note: [
    "nota musical",
    `<path d="M24 48V12l28-6v36" fill="none" ${O}/><ellipse cx="16" cy="48" rx="9" ry="7" fill="#8b55c9" ${O}/><ellipse cx="44" cy="42" rx="9" ry="7" fill="#8b55c9" ${O}/>`,
  ],
  play: [
    "botão de vídeo",
    `<rect x="6" y="12" width="52" height="40" rx="10" fill="#e5484d" ${O}/><path d="M26 22l16 10-16 10Z" fill="#fff" ${O}/>`,
  ],
  gamepad: [
    "controle",
    `<path d="M18 18h28q10 0 13 20t-8 16q-6-2-9-10H22q-3 8-9 10Q2 58 5 38t13-20Z" fill="#4f9fe0" ${O}/><path d="M19 26v12M13 32h12" ${O}/><circle cx="43" cy="29" r="3" fill="#fff"/><circle cx="50" cy="36" r="3" fill="#fff"/>`,
  ],
});
// contas usam os desenhos do tema principal
const themed = (a) =>
  a.type === "math" && theme() ? { ...a.c, img: theme().pic } : a.c;
// o tema de hiperfoco também dá o contexto da conta ("Hoje com trens")
const themeLine = (a) =>
  a.type === "math" && theme() && theme().many
    ? `<p class="theme-line">${pic(theme().pic)}<span>Hoje com ${theme().many}</span></p>`
    : "";

const pic = (k) =>
  PICS[k]
    ? `<svg class="pic" viewBox="0 0 64 64" role="img" aria-label="desenho de ${PICS[k][0]}">${PICS[k][1]}</svg>`
    : /[./]/.test(k)
      ? `<img class="pic" src="${esc(k)}" alt="imagem da atividade">`
      : `<b class="pictext">${esc(k)}</b>`;

const SPEAKER =
  '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';

// ===== Áudio: arquivo do conteúdo ou voz do próprio aparelho =====
function say(text, lang = "en-US", url) {
  if (url) return new Audio(url).play().catch(() => {});
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.85;
  speechSynthesis.speak(u);
}
// sons suaves (desligáveis em Ajustes)
let actx = null;
function tone(ok) {
  if (((S.u || {}).settings || {}).sound === false) return;
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  actx = actx || new C();
  (ok ? [523, 659] : [330]).forEach((f, i) => {
    const o = actx.createOscillator(),
      g = actx.createGain(),
      t = actx.currentTime + i * 0.12;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + 0.32);
  });
}

// ===== Estado do exercício =====
const current = () => S.les.items[S.les.i];
function resetExercise() {
  S.res = null;
  S.vidOpen = false;
  window.speechSynthesis?.cancel();
  S.g = {
    picked: [], // peças na resposta (índices)
    choice: null,
    links: {}, // palavra => desenho
    word: null,
    open: [], // cartas viradas
    found: [],
    groups: null,
    wrong: [],
    tries: 0,
    hint: "",
    busy: false,
    strokes: [], // traços do desenho
    drawn: false,
    beats: [], // batidas tocadas pela pessoa
  };
}
const INSTR = {
  learn: "Leia com calma.",
  quiz: "Escolha a resposta.",
  gap: "Escolha o que falta.",
  sentence: "Monte a frase em inglês.",
  match: "Ligue cada palavra ao desenho.",
  memory: "Encontre os pares.",
  spell: "Monte o nome em inglês.",
  listen: "Ouça e escolha.",
  build: "Monte a conta com as peças.",
  group: "Divida em grupos iguais.",
  draw: "Desenhe por cima do guia.",
  rhythm: "Ouça e repita o ritmo.",
};
const instruction = (a) =>
  INSTR[a.type === "math" ? a.c.mode : a.type] || "Resolva.";
const voice = () => current().c.lang || "en-US"; // idioma da voz deste exercício
const speakInstruction = () => say(instruction(current()), "pt-BR");
const speakContent = () => {
  const c = current().c;
  say(c.say, voice(), c.audio);
};
const speakWord = (i) => say(current().c.words[i], voice());

// qualquer mudança na resposta tira o destaque de erro
const edit = (fn) => {
  if (S.res || S.g.busy) return;
  fn(S.g);
  S.g.wrong = [];
  draw();
};
const choose = (i) => edit((g) => (g.choice = i));
const addPiece = (i) =>
  edit((g) => {
    const c = current().c,
      max = current().type === "math" ? 5 : c.n;
    if (!g.picked.includes(i) && g.picked.length < max) g.picked.push(i);
  });
const removePiece = (p) => edit((g) => g.picked.splice(p, 1));
const pickWord = (i) => {
  speakWord(i);
  edit((g) => (g.word = i));
};
const pickImage = (j) =>
  edit((g) => {
    for (const k in g.links) if (g.links[k] === j) delete g.links[k];
    if (g.word == null) return;
    g.links[g.word] = j;
    g.word = null;
  });
const addToGroup = (i, d) =>
  edit((g) => {
    const used = g.groups.reduce((a, b) => a + b, 0);
    if ((d > 0 && used < current().c.total) || (d < 0 && g.groups[i] > 0))
      g.groups[i] += d;
  });
function flip(i) {
  const g = S.g,
    cards = current().c.cards;
  if (S.res || g.busy || g.open.includes(i) || g.found.includes(cards[i].p))
    return;
  if (g.open.length === 2) g.open = [];
  g.open.push(i);
  if (cards[i].word) say(cards[i].word, voice());
  if (g.open.length === 2 && cards[g.open[0]].p === cards[g.open[1]].p) {
    g.found.push(cards[i].p);
    g.open = [];
  }
  draw();
  if (g.found.length === cards.length / 2) verify();
}

// resposta no formato que o servidor confere (null = ainda incompleta)
function answerValue() {
  const a = current(),
    c = a.c,
    g = S.g;
  if (a.type === "learn") return true; // cartão de teoria: basta tocar em "Entendi"
  if (["quiz", "gap", "listen"].includes(a.type)) return g.choice;
  if (a.type === "sentence" || a.type === "spell")
    return g.picked.length === c.n ? g.picked.map((i) => c.pieces[i]) : null;
  if (a.type === "match")
    return Object.keys(g.links).length === c.words.length
      ? c.words.map((_, i) => c.imgs[g.links[i]])
      : null;
  if (a.type === "memory")
    return g.found.length === c.cards.length / 2 ? g.found : null;
  if (a.type === "draw") return g.drawn ? true : null;
  if (a.type === "rhythm")
    return g.beats.length === c.pattern.length ? g.beats : null;
  if (c.mode === "group")
    return g.groups.reduce((x, y) => x + y, 0) === c.total ? g.groups : null;
  return g.picked.length === 5 ? g.picked.map((i) => c.pieces[i]) : null;
}

async function verify() {
  const g = S.g,
    value = answerValue();
  if (S.res || g.busy || value == null) return;
  g.busy = true;
  const r = await api("answer", {
    id: current().id,
    answer: value,
    tries: g.tries + 1,
  });
  g.busy = false;
  if (g !== S.g || S.view !== "act") return; // a pessoa saiu do exercício
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  S.err = "";
  tone(r.correct);
  if (!r.correct) {
    // sem perda: destaca o que revisar e deixa tentar de novo
    g.tries++;
    addSignal("errors");
    g.wrong = r.wrong || [];
    g.hint = r.hint || g.hint;
    return draw();
  }
  g.wrong = [];
  S.les.cr += r.crystals;
  S.les.xp += r.xp;
  S.les.ok++;
  S.res = r;
  S.u.combo = r.combo || 0;
  const gain = r.crystals || 0;
  // a moldura mostra o saldo antigo até as gemas chegarem (se houver baú, elas só voam depois que ele fechar)
  if (gain || r.chest) S.mshow = S.u.crystals;
  S.pend = 0;
  if (r.chest) {
    S.chestOpen = false;
    S.chestDone = false;
    S.pend = gain;
  }
  draw();
  if (r.chest) document.querySelector(".chest-overlay")?.focus();
  else gainCrystals(gain);
}

// ===== Telas de cada tipo =====
const optsHTML = (c, asPic) => {
  const g = S.g;
  return `<div class="opts ${asPic ? "pics" : ""}">${c.options
    .map((o, i) => {
      const on = g.choice === i,
        cls =
          S.res && on
            ? "ok"
            : g.wrong.includes(i) && on
              ? "soft"
              : on
                ? "sel"
                : "";
      return `<button class="opt ${cls}" aria-pressed="${on}" onclick="choose(${i})">${cls === "ok" ? ic("check") : cls === "soft" ? ic("repeat") : ""}<span>${asPic ? pic(o) : esc(o)}</span></button>`;
    })
    .join("")}</div>`;
};
// área da resposta + banco de peças (tocar envia, tocar de novo devolve)
const piecesHTML = (c, slots) => {
  const g = S.g;
  return `<div class="answerline" aria-label="Sua resposta">${Array.from(
    { length: slots },
    (_, p) => {
      const i = g.picked[p];
      return i == null
        ? '<span class="slot"></span>'
        : `<button class="piece ${g.wrong.includes(p) ? "soft" : ""} ${S.res ? "ok" : ""}" aria-label="Devolver ${esc(c.pieces[i])}${g.wrong.includes(p) ? ", revisar" : ""}" onclick="removePiece(${p})">${esc(c.pieces[i])}${g.wrong.includes(p) ? ic("repeat") : ""}</button>`;
    },
  ).join("")}</div>
  <div class="bank">${c.pieces
    .map((w, i) =>
      g.picked.includes(i)
        ? '<span class="piece gone" aria-hidden="true"></span>'
        : `<button class="piece" onclick="addPiece(${i})">${esc(w)}</button>`,
    )
    .join("")}</div>`;
};
const listenBtn = (label) =>
  `<button class="listen" onclick="speakContent()">${SPEAKER}<span>${label}</span></button>`;
const dots = (n, img) => `<span class="objs">${pic(img).repeat(n)}</span>`;

const GAMES = {
  learn: (c) =>
    `<div class="learn">${c.img ? `<div class="hero">${pic(c.img)}</div>` : ""}<h3>${esc(c.title)}</h3><p class="ltext">${esc(c.text)}</p>${c.say ? `<div class="center">${listenBtn("Ouvir")}</div>` : ""}</div>`,
  quiz: (c) => `<p class="q">${esc(c.q)}</p>${optsHTML(c)}`,
  gap: (c) =>
    `<p class="q">${esc(c.text).replace("___", `<span class="blank">${S.g.choice == null ? "" : esc(c.options[S.g.choice])}</span>`)}</p>${optsHTML(c)}`,
  listen: (c) =>
    `<div class="center">${listenBtn("Ouvir")}</div>${optsHTML(
      c,
      c.options.every((o) => PICS[o] || /[./]/.test(o)),
    )}`,
  sentence: (c) =>
    `<p class="q">${esc(c.pt)}</p>${listenBtn("Ouvir a frase")}${piecesHTML(c, c.n)}`,
  spell: (c) => `<div class="hero">${pic(c.img)}</div>${piecesHTML(c, c.n)}`,
  match: (c) => {
    const g = S.g,
      owner = (j) => Object.keys(g.links).find((k) => g.links[k] === j);
    return `<div class="match"><div>${c.words
      .map((w, i) => {
        const bad = g.wrong.includes(i);
        return `<button class="tile ${g.word === i ? "sel" : ""} ${bad ? "soft" : ""} ${S.res ? "ok" : ""}" aria-pressed="${g.word === i}" onclick="pickWord(${i})"><i>${g.links[i] != null ? i + 1 : ""}</i>${esc(w)}${bad ? ic("repeat") : ""}</button>`;
      })
      .join("")}</div><div>${c.imgs
      .map((m, j) => {
        const k = owner(j);
        return `<button class="tile" onclick="pickImage(${j})"><i>${k != null ? +k + 1 : ""}</i>${pic(m)}</button>`;
      })
      .join("")}</div></div>`;
  },
  memory: (c) =>
    `<div class="memory">${c.cards
      .map((k, i) => {
        const found = S.g.found.includes(k.p),
          up = found || S.g.open.includes(i);
        return `<button class="card-m ${up ? "up" : ""} ${found ? "ok" : ""}" aria-label="${up ? esc(k.word || PICS[k.img]?.[0] || "imagem") : "Carta " + (i + 1) + " virada"}" onclick="flip(${i})">${up ? (k.word ? `<b>${esc(k.word)}</b>` : pic(k.img)) : ic("box")}${found ? ic("check") : ""}</button>`;
      })
      .join("")}</div>`,
  math: (c) => {
    if (c.mode === "build")
      return `<div class="sum">${dots(c.a, c.img)}<b>${esc(c.op)}</b>${dots(c.b, c.img)}</div>${piecesHTML(c, 5)}`;
    const g = S.g;
    g.groups = g.groups || Array(c.groups).fill(0);
    const left = c.total - g.groups.reduce((a, b) => a + b, 0);
    return `<p class="q">${c.total} em ${c.groups} grupos</p><div class="heap" aria-label="${left} para guardar">${dots(left, c.img)}</div>
    <div class="groups">${g.groups
      .map(
        (n, i) =>
          `<div class="group ${g.wrong.includes(i) ? "soft" : ""}"><b>Grupo ${i + 1}: ${n}</b>${dots(n, c.img)}<div class="row"><button class="piece" aria-label="Tirar do grupo ${i + 1}" onclick="addToGroup(${i},-1)">−</button><button class="piece" aria-label="Colocar no grupo ${i + 1}" onclick="addToGroup(${i},1)">+</button></div></div>`,
      )
      .join("")}</div>`;
  },
};

// pausa natural das etapas longas: o que foi feito já está salvo
function restView() {
  const l = S.les;
  return `<div class="center">${mascot("happy", "lg")}<h2>${themeIc("check")} Metade feita!</h2>
    <p class="sub">${l.i + 1} de ${l.items.length} exercícios. Respire, sem pressa.</p>
    <button class="btn alt" onclick="pauseStep()">Salvar e continuar depois</button></div>
  <div class="actbar"><button class="btn" onclick="nextStep()">Continuar</button></div>`;
}

// passo a passo, só para quem escolheu "Mais texto"
const HOWTO = {
  learn: "Leia o cartão. Quando terminar, toque em Entendi.",
  quiz: "Leia a pergunta, toque em uma resposta e depois em Verificar.",
  gap: "Falta um pedaço na frase. Toque na opção que completa e depois em Verificar.",
  sentence: "Toque nas peças na ordem da frase. Toque em uma peça usada para devolver.",
  match: "Toque em uma palavra e depois no desenho que combina com ela.",
  memory: "Vire duas cartas por vez. Quando combinam, ficam abertas.",
  spell: "Toque nas letras na ordem do nome do desenho.",
  listen: "Toque em Ouvir quantas vezes quiser e escolha a resposta.",
  math: "Siga as peças ou os grupos até a conta ficar completa e toque em Verificar.",
  draw: "Passe o dedo ou o mouse por cima de todo o desenho claro.",
  rhythm: "Toque em Ouvir o ritmo e depois repita nos dois tambores, na mesma ordem.",
};
// moldura de cristais no topo, instrução sempre abaixo dela, botão principal sempre no rodapé
function actView() {
  const l = S.les,
    a = current(),
    r = S.res,
    g = S.g,
    n = l.items.length,
    last = l.i === n - 1,
    body = GAMES[a.type](themed(a)); // monta antes: "agrupar" prepara o estado aqui
  if (l.rest) return restView();
  const feedback = r
    ? `<div class="note mrow" role="status">${mascot("celebrate", "sm")}<div><b>${a.type === "learn" ? "Boa!" : "Muito bem!"}</b> ${r.crystals ? `+${r.crystals} ${r.crystals > 1 ? "cristais" : "cristal"}${r.xp ? ` · +${r.xp} XP` : ""}` : ""}${r.chest ? `<br>${ic("gift")} Baú: ${chestText(r.chest)}` : ""}</div></div>`
    : g.tries
      ? `<div class="note mrow" role="status">${mascot("think", "sm")}<div><b>Quase.</b> Tente de novo, sem pressa.${g.hint ? `<br>Dica: ${esc(g.hint)}` : ""}</div></div>`
      : "";
  return `<div class="actTop"><button class="pill" style="flex:none" onclick="pauseStep()">Pausar</button><div class="cframe" aria-label="Seus cristais">${meter(S.mshow ?? S.u.crystals)}</div></div>
  <p class="tag mt-s">${esc(a.subject.toUpperCase())}${l.practice ? " · REVISÃO" : ""}</p>
  <div class="balls" role="img" aria-label="Exercício ${l.i + 1} de ${n}">${l.items.map((_, i) => `<i class="${i < l.i || (i === l.i && r) ? "on" : i === l.i ? "now" : ""}"></i>`).join("")}</div>
  <div class="instr"><button class="say" aria-label="Ouvir a instrução" onclick="speakInstruction()">${SPEAKER}</button><h2>${instruction(a)}</h2></div>
  <p class="sub howto">${HOWTO[a.type] || ""}</p>
  ${(l.vids || [0]).includes(l.i) ? videoHTML(l.video) : ""}
  <div class="game">${themeLine(a)}${body}</div>${err()}${feedback}${comboHTML()}
  ${r && r.chest && !S.chestDone ? chestHTML(r.chest) : ""}
  <div class="actbar">${
    r
      ? `<button class="btn" onclick="${last ? "finish()" : "nextStep()"}">Continuar</button>`
      : `<button class="btn" ${answerValue() == null ? "disabled" : ""} onclick="verify()">${a.type === "learn" ? "Entendi" : "Verificar"}</button>`
  }</div>`;
}
