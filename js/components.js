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
// Baú em tela cheia: fica fechado (fechadura tremendo) até a pessoa tocar em qualquer lugar
const chestHTML = (c) => {
  const prize =
    c.type === "crystals"
      ? `<span class="prize-ico">${gem(levelOf(c.amount))}</span><b>+${c.amount} cristais</b>`
      : `${cubeIcon(c.block)}<b>${esc(c.block.name)}</b><small>${c.type === "color" ? "Bloco de cor" : "Bloco de construção"}</small>`;
  return `<div class="chest-overlay${S.chestOpen ? " open" : ""}" role="button" tabindex="0" aria-label="Baú de 5 acertos. Toque para abrir." onclick="chestTap()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();chestTap()}">
    <p class="chest-title">BAÚ DE 5 ACERTOS!</p>
    <div class="chest-scene"><span class="chest-rays"></span><span class="chest-glow"></span>
      <div class="chest-prize">${prize}</div>
      <svg class="chest-box" viewBox="0 -70 200 240" aria-hidden="true">
        <defs><linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6c0" stop-opacity=".95"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></linearGradient></defs>
        <ellipse cx="100" cy="158" rx="80" ry="8" fill="rgba(0,0,0,.3)"/>
        <polygon class="chest-beam" points="38,86 162,86 140,-60 60,-60" fill="url(#beam)"/>
        <g class="chest-lid-in"><path d="M28 84V62Q28 28 100 28Q172 28 172 62V84Z" fill="#6b3818" stroke="#4a260e" stroke-width="3" stroke-linejoin="round"/><path d="M40 84V64Q40 42 100 42Q160 42 160 64V84Z" fill="#8a4e24"/><rect x="28" y="50" width="13" height="34" fill="#f5b82e" stroke="#7a4a1a" stroke-width="2.5"/><rect x="159" y="50" width="13" height="34" fill="#f5b82e" stroke="#7a4a1a" stroke-width="2.5"/></g>
        <rect x="28" y="84" width="144" height="70" rx="8" fill="#f5b82e" stroke="#7a4a1a" stroke-width="3"/>
        <rect x="40" y="95" width="120" height="51" rx="3" fill="#b5682f" stroke="#7a4a1a" stroke-width="2.5"/>
        <path d="M40 108H160M40 121H160M40 134H160" stroke="#8a4a1f" stroke-width="2.5"/><path d="M47 100H153" stroke="#d98c4a" stroke-width="2" stroke-linecap="round" opacity=".8"/>
        <rect x="31" y="145" width="138" height="6" rx="3" fill="#e0a21f"/>
        <ellipse class="chest-light" cx="100" cy="87" rx="66" ry="7" fill="#fff6c0"/>
        <g class="chest-lid"><path d="M28 84V62Q28 28 100 28Q172 28 172 62V84Z" fill="#8b4a22" stroke="#7a4a1a" stroke-width="3" stroke-linejoin="round"/><path d="M45 66Q49 44 100 41" fill="none" stroke="#b8672f" stroke-width="5" stroke-linecap="round"/><rect x="28" y="46" width="13" height="40" fill="#f5b82e" stroke="#7a4a1a" stroke-width="2.5"/><rect x="159" y="46" width="13" height="40" fill="#f5b82e" stroke="#7a4a1a" stroke-width="2.5"/><rect x="24" y="74" width="152" height="15" rx="5" fill="#f5b82e" stroke="#7a4a1a" stroke-width="3"/></g>
        <g class="chest-lock"><path d="M91 86V76a9 9 0 0 1 18 0V86" fill="none" stroke="#7a4a1a" stroke-width="8" stroke-linecap="round"/><path d="M91 86V76a9 9 0 0 1 18 0V86" fill="none" stroke="#ffe27a" stroke-width="3.5" stroke-linecap="round"/><rect x="86" y="84" width="28" height="26" rx="5" fill="#ffd23f" stroke="#7a4a1a" stroke-width="3"/><circle cx="100" cy="94" r="3.5" fill="#7a4a1a"/><rect x="98.5" y="96" width="3" height="8" rx="1.5" fill="#7a4a1a"/></g>
      </svg>
    </div>
    <p class="chest-hint"><span class="h-closed">Toque em qualquer lugar para abrir</span><span class="h-open">Toque para continuar</span></p>
  </div>`;
};
// toque no baú: 1º abre, 2º fecha a tela do prêmio
function chestTap() {
  const o = document.querySelector(".chest-overlay");
  if (!o) return;
  if (!S.chestOpen) {
    S.chestOpen = true;
    S.chestAt = Date.now();
    o.classList.add("open");
    o.setAttribute("aria-label", "Baú aberto. Toque para continuar.");
    burst();
  } else if (Date.now() - S.chestAt > 900) {
    S.chestDone = true;
    draw();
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
// vídeo da etapa: um cartão calmo; o vídeo só carrega depois que a pessoa toca (nada toca sozinho)
const videoHTML = (v) => {
  if (!v) return "";
  const rec = v.rec ? `<span class="badge rec">Recomendado</span>` : "";
  if (!S.vidOpen)
    return `<button class="vcard" onclick="S.vidOpen=true;draw()"><span class="vplay">${ic("play")}</span><span class="vtxt"><b>${esc(v.title)}</b><small>Vídeo curto · ${vdur(v.sec)}</small></span>${rec}</button>`;
  return `<div class="row sp mt"><b>${esc(v.title)}</b>${rec}</div>
    <div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.yt)}?rel=0&modestbranding=1&playsinline=1" title="${esc(v.title)}" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <button class="link" onclick="S.vidOpen=false;draw()">Fechar vídeo</button>`;
};

// interruptor com texto (não depende só de cor)
const sw = (k, label, sub, on) =>
  `<div class="setrow"><div><b>${label}</b><small class="sub">${sub}</small></div><button class="switch ${on ? "on" : ""}" role="switch" aria-checked="${on}" aria-label="${label}" onclick="setSet('${k}',${!on})"><i></i><span>${on ? "Ligado" : "Desligado"}</span></button></div>`;
