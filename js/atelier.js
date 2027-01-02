async function buy(id) {
  const r = await api("buy", { id });
  S.err = r.error || "";
  await load();
  draw();
  if (!r.error) flashBuy(`[data-buy="${id}"]`);
}
async function buyUpgrade(type) {
  await flush();
  // o terreno só pode ser ampliado com a construção já salva no servidor
  if (S.unsaved) await saveWorld(true);
  if (S.unsaved) return draw();
  const r = await api("upgrade", { type });
  await load();
  if (!r.error) {
    S.hist = []; // o desfazer antigo usa o tamanho anterior
    S.falls = {};
  }
  S.err = r.error || "";
  draw();
  if (!r.error) flashBuy(`[data-up="${type}"]`);
}
// botão pisca em verde por 1s após a compra
function flashBuy(selector) {
  const b = app.querySelector(selector);
  if (!b) return;
  const t = b.innerHTML;
  b.classList.add("bought");
  b.innerHTML = `${ic("check")} Comprado`;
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
// apagar um bloco (lixeira, segurar, clique duplo ou tecla Delete): sempre com "Desfazer"
function erase(i, h) {
  const c = S.build[i];
  if (!c || c[h] == null) return;
  S.hist.push(JSON.stringify(S.build));
  c[h] = null;
  delete S.falls[i + "-" + h];
  trim(c);
  S.marks = [];
  S.erased = true;
  S.err = "";
  queueSave();
  draw();
}
// apaga todos os blocos marcados de uma vez (um "Desfazer" traz todos de volta)
function eraseMarked() {
  if (!S.marks.length) return;
  S.hist.push(JSON.stringify(S.build));
  S.marks.forEach((key) => {
    const [i, h] = key.split("-").map(Number);
    if (S.build[i]) S.build[i][h] = null;
    delete S.falls[key];
  });
  S.build.forEach(trim);
  S.marks = [];
  S.erased = true;
  S.err = "";
  queueSave();
  draw();
}
const clearMarks = () => {
  S.marks = [];
  draw();
};
let lastTap = { key: "", t: 0 },
  pointer = "",
  hold = null,
  held = false;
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
  S.erased = false;
  if (S.tool === "select") {
    const key = i + "-" + at,
      twice =
        pointer === "mouse" &&
        lastTap.key === key &&
        Date.now() - lastTap.t < 400;
    lastTap = { key, t: Date.now() };
    if (twice) return erase(i, at);
    // cada toque marca ou desmarca um bloco; dá para marcar quantos quiser
    if (c[at] != null)
      S.marks = S.marks.includes(key) ? S.marks.filter((k) => k !== key) : [...S.marks, key];
    return draw();
  }
  const n = S.u.area,
    maxh = S.u.maxh;
  const snap = () => {
    S.hist.push(JSON.stringify(S.build));
    queueSave();
  };
  if (S.tool === "place") {
    let j = i,
      h = e ? 0 : c.length; // chão = altura 0; teclado = topo da pilha
    if (f && dir) {
      const [dr, dc, dh] = DIRS[dir],
        r = Math.floor(i / n) + dr,
        k = (i % n) + dc;
      if (r < 0 || r >= n || k < 0 || k >= n) {
        S.err = "Fora da área de construção.";
        return draw();
      }
      j = r * n + k;
      h = fh + dh;
    }
    const t = S.build[j];
    if (!ok) S.err = "Sem blocos desse tipo. Compre mais na loja.";
    else if (h >= maxh)
      S.err = `Altura máxima: ${maxh} blocos. Veja as melhorias na loja.`;
    else if (t[h] != null) S.err = "Já existe um bloco aí.";
    else {
      snap();
      while (t.length < h) t.push(null);
      t[h] = id;
      S.falls[j + "-" + h] = Date.now();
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
  S.marks = [];
  draw();
};
const undo = () => {
  S.marks = [];
  S.erased = false;
  if (S.hist.length) {
    S.build = JSON.parse(S.hist.pop());
    S.falls = {};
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
  w.style.transform = worldTransform();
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

// Pressionar e segurar um bloco apaga (toque ou mouse). Arrastar para girar cancela.
const cancelHold = () => {
  clearTimeout(hold);
  hold = null;
};
app.addEventListener("pointerdown", (e) => {
  cancelHold();
  held = false;
  pointer = e.pointerType;
  const f = e.target.closest(".stage .blk .f");
  if (!f || e.button !== 0) return;
  const i = +f.closest(".cell").dataset.i,
    h = +f.parentElement.dataset.h,
    x = e.clientX,
    y = e.clientY;
  const move = (m) => {
    if (Math.hypot(m.clientX - x, m.clientY - y) >= 6) cancelHold();
  };
  const end = () => {
    cancelHold();
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", end);
    removeEventListener("pointercancel", end);
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
  hold = setTimeout(() => {
    held = true; // o soltar não conta como clique
    drag = null;
    erase(i, h);
  }, 550);
});
app.addEventListener(
  "click",
  (e) => {
    if (held && e.target.closest(".stage")) {
      held = false;
      e.stopPropagation();
    }
  },
  true,
);
app.addEventListener("contextmenu", (e) => {
  if (e.target.closest(".stage")) e.preventDefault();
});
app.addEventListener("keydown", (e) => {
  const c = e.target.closest(".cell");
  if (c && (e.key === "Delete" || e.key === "Backspace")) {
    e.preventDefault();
    if (S.marks.length) return eraseMarked();
    erase(+c.dataset.i, S.build[+c.dataset.i].length - 1);
  }
});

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

// ===== Ateliê: o mundo não rola com a página; só o inventário rola =====
// a roda do mouse sobre o mundo nunca leva a página junto
app.addEventListener(
  "wheel",
  (e) => {
    if (e.target.closest(".stage")) e.preventDefault();
  },
  { passive: false },
);
// segurança de edição: se ainda há mudança sem salvar, o navegador pergunta antes de fechar a página
addEventListener("beforeunload", (e) => {
  if (saveT || S.unsaved) {
    e.preventDefault();
    e.returnValue = "";
  }
});

// tela do Ateliê (substitui a de views.js): lixeira só com ícone, inventário em área própria com rolagem
VIEWS.atelier = () => {
  const used = (id) =>
      S.build.reduce((n, c) => n + c.filter((x) => x === id).length, 0),
    has = S.blocks.filter((b) => S.inv[b.id]),
    tl = ([k, i, l]) =>
      `<button class="${S.tool === k ? "on" : ""}" aria-pressed="${S.tool === k}" onclick="tool('${k}')">${ic(i)}${l}</button>`;
  return `<div class="page-top"><h1>Meu Ateliê</h1></div>
    <div class="at-main"><div class="row"><input id="wn" maxlength="40" aria-label="Nome do mundo" value="${esc(S.world)}" oninput="S.world=this.value;queueSave()"><button class="btn" style="width:auto;margin:10px 0 0;padding:14px 22px" onclick="saveWorld()">Salvar</button></div>
    <div class="stage">${worldHTML()}</div></div>
    <div class="at-side">
    ${
      S.marks.length
        ? `<div class="actionrow" role="status"><b>${S.marks.length === 1 ? "1 bloco selecionado" : `${S.marks.length} blocos selecionados`}</b><button class="pill" onclick="clearMarks()">Limpar</button><button class="pill trash" aria-label="Apagar ${S.marks.length} selecionado(s)" title="Apagar" onclick="eraseMarked()">${ic("trash")}</button></div>`
        : S.erased
          ? `<div class="actionrow" role="status"><b>Bloco apagado</b><button class="pill" onclick="undo()">${ic("undo")} Desfazer</button></div>`
          : `<p class="sub small layer-hint">Para apagar: segure o bloco, ou use Selecionar.</p>`
    }
    <div class="tools">${[
      ["place", "plus", "Colocar"],
      ["select", "box", "Selecionar"],
      ["paint", "brush", "Pintar"],
    ]
      .map(tl)
      .join(
        "",
      )}<button onclick="S.rot=Math.round(S.rot)+1;draw()">${ic("rotate")}Girar</button><button onclick="undo()">${ic("undo")}Desfazer</button></div>
    ${err()}<div class="inv-wrap">${
      has.length
        ? CATS.map(([cat, title]) => {
            const list = has.filter((b) => b.cat === cat);
            return list.length
              ? `<p class="tag mt">${title.toUpperCase()}</p><div class="inv">${list.map((b) => `<button class="${S.blk === b.id ? "on" : ""}" aria-pressed="${S.blk === b.id}" data-blk="${b.id}" onclick="S.blk=${b.id};draw()">${cubeIcon(b)}${b.name} ×${S.inv[b.id] - used(b.id)}</button>`).join("")}</div>`
              : "";
          }).join("")
        : `<div class="note">Você ainda não tem blocos. Faça atividades, ganhe cristais e compre na loja.</div><button class="btn" onclick="go('shop')">Ir para a loja</button>`
    }</div></div>`;
};
