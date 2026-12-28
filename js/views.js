// campo de idade: só dígitos, no máximo 3 (sem negativos nem letras)
const AGE_ATTR =
  'type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" oninput="this.value=this.value.replace(/[^0-9]/g,\'\').slice(0,3)"';

const VIEWS = {
  auth: () => `<p class="tag">Cyancube</p>${head("Seu jeito, seu começo", S.reg ? "Crie sua conta para começar." : "Entre para continuar sua trilha.")}
    <div class="mt">${S.gid ? '<div id="g" style="display:flex;justify-content:center;min-height:44px"></div><p class="sub center mt">ou use e-mail e senha</p>' : ""}${S.reg ? '<input id="n" placeholder="Seu nome" autocomplete="name">' : ""}
    <input id="e" type="email" placeholder="E-mail" autocomplete="email"><input id="p" type="password" placeholder="Senha (6+ caracteres)" autocomplete="${S.reg ? "new" : "current"}-password">
    ${err()}<button class="btn" onclick="auth()">${S.reg ? "Criar conta" : "Entrar"}</button>
    <button class="link" onclick="S.reg=!S.reg;S.err='';draw()">${S.reg ? "Já tenho conta" : "Criar uma conta"}</button></div>`,

  // Cadastro em telas curtas (uma pergunta por tela)
  setup: () => {
    const F = S.f,
      ck = (t) =>
        `<label class="check"><input type="checkbox" ${S.ck ? "checked" : ""} onchange="S.ck=this.checked"><span>${t}</span></label>`,
      policy =
        '<div class="note mt"><b>Seus dados, com cuidado</b><br>Guardamos só o necessário: nome, e-mail (se houver), idade, seu progresso e o que você constrói. Se você quiser contar, também guardamos neurodivergência, só para sugerir ajustes. Nada disso aparece para outras pessoas. Não há rankings nem anúncios. Você, ou o responsável, pode apagar tudo quando quiser, em Ajustes.</div>',
      st = S.step;
    if (st === "who")
      return `<p class="tag">Cyancube</p>${head("Quem vai usar o Cyancube?", "Assim deixamos tudo do jeito certo.")}
      <div class="mt"><button class="btn" onclick="setup('setup_role',{role:'learner'})">Eu mesmo</button>
      <button class="btn alt" onclick="setup('setup_role',{role:'guardian'})">Meu filho(a) / alguém que eu acompanho</button>${err()}</div>`;
    if (st === "age")
      return `<p class="tag">Cyancube</p>${head("Quantos anos você tem?", "Usamos só para proteger você.")}
      <div class="mt"><input id="ag" ${AGE_ATTR} placeholder="Idade" value="${esc(F.ag || "")}">
      ${err()}<button class="btn" onclick="setup('setup_age',{age:parseInt($('#ag').value)})">Continuar</button></div>`;
    if (st === "consent")
      return `<p class="tag">Cyancube</p>${head("Antes de começar", "Leia com calma.")}${policy}${ck("Li e aceito a política de privacidade")}
      ${err()}<button class="btn" onclick="setup('consent',{accept:S.ck},true)">Continuar</button>`;
    if (st === "consent_guardian")
      return `<p class="tag">Cyancube</p>${head("Um responsável precisa confirmar", "Você tem menos de 18 anos.")}
      <div class="note mt">Peça para um responsável ficar ao seu lado, ler a política abaixo e confirmar.</div>${policy}
      <input id="gn" placeholder="Nome do responsável" autocomplete="off" value="${esc(F.gn || "")}">${ck("Sou o responsável e aceito a política de privacidade")}
      ${err()}<button class="btn" onclick="setup('consent',{accept:S.ck,guardian:$('#gn').value},true)">Continuar</button>`;
    if (st === "child")
      return `<p class="tag">Cyancube</p>${head("Quem você acompanha?", "Crie o perfil de quem vai usar.")}
      <div class="mt"><input id="cn" maxlength="40" placeholder="Nome ou apelido" autocomplete="off" value="${esc(F.cn || "")}">
      <input id="ca" ${AGE_ATTR} placeholder="Idade" value="${esc(F.ca || "")}"></div>
      ${policy}${ck("Sou responsável por esta pessoa e aceito a política de privacidade")}
      ${err()}<button class="btn" onclick="setup('child_create',{name:$('#cn').value,age:parseInt($('#ca').value),accept:S.ck},true)">Criar perfil</button>
      ${S.profiles.length ? `<button class="link" onclick="go('settings')">Cancelar</button>` : ""}`;
    return "";
  },

  // A trilha (VIEWS.trail) fica em js/trail.js, junto do motor de interesses.

  act: () => actView(), // ver games.js

  // Recompensa: uma só mensagem e uma só animação (o Cyancube pulando de alegria)
  reward: () => {
    const l = S.les,
      go_ = Object.keys(S.inv).length ? "atelier" : "shop";
    return `<div class="center reward-hero"><div class="cuby">${mascot("celebrate", "lg")}<span class="cuby-shadow" aria-hidden="true"></span></div>
    <h1 class="mt">Lição concluída!</h1><span class="xp">+${l.xp} XP</span></div>
    <p class="tag mt">SEU NOVO MATERIAL</p><div class="grid2"><div class="prod"><h2>${gem(levelOf(l.cr))} +${l.cr}</h2>Cristais</div><div class="prod"><h2>${themeIc("check")} ${l.ok}/${l.items.length}</h2>Acertos</div></div>
    ${meter(S.u.crystals)}
    <div class="note"><b>Você praticou</b><br>${[...new Set(l.items.map((a) => a.title))].map(esc).join(", ")}.</div>
    <button class="btn" onclick="go('${go_}')">${go_ === "atelier" ? "Usar no meu Ateliê" : "Comprar blocos na loja"}</button><button class="btn alt" onclick="go('trail')">Continuar trilha</button>
    <style>
      .reward-hero{padding-top:28px}
      .cuby{position:relative;width:96px;margin:0 auto;padding-bottom:16px}
      .cuby .mascot{margin:0 auto;animation:cubyjump 2s ease-in-out infinite;transform-origin:50% 100%}
      .cuby-shadow{position:absolute;left:50%;bottom:0;width:72px;height:10px;margin-left:-36px;border-radius:50%;background:rgba(0,70,80,.18);animation:cubyshadow 2s ease-in-out infinite}
      @keyframes cubyjump{
        0%,100%{transform:translateY(0) scale(1,1)}
        12%{transform:translateY(0) scale(1.08,.9)}
        38%{transform:translateY(-26px) scale(.96,1.06)}
        58%{transform:translateY(-26px) scale(.97,1.04)}
        80%{transform:translateY(0) scale(1.07,.93)}
        90%{transform:translateY(0) scale(.99,1.02)}
      }
      @keyframes cubyshadow{
        0%,100%{transform:scale(1);opacity:1}
        38%,58%{transform:scale(.6);opacity:.5}
      }
      @media (prefers-reduced-motion:reduce){.cuby .mascot,.cuby-shadow{animation:none}}
    </style>`;
  },

  tower: () => towerView(),

  // Loja: só o contador (moldura de cristais) fixo no topo à direita; cards limpos
  shop: () => {
    const cash = S.u.crystals,
      card = (b) => {
        const own = S.inv[b.id] || 0,
          poor = cash < b.price;
        return `<div class="prod">${own ? `<span class="own">${ic("check")}<span class="sr">Você já tem </span>×${own}</span>` : ""}${cubeIcon(b)}<b>${esc(b.name)}</b>
      <button data-buy="${b.id}" class="${poor ? "poor" : ""}" ${poor ? 'disabled aria-disabled="true"' : ""} onclick="buy(${b.id})"><span class="sr">Comprar ${esc(b.name)}${poor ? ", saldo insuficiente: " : ": "}</span>${poor ? ic("lock") : ""}${price(b.price)}</button></div>`;
      };
    return `<div class="shop-top"><h1>Loja</h1>${meter(cash)}</div>
    ${err()}
    ${CATS.map(
      ([cat, title]) =>
        `<h2 class="mt">${title}</h2><div class="grid2">${S.blocks
          .filter((b) => b.cat === cat)
          .map(card)
          .join("")}</div>`,
    ).join("")}
    <h2 class="mt">Melhorias</h2><div class="grid2">${UPS.map(
      ([k, i, t, txt]) => {
        const { price: cost, max } = S.upgrades[k],
          full = S.u[k] >= max,
          poor = !full && cash < cost;
        return `<div class="prod"><span class="prize-ico">${ic(i)}</span><br><b>${t}</b><br><small class="sub">Atual: ${txt(S.u[k])}</small>
      <button data-up="${k}" class="${poor ? "poor" : ""}" ${full ? 'disabled style="opacity:.55"' : poor ? 'disabled aria-disabled="true"' : ""} onclick="buyUpgrade('${k}')">${full ? "Nível máximo" : `${poor ? `${ic("lock")}<span class="sr">Saldo insuficiente: </span>` : ""}${price(cost)}`}</button></div>`;
      },
    ).join("")}</div>`;
  },
};
