const head = (t, s, x = "happy") =>
  `<div class="row sp"><div><h1>${t}</h1><p class="sub">${s}</p></div>${mascot(x)}</div>`;
const err = () =>
  S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : "";

// Cubo 3D real: cada bloco tem topo + 4 laterais (altura = largura). Sombras seguem a rotação da tela.
const FACES =
  '<i class="f t"></i><i class="f fr"></i><i class="f rt"></i><i class="f bk"></i><i class="f lf"></i><i class="f bm"></i>';
const tx = (b) => (b.tex ? ` tx-${b.tex}` : "");
const CATS = [
  ["build", "Blocos de construção"],
  ["color", "Blocos de cor"],
];
const cubeIcon = (b) =>
  `<span class="ico${tx(b)}" style="--c:${b.color}"><span class="cb">${FACES}</span></span>`;
const shade = (base) =>
  (((base + 45 + S.rot * 90) % 360) + 360) % 360 < 90 ? 0.3 : 0.15;
// o mundo desce um pouco a cada nível de altura, para o topo continuar visível
const worldTransform = () =>
  `translateY(${18 + (S.u.maxh - 4) * 12}px) rotateX(${S.tilt}deg) rotateZ(${45 + S.rot * 90}deg)`;
// as casas encolhem conforme o terreno cresce, para caber na tela
const worldSize = (n) =>
  `--s:min(calc(var(--wp, 224px) / ${n}), calc(((100vw - 40px) / 1.414 - ${2 * n + 10}px) / ${n}));grid-template-columns:repeat(${n},var(--s))`;
// blocos caindo: "casa-altura" => hora em que foi colocado. Cada redesenho retoma a queda do mesmo ponto.
const DROP_MS = 2400; // mesma duração da animação "drop" no style.css
const falling = (key) => {
  const t = Date.now() - (S.falls[key] || 0);
  return t < DROP_MS ? t : null;
};
const worldHTML = () =>
  `<div class="world" style="${worldSize(S.u.area)};--sfr:${shade(90)};--srt:${shade(0)};--sbk:${shade(270)};--slf:${shade(180)};transform:${worldTransform()}">${S.build
    .map(
      (c, i) =>
        `<div class="cell" role="button" tabindex="0" aria-label="Casa ${i + 1}" data-i="${i}" onclick="cell(${i},event)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();cell(${i})}">${c
          .map((id, h) => {
            if (id == null) return ""; // camada vazia (bloco flutuando acima)
            const b = S.blocks.find((x) => x.id === id);
            const t = falling(i + "-" + h);
            const on = S.selb && S.selb.i === i && S.selb.h === h;
            return `<span class="blk${tx(b)}${t != null ? " new" : ""}${on ? " sel" : ""}" data-h="${h}" style="--c:${b.color};--h:${h}${t != null ? `;animation-delay:-${t}ms` : ""}">${FACES}</span>`;
          })
          .join("")}</div>`,
    )
    .join("")}</div>`;

const comboHTML = () => {
  const c = (S.u && S.u.combo) || 0;
  return `<div class="combo" aria-label="${c} de 5 acertos para o baú">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < c ? "on" : ""}"></i>`).join("")}<span>${c ? `${c}/5 · ` : ""}5 acertos = baú</span></div>`;
};
const chestText = (c) =>
  c.type === "crystals" ? `+${c.amount} cristais` : `bloco ${c.block.name}`;
// ===== Baú de frente: o cadeado treme; ao abrir ele gira e se parte, a tampa vira para trás e fica aberta, em pé =====
// as peças (corpo, tampa, fecho, cadeado) são recortes da arte do baú em img/, todas do mesmo tamanho para encaixar.
// Cada peça que gira fica dentro de dois <g> com translate: o eixo de giro fica no ponto certo em qualquer navegador.
const CHEST_IMGS = ["body", "lid", "hasp", "lock-top", "lock-bot"].map((n) => `img/chest-${n}.webp`);
// carrega as imagens antes de o baú aparecer (ele não surge peça por peça)
setTimeout(() => CHEST_IMGS.forEach((u) => (new Image().src = u)), 300);
const chestImg = (n, cls = "") =>
  `<image${cls ? ` class="${cls}"` : ""} href="img/chest-${n}.webp" width="530" height="465"/>`;
const chestPivot = (x, y, cls, inner) =>
  `<g transform="translate(${x} ${y})"><g class="${cls}"><g transform="translate(${-x} ${-y})">${inner}</g></g></g>`;
const chestSVG = () => `<svg class="chest-box" viewBox="0 -230 530 720" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="chWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b4220"/><stop offset="1" stop-color="#3d1c08"/></linearGradient>
    <radialGradient id="chLight"><stop offset="0" stop-color="#fff6c0" stop-opacity=".95"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="265" cy="466" rx="238" ry="18" fill="#000" opacity=".3"/>
  <g class="chest-inside"><path d="M28 218 62 142H468L502 218Z" fill="#3b1a06" stroke="#4a2007" stroke-width="5" stroke-linejoin="round"/><path d="M62 142H468" stroke="#ffc232" stroke-width="9" stroke-linecap="round"/><path d="M48 214 78 160H452L482 214Z" fill="#5e2d0e"/><ellipse cx="265" cy="190" rx="205" ry="36" fill="url(#chLight)"/></g>
  ${chestPivot(
    265,
    142,
    "chest-lid-in",
    `<path d="M62 142 72 54Q74 38 90 38H440Q456 38 458 54L468 142Z" fill="url(#chWood)" stroke="#643004" stroke-width="5" stroke-linejoin="round"/>
    <path d="M92 84H438M90 106H440M88 126H442" stroke="#2e1405" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
    <path d="M100 78H250M100 100H300M98 120H200" stroke="#a5642f" stroke-opacity=".4" stroke-width="2" stroke-linecap="round"/>
    <g fill="#e3ac3f" stroke="#643004" stroke-width="3" stroke-linejoin="round"><path d="M146 62 142 142H184L181 62Z"/><path d="M349 62 346 142H388L384 62Z"/><path d="M62 142 72 62H100L94 142Z"/><path d="M468 142 458 62H430L436 142Z"/></g>
    <path d="M160 68 157 136M363 68 360 136" stroke="#fbe992" stroke-opacity=".75" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M70 72 72 54Q74 36 92 36H438Q456 36 458 54L460 72Z" fill="#e3ac3f" stroke="#643004" stroke-width="4" stroke-linejoin="round"/>
    <path d="M92 45H438" stroke="#fbe992" stroke-width="3.5" stroke-linecap="round" opacity=".85"/><path d="M74 66H456" stroke="#b0733a" stroke-width="4" stroke-linecap="round"/>
    <rect x="236" y="62" width="58" height="26" rx="6" fill="#e3ac3f" stroke="#643004" stroke-width="3.5"/><rect x="254" y="70" width="22" height="9" rx="4.5" fill="#3b1a06"/><circle cx="246" cy="75" r="3.4" fill="#fbdd71"/><circle cx="284" cy="75" r="3.4" fill="#fbdd71"/>`,
  )}
  ${chestImg("body")}
  ${chestPivot(265, 142, "chest-lid", chestImg("lid") + chestImg("hasp"))}
  ${chestPivot(
    262,
    235,
    "chest-lock",
    chestPivot(262, 207, "lock-top", chestImg("lock-top")) + chestPivot(262, 280, "lock-bot", chestImg("lock-bot")),
  )}
</svg>`;

// Baú em tela cheia: fica fechado (fechadura tremendo) até a pessoa tocar em qualquer lugar
const chestHTML = (c) => {
  const prize =
    c.type === "crystals"
      ? `<span class="prize-gems" aria-hidden="true">${split(c.amount)
          .map(([k, q]) => gem(k).repeat(q))
          .join("")}</span><b>+${c.amount} ${c.amount > 1 ? "cristais" : "cristal"}</b>`
      : `${cubeIcon(c.block)}<b>${esc(c.block.name)}</b><small>${c.type === "color" ? "Bloco de cor" : "Bloco de construção"}</small>`;
  return `<div class="chest-overlay${S.chestOpen ? " open" : ""}" role="button" tabindex="0" aria-label="Baú de 5 acertos. Toque para abrir." onclick="chestTap()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();chestTap()}">
    <p class="chest-title">BAÚ DE 5 ACERTOS!</p>
    <div class="chest-scene"><span class="chest-rays"></span><span class="chest-glow"></span>
      <div class="chest-prize">${prize}</div>
      ${chestSVG()}
    </div>
    <p class="chest-hint"><span class="h-closed">Toque em qualquer lugar para abrir</span><span class="h-open">Toque para continuar</span></p>
  </div>`;
};
// toque no baú: 1º abre, 2º fecha a tela do prêmio e as gemas ganhas voam para a moldura
// (o 2º toque só vale depois da abertura terminar; com animações reduzidas o baú já abre pronto)
function chestTap() {
  const o = document.querySelector(".chest-overlay");
  if (!o) return;
  if (!S.chestOpen) {
    S.chestOpen = true;
    S.chestAt = Date.now();
    o.classList.add("open");
    o.setAttribute("aria-label", "Baú aberto. Toque para continuar.");
    burst();
  } else if (Date.now() - S.chestAt > (calmMotion() ? 500 : 2000)) {
    const ch = S.res && S.res.chest,
      gain = (S.pend || 0) + (ch && ch.type === "crystals" ? ch.amount : 0);
    S.pend = 0;
    S.chestDone = true;
    draw();
    gainCrystals(gain);
  }
}

// guarda o que foi digitado antes de redesenhar a tela de cadastro
const keep = () =>
  ["ag", "gn", "cn", "ca"].forEach((i) => {
    const e = document.getElementById(i);
    if (e) S.f[i] = e.value;
  });

// duração do vídeo em texto curto
const vdur = (s) =>
  s < 60 ? `${s} s` : `${Math.max(1, Math.round(s / 60))} min`;
// vídeo da etapa: um cartão calmo; o vídeo só carrega depois que a pessoa toca (nada toca sozinho).
// Se o player incorporado não abrir, há um link direto para o YouTube.
const videoHTML = (v) => {
  if (!v) return "";
  const rec = v.rec ? `<span class="badge rec">Recomendado</span>` : "";
  if (!S.vidOpen)
    return `<button class="vcard" onclick="S.vidOpen=true;draw()"><span class="vplay">${ic("play")}</span><span class="vtxt"><b>${esc(v.title)}</b><small>Vídeo curto · ${vdur(v.sec)}</small></span>${rec}</button>`;
  return `<div class="row sp mt"><b>${esc(v.title)}</b>${rec}</div>
    <div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.yt)}?rel=0&modestbranding=1&playsinline=1" title="${esc(v.title)}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <a class="link" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.yt)}" target="_blank" rel="noopener noreferrer">Não abriu? Ver no YouTube</a>
    <button class="link" onclick="S.vidOpen=false;draw()">Fechar vídeo</button>`;
};

// interruptor com texto (não depende só de cor)
const sw = (k, label, sub, on) =>
  `<div class="setrow"><div><b>${label}</b><small class="sub">${sub}</small></div><button class="switch ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${label}" onclick="setSet('${k}',${!on})"><i></i><span>${on ? "Ligado" : "Desligado"}</span></button></div>`;
