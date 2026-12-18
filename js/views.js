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
        '<div class="note mt"><b>Seus dados, com cuidado</b><br>Guardamos só o necessário: nome, e-mail (se houver), idade, seu progresso e o que você constrói. Nada disso aparece para outras pessoas. Não há rankings nem anúncios. Você, ou o responsável, pode apagar tudo quando quiser, em Ajustes.</div>',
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

  // Preferências em telas curtas, uma pergunta por tela: interesses, tema principal, duração.
  interests: () => {
    const st = S.istep,
      tag = '<p class="tag">Cyancube · Seu jeito, seu começo</p>',
      prog = `<div class="steps" aria-hidden="true">${[0, 1, 2].map((n) => `<i class="${n <= st ? "on" : ""}"></i>`).join("")}</div><p class="sub small">Pergunta ${st + 1} de 3</p>`,
      chk = (on) =>
        `<span class="icheck ${on ? "" : "off"}" aria-hidden="true">${on ? ic("check") : ""}</span>`,
      multi = S.sel.size > 1;
    if (st === 0)
      return `${tag}${head("Do que você gosta?", "Escolha quantos quiser. Vamos usar isso nos vídeos e nos exemplos.")}${prog}
      <div class="igrid">${Object.entries(S.meta)
        .map(([k, l]) => {
          const on = S.sel.has(k);
          return `<button class="icard ${on ? "on" : ""}" aria-pressed="${on}" onclick="pick('${k}')">${ic(INT_IC[k] || "star")}<span>${esc(l)}</span>${on ? `<span class="icheck" aria-hidden="true">${ic("check")}</span>` : ""}</button>`;
        })
        .join("")}</div>
      <button class="btn" onclick="intNext()">Continuar</button><button class="link" onclick="intSkip()">Pular</button>`;
    if (st === 1)
      return `${tag}${head("Qual você mais gosta?", "Escolha só um. Ele aparece mais nas suas atividades.")}${prog}
      <div class="istack">${[...S.sel]
        .filter((k) => S.meta[k])
        .map((k) => {
          const on = S.main === k;
          return `<button class="icard wide ${on ? "on" : ""}" aria-pressed="${on}" onclick="S.main='${k}';draw()">${ic(INT_IC[k] || "star")}<span class="itxt"><b>${esc(S.meta[k])}</b></span>${chk(on)}</button>`;
        })
        .join("")}</div>${err()}
      <button class="btn" onclick="intNext()">Continuar</button><button class="link" onclick="intBack()">Voltar</button>`;
    return `${tag}${head("Como você prefere estudar?", "Você pode mudar quando quiser, em Ajustes.", "think")}${prog}
      <div class="istack">${LENS.map(([v, l, d]) => {
        const on = S.len === v;
        return `<button class="icard wide ${on ? "on" : ""}" aria-pressed="${on}" onclick="S.len='${v}';draw()"><span class="itxt"><b>${l}</b><small>${d}</small></span>${chk(on)}</button>`;
      }).join("")}</div>${err()}
      <button class="btn" onclick="intSave()">Salvar e continuar</button><button class="link" onclick="intBack()">Voltar</button>`;
  },

  // Trilha: cada missão é concluída (toque para rever), atual ou bloqueada. Sempre texto + ícone, nunca só cor.
  trail: () => {
    const subs = [...new Set(S.feed.map((a) => a.subject))],
      L = pathOf(S.subject),
      goal = dailyGoal(),
      pct = Math.min(100, (S.u.today / goal) * 100),
      nx = L.findIndex((l) => !lessonDone(l)),
      OFF = [0, 44, 64, 44, 0, -44, -64, -44],
      unitTitle =
        S.subject === "Inglês"
          ? "O inglês ao seu redor"
          : "A matemática ao seu redor";
    return `<div class="trail-main"><h1 class="sr">Sua trilha</h1>
    <div class="trail-top"><div class="row"><button class="pill" onclick="go('tower')">${ic("layers")} Torre: ${S.tw.floors}${S.tw.ready ? " · andar pronto" : ""}</button></div>
    ${meter(S.u.crystals)}
    <div class="row sp mt"><b>Meta de hoje</b><span class="sub">${Math.min(S.u.today, goal)} / ${goal} exercícios</span></div><div class="bar"><b style="width:${pct}%"></b></div></div>
    ${suggestion()}
    <div class="tabs">${subs.map((s) => `<button class="${s === S.subject ? "on" : ""}" onclick="S.subject='${s}';draw()">${s}</button>`).join("")}</div>
    <button class="unit" aria-expanded="${!S.closed}" aria-controls="path" onclick="S.closed=!S.closed;draw()"><span class="unit-txt"><small>UNIDADE 01 · ${S.subject.toUpperCase()}</small><b>${unitTitle}</b></span><span class="unit-ico" aria-hidden="true">${ic(S.closed ? "folder" : "folderOpen")}</span></button>
    <div class="path" id="path"${S.closed ? " hidden" : ""}>${L.map((l, k) => {
      const d = lessonDone(l),
        cur = k === nx,
        lock = !d && !cur,
        x = OFF[k % OFF.length],
        rv = !d && !lock && l.some((a) => a.video && a.video.rec),
        cls = d ? "dn" : cur ? "cur" : "lock",
        stt = d ? "Concluída · toque para rever" : cur ? "Atual" : "Bloqueada",
        ico = d
          ? theme()
            ? `${themeIc("check")}<em class="seal">${ic("check")}</em>`
            : ic("check")
          : cur
            ? themeIc("star")
            : ic("lock");
      return `<div class="pn ${x > 0 ? "ml" : "mr"}" style="--x:${x}px">
        ${cur ? '<span class="start">CONTINUAR</span>' : ""}
        <button class="node-btn ${cls}" ${lock ? 'disabled aria-disabled="true"' : `onclick="start(${k})"`} aria-label="${esc(l[0].ltitle)}, ${stt}"><span aria-hidden="true">${ico}</span></button>
        <span class="pl">${esc(l[0].ltitle)}<small>${stt}</small>${rv ? `<span class="badge rec">${ic("play")} Vídeo recomendado</span>` : ""}</span>
      </div>`;
    }).join("")}
      <div class="pn mr" style="--x:0px"><button class="node-btn chest" onclick="go('atelier')" aria-label="Ir para o meu Ateliê"><span aria-hidden="true">${ic("box")}</span></button><span class="pl">Meu Ateliê</span></div>
    </div></div>
    <aside class="trail-side" aria-label="Seu progresso">
      <section class="panel"><h2>Meta de hoje</h2><p class="sub">${Math.min(S.u.today, goal)} / ${goal} exercícios</p><div class="bar"><b style="width:${pct}%"></b></div></section>
      <section class="panel"><h2>Progresso</h2><p class="sub">${L.filter(lessonDone).length} de ${L.length} etapas em ${S.subject}</p>${meter(S.u.crystals)}</section>
      <section class="panel"><h2>Torre</h2><p class="sub">${floorsTxt(S.tw.floors)}${S.tw.ready ? " · andar pronto" : ""}</p><button class="btn alt" onclick="go('tower')">Ver a Torre</button></section>
    </aside>`;
  },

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

  atelier: () => {
    const used = (id) =>
        S.build.reduce((n, c) => n + c.filter((x) => x === id).length, 0),
      has = S.blocks.filter((b) => S.inv[b.id]);
    const cnt = {};
    S.build.forEach((c) =>
      c.forEach((id) => id != null && (cnt[id] = (cnt[id] || 0) + 1)),
    );
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0],
      tb = top && S.blocks.find((b) => b.id == top[0]);
    const tool = ([k, i, l]) =>
      `<button class="${S.tool === k ? "on" : ""}" aria-pressed="${S.tool === k}" onclick="tool('${k}')">${ic(i)}${l}</button>`;
    return `${head("Meu Ateliê", "Construa do seu jeito.")}
    <div class="at-main"><div class="row"><input id="wn" maxlength="40" aria-label="Nome do mundo" value="${esc(S.world)}" oninput="S.world=this.value;queueSave()"><button class="btn" style="width:auto;margin:10px 0 0;padding:14px 22px" onclick="saveWorld()">Salvar</button></div>
    <div class="stage">${worldHTML()}</div></div>
    <div class="at-side">
    ${
      S.selb
        ? `<div class="actionrow" role="status"><b>Bloco selecionado</b><button class="pill trash" onclick="erase(S.selb.i, S.selb.h)">${ic("trash")} Apagar</button></div>`
        : S.erased
          ? `<div class="actionrow" role="status"><b>Bloco apagado</b><button class="pill" onclick="undo()">${ic("undo")} Desfazer</button></div>`
          : `<p class="sub small layer-hint">Para apagar: segure o bloco, ou use Selecionar.</p>`
    }
    <div class="tools">${[
      ["place", "plus", "Colocar"],
      ["select", "box", "Selecionar"],
      ["paint", "brush", "Pintar"],
    ]
      .map(tool)
      .join(
        "",
      )}<button onclick="S.rot=Math.round(S.rot)+1;draw()">${ic("rotate")}Girar</button><button onclick="undo()">${ic("undo")}Desfazer</button></div>
    ${err()}${
      has.length
        ? CATS.map(([cat, title]) => {
            const list = has.filter((b) => b.cat === cat);
            return list.length
              ? `<p class="tag mt">${title.toUpperCase()}</p><div class="inv">${list.map((b) => `<button class="${S.blk === b.id ? "on" : ""}" aria-pressed="${S.blk === b.id}" data-blk="${b.id}" onclick="S.blk=${b.id};draw()">${cubeIcon(b)}${b.name} ×${S.inv[b.id] - used(b.id)}</button>`).join("")}</div>`
              : "";
          }).join("")
        : `<div class="note">Você ainda não tem blocos. Faça atividades, ganhe cristais e compre na loja.</div><button class="btn" onclick="go('shop')">Ir para a loja</button>`
    }</div>`;
  },

  avatar: () => `<h1>Meu personagem</h1><p class="sub">Monte do seu jeito.</p>
    <div class="av-preview"><div class="avatar big">${avatarSVG(S.av)}</div></div>
    ${Object.entries(PARTS)
      .map(
        ([k, [title, list, color]]) =>
          `<p class="tag mt">${title.toUpperCase()}</p><div class="chips">${list
            .map((o, i) =>
              color
                ? `<button class="swatch ${S.av[k] === i ? "on" : ""}" style="background:${o}" aria-label="${title} ${i + 1}" aria-pressed="${S.av[k] === i}" onclick="setAv('${k}',${i})"></button>`
                : `<button class="chip ${S.av[k] === i ? "on" : ""}" aria-pressed="${S.av[k] === i}" onclick="setAv('${k}',${i})">${o[0]}</button>`,
            )
            .join("")}</div>`,
      )
      .join("")}
    ${err()}<button class="btn" onclick="saveAvatar()">Salvar personagem</button><button class="btn alt" onclick="go('settings')">Cancelar</button>`,

  // Configurações: nada pesado no topo; nível e XP ficam discretos no fim
  settings: () => {
    const st = S.u.settings || {},
      len = st.sessionLength || "medium",
      seg = ([v, l]) =>
        `<button class="chip ${len === v ? "on" : ""}" aria-pressed="${len === v}" onclick="setSet('sessionLength','${v}')">${l}</button>`;
    return `<h1>Configurações</h1>
    <div class="acct"><button class="avatar sm" aria-label="Editar personagem" onclick="go('avatar')">${avatarSVG(S.u.avatar)}</button><div><b>${esc(S.u.name)}</b><small class="sub">${esc(S.u.email || (S.acct ? "Acompanhado por " + S.acct.name : ""))}</small></div></div>
    ${err()}
    <h2 class="mt">Como você prefere estudar?</h2>
    <div class="chips">${[
      ["short", "Curto"],
      ["medium", "Médio"],
      ["long", "Longo"],
    ]
      .map(seg)
      .join("")}</div>
    <p class="sub">Curto: 3 a 5 atividades · Médio: 6 a 8 · Longo: 10 ou mais. Você pode mudar quando quiser.</p>
    <h2 class="mt">Conforto</h2>
    ${sw("reducedMotion", "Animações reduzidas", "Menos movimento na tela.", !!st.reducedMotion)}
    ${sw("sound", "Sons suaves", "Sons curtos nas respostas.", st.sound !== false)}
    ${sw("textSize", "Texto maior", "Letras um pouco maiores.", st.textSize === "g")}
    <h2 class="mt">Seus interesses</h2><div class="chips">${
      S.u.tags
        .filter((t) => S.meta[t])
        .map(
          (t) =>
            `<span class="chip on">${t === S.u.theme_main ? ic("star") : ""}${esc(S.meta[t])}${t === S.u.theme_main ? " · principal" : ""}</span>`,
        )
        .join("") || '<p class="sub">Nenhum interesse escolhido ainda.</p>'
    }</div>
    <button class="btn alt" onclick="go('interests')">Editar interesses e duração</button>
    <button class="btn alt" onclick="go('avatar')">Personalizar personagem</button>
    ${
      S.acct && S.acct.role === "guardian"
        ? `<h2 class="mt">Perfis que você acompanha</h2><div class="chips">${S.profiles.map((p) => `<button class="chip ${p.id === S.u.id ? "on" : ""}" aria-pressed="${p.id === S.u.id}" onclick="switchP(${p.id})">${esc(p.name)}</button>`).join("")}</div>
    <button class="btn alt" onclick="addProfile()">Adicionar perfil</button><button class="btn alt" onclick="delProfile(${S.u.id})">Excluir este perfil</button>`
        : ""
    }
    <h2 class="mt">Conta</h2>
    ${S.inst ? `<button class="btn alt" onclick="installApp()">${ic("download")} Instalar na tela inicial</button>` : ""}
    <button class="btn alt" onclick="logout()">Sair</button>
    <p class="sub center mt small">Nível ${Math.floor(S.u.xp / 100) + 1} · ${S.u.xp} XP</p>
    <button class="link" onclick="delAccount()">Excluir minha conta e meus dados</button>`;
  },
};
