const $ = s => document.querySelector(s), app = $('#app'), nav = $('#nav');
const api = (a, d) => fetch('api.php?a=' + a, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(d || {})})
  .then(async r => ({ok: r.ok, ...(await r.json())})).catch(() => ({error: 'Sem conexão com o servidor.'}));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const S = {view: 'auth', reg: false, err: '', sel: new Set(), subject: 'Matemática', tool: 'place', blk: null, rot: 0, hist: [], build: []};
const NAV = [['trail', '🧭', 'Trilha'], ['shop', '💎', 'Loja'], ['atelier', '🧱', 'Ateliê'], ['profile', '🙂', 'Perfil']];
const DAILY = 5, SIZE = 64;

async function load() {
  const r = await api('me');
  if (r.error) return go('auth');
  Object.assign(S, {u: r.user, inv: r.inv, blocks: r.blocks});
  S.build = Array.from({length: SIZE}, (_, i) => (r.user.build[i] || []).slice());
  S.blk = S.blk ?? (S.blocks[0] || {}).id;
  return true;
}
async function go(v) {
  S.err = ''; S.view = v;
  if (v !== 'auth') { if (!S.u && !(await load())) return; await load(); }
  if (v === 'trail') S.feed = await (await fetch('api.php?a=feed')).json();
  if (v === 'interests' && !S.meta) S.meta = (await (await fetch('api.php?a=meta')).json()).interests;
  if (v === 'interests') S.sel = new Set(S.u.tags);
  draw();
}
function draw() {
  const v = S.view; nav.hidden = !['trail', 'shop', 'atelier', 'profile'].includes(v);
  nav.innerHTML = NAV.map(([k, i, l]) => `<button class="${v === k ? 'on' : ''}" onclick="go('${k}')">${i}<br>${l}</button>`).join('');
  app.innerHTML = VIEWS[v](); window.scrollTo(0, 0);
}
const head = (t, s) => `<div class="row sp"><div><h1>${t}</h1><p class="sub">${s}</p></div><div class="mascot"><i></i></div></div>`;
const err = () => S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : '';

const VIEWS = {
  auth: () => `<p class="tag">CyanoCode</p>${head('Seu jeito, seu começo', S.reg ? 'Crie sua conta para começar.' : 'Entre para continuar sua trilha.')}
    <div class="mt">${S.reg ? '<input id="n" placeholder="Seu nome" autocomplete="name">' : ''}
    <input id="e" type="email" placeholder="E-mail" autocomplete="email"><input id="p" type="password" placeholder="Senha (6+ caracteres)" autocomplete="${S.reg ? 'new' : 'current'}-password">
    ${err()}<button class="btn" onclick="auth()">${S.reg ? 'Criar conta' : 'Entrar'}</button>
    <button class="link" onclick="S.reg=!S.reg;S.err='';draw()">${S.reg ? 'Já tenho conta' : 'Criar uma conta'}</button></div>`,

  interests: () => `<p class="tag">CyanoCode · Seu jeito, seu começo</p>${head('Selecione seus interesses', 'Obtenha recomendações de aulas personalizadas.')}
    <p class="tag mt">ESCOLHA QUANTOS QUISER</p>
    <div class="chips">${Object.entries(S.meta).map(([k, l]) => `<button class="chip ${S.sel.has(k) ? 'on' : ''}" aria-pressed="${S.sel.has(k)}" onclick="pick('${k}')">${l}</button>`).join('')}</div>
    <button class="btn" onclick="saveInt()">Continuar</button><button class="link" onclick="go('trail')">Pular e configurar depois</button>`,

  trail: () => {
    const subs = [...new Set(S.feed.map(a => a.subject))], list = S.feed.filter(a => a.subject === S.subject);
    const next = list.find(a => !a.done), pct = Math.min(100, S.u.today / DAILY * 100);
    return `<h1>Sua trilha</h1><p class="sub">Aprender vira criação.</p>
    <div class="row mt"><div class="pill">🔥 ${S.u.streak} ${S.u.streak === 1 ? 'dia' : 'dias'}</div><div class="pill sun">💎 ${S.u.crystals} cristais</div></div>
    <div class="row sp mt"><b>Meta de hoje</b><span class="sub">${Math.min(S.u.today, DAILY)} / ${DAILY} atividades</span></div><div class="bar"><b style="width:${pct}%"></b></div>
    <div class="tabs">${subs.map(s => `<button class="${s === S.subject ? 'on' : ''}" onclick="S.subject='${s}';draw()">${s}</button>`).join('')}</div>
    <h2 class="mt">${S.subject === 'Inglês' ? 'Palavras para o dia a dia' : 'Números ao seu redor'}</h2>
    ${list.map(a => `<button class="step ${a.done ? 'dn' : a === next ? 'go' : ''}" onclick="open_(${a.id})"><span class="node">${a.done ? '✓' : '▶'}</span>
      <span><b>${esc(a.title)}</b>${a.score && !a.done ? '<span class="badge">Para você</span>' : ''}<small>${a.done ? 'Concluído' : '1 etapa · +2 cristais'}</small></span></button>`).join('')}
    <button class="btn" style="background:var(--ink);color:#fff;text-align:left" onclick="go('atelier')"><b>Ir para o meu Ateliê</b><br><small>Seu mundo está esperando.</small></button>`;
  },

  act: () => {
    const a = S.act, r = S.res;
    return `<div class="row sp"><span class="tag">${a.subject.toUpperCase()}</span><button class="pill" style="flex:none" onclick="go('trail')">Pausar</button></div>
    <h2 class="mt">${esc(a.title)}</h2><div class="bar"><b style="width:${r ? 100 : 75}%"></b></div>
    <p class="q">${esc(a.q)}</p><p class="sub">Toque na resposta.</p>
    <div class="opts">${a.options.map((o, i) => `<button class="opt ${r ? (i === r.right ? 'ok' : i === r.pick ? 'no' : '') : ''}" ${r ? 'disabled' : ''} onclick="answer(${i})">${esc(o)}</button>`).join('')}</div>
    ${r ? (r.correct ? `<div class="note"><b>Muito bem!</b> ${r.crystals ? `+${r.crystals} cristais · +${r.xp} XP` : 'Você já tinha concluído esta atividade.'}</div><button class="btn" onclick="go('trail')">Continuar trilha</button><button class="btn alt" onclick="go('shop')">Usar na loja</button>`
      : `<div class="note"><b>Quase lá.</b> A resposta certa está em verde. Tente a próxima!</div><button class="btn" onclick="go('trail')">Continuar trilha</button>`)
      : `<div class="note">Cada acerto rende cristais. Esta vale +2.</div><a class="link" style="display:block;text-align:center" href="#" onclick="hint();return false">Preciso de ajuda</a>`}`;
  },

  shop: () => `<h1>Loja de blocos</h1><p class="sub">Troque cristais por blocos e construa no Ateliê.</p>
    <div class="row mt"><div class="pill sun">💎 ${S.u.crystals} cristais</div></div>${err()}
    <div class="grid2">${S.blocks.map(b => `<div class="prod"><div class="sw" style="background:${b.color}"></div><b>${b.name}</b><br><small class="sub">Você tem ×${S.inv[b.id] || 0}</small>
      <button onclick="buy(${b.id})">💎 ${b.price}</button></div>`).join('')}</div>`,

  atelier: () => {
    const used = id => S.build.reduce((n, c) => n + c.filter(x => x === id).length, 0), has = S.blocks.filter(b => S.inv[b.id]);
    const tool = ([k, l]) => `<button class="${S.tool === k ? 'on' : ''}" onclick="tool('${k}')">${l}</button>`;
    return `<h1>Meu Ateliê</h1><p class="sub">Seu mundo, bloco por bloco.</p>
    <div class="stage"><div class="world" style="transform:rotateX(58deg) rotateZ(${45 + S.rot * 90}deg)">${S.build.map((c, i) => `<button class="cell" aria-label="Casa ${i + 1}" onclick="cell(${i})">${c.map((id, h) => {
      const b = S.blocks.find(x => x.id === id); return `<span class="lay" style="background:${b.color};transform:translateZ(${(h + 1) * 10}px)"></span>`; }).join('')}</button>`).join('')}</div></div>
    <div class="tools">${[['place', '＋ Colocar'], ['remove', '◇ Remover']].map(tool).join('')}<button onclick="S.rot++;draw()">↻ Girar</button><button onclick="undo()">↩ Desfazer</button></div>
    ${err()}${has.length ? `<div class="inv">${has.map(b => `<button class="${S.blk === b.id ? 'on' : ''}" onclick="S.blk=${b.id};draw()"><i style="background:${b.color}"></i>${b.name} ×${S.inv[b.id] - used(b.id)}</button>`).join('')}</div>`
      : `<div class="note">Você ainda não tem blocos. Faça atividades, ganhe cristais e compre na loja.</div><button class="btn" onclick="go('shop')">Ir para a loja</button>`}
    <button class="btn" onclick="saveWorld()">Salvar</button>`;
  },

  profile: () => `<h1>${esc(S.u.name)}</h1><p class="sub">${esc(S.u.email)}</p>
    <div class="grid2"><div class="prod"><h2>🔥 ${S.u.streak}</h2>dias seguidos</div><div class="prod"><h2>⭐ ${S.u.xp}</h2>XP</div></div>
    <h2 class="mt">Seus interesses</h2><p class="sub">${S.u.tags.length ? 'Usamos para ordenar suas atividades.' : 'Nenhum interesse escolhido ainda.'}</p>
    <button class="btn alt" onclick="go('interests')">Editar interesses</button><button class="btn alt" onclick="logout()">Sair</button>`,
};

async function auth() {
  const d = {name: $('#n')?.value, email: $('#e').value, pass: $('#p').value}, r = await api(S.reg ? 'register' : 'login', d);
  if (r.error) { S.err = r.error; return draw(); }
  S.u = null; go(S.reg ? 'interests' : 'trail');
}
const logout = async () => { await api('logout'); S.u = null; go('auth'); };
const pick = k => { S.sel.has(k) ? S.sel.delete(k) : S.sel.add(k); draw(); };
const saveInt = async () => { await api('interests', {tags: [...S.sel]}); go('trail'); };
const open_ = id => { S.act = S.feed.find(a => a.id === id); S.res = null; S.view = 'act'; draw(); };
async function answer(i) { const r = await api('answer', {id: S.act.id, choice: i}); S.res = {...r, pick: i}; draw(); }
const hint = () => alert('Leia com calma e elimine as opções que parecem erradas. Não há limite de tempo.');
async function buy(id) { const r = await api('buy', {id}); S.err = r.error || ''; await load(); draw(); }
function cell(i) {
  const c = S.build[i], id = S.blk; S.err = '';
  if (S.tool === 'place') {
    const used = S.build.reduce((n, x) => n + x.filter(y => y === id).length, 0);
    if (!id || used >= (S.inv[id] || 0)) S.err = 'Sem blocos desse tipo. Compre mais na loja.';
    else if (c.length >= 4) S.err = 'Altura máxima: 4 blocos.';
    else { S.hist.push(JSON.stringify(S.build)); c.push(id); }
  } else if (c.length) { S.hist.push(JSON.stringify(S.build)); c.pop(); }
  draw();
}
const tool = t => { S.tool = t; draw(); };
const undo = () => { if (S.hist.length) S.build = JSON.parse(S.hist.pop()); draw(); };
async function saveWorld() { const r = await api('save', {build: S.build}); S.err = r.error || ''; draw(); if (!r.error) alert('Seu mundo foi salvo!'); }

load().then(ok => ok && go('trail'));
draw();
