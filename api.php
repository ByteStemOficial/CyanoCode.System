<?php
// CyanoCode – backend. Banco SQLite criado e populado automaticamente (cyano_data/data.sqlite).
date_default_timezone_set('America/Sao_Paulo'); // "dia" e sequência seguem o horário de Brasília
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
session_start();
header('Content-Type: application/json; charset=utf-8');
// Banco fora da pasta pública (um nível acima). Se não der, usa ./data/ com acesso negado via .htaccess.
$dir = dirname(__DIR__) . '/cyano_data';
if (!is_dir($dir) && !@mkdir($dir, 0775, true)) {
  $dir = __DIR__ . '/data'; @mkdir($dir, 0775, true);
  @file_put_contents($dir . '/.htaccess', "Require all denied\n");
}
if (is_file(__DIR__ . '/data.sqlite') && !is_file($dir . '/data.sqlite')) @rename(__DIR__ . '/data.sqlite', $dir . '/data.sqlite'); // migra o banco antigo
$db = new PDO('sqlite:' . $dir . '/data.sqlite');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
$db->exec("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name,email UNIQUE,pass,crystals INT DEFAULT 10,xp INT DEFAULT 0,streak INT DEFAULT 0,last_day TEXT,tags TEXT DEFAULT '[]',build TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS activities(id INTEGER PRIMARY KEY,subject,title,q,options,answer INT,tags);
CREATE TABLE IF NOT EXISTS done(user_id INT,activity_id INT,day TEXT,PRIMARY KEY(user_id,activity_id));
CREATE TABLE IF NOT EXISTS blocks(id INTEGER PRIMARY KEY,name,color,price INT);
CREATE TABLE IF NOT EXISTS inv(user_id INT,block_id INT,qty INT,PRIMARY KEY(user_id,block_id));");
try { $db->exec("ALTER TABLE users ADD COLUMN world TEXT DEFAULT 'Meu mundo'"); } catch (Exception $e) {}
try { $db->exec("ALTER TABLE users ADD COLUMN combo INT DEFAULT 0"); } catch (Exception $e) {} // acertos seguidos (5 = baú)
try { $db->exec("ALTER TABLE users ADD COLUMN area INT DEFAULT 8"); } catch (Exception $e) {} // largura do terreno (NxN)
try { $db->exec("ALTER TABLE users ADD COLUMN maxh INT DEFAULT 4"); } catch (Exception $e) {} // altura máxima

try { $db->exec("ALTER TABLE users ADD COLUMN avatar TEXT DEFAULT '{}'"); } catch (Exception $e) {} // personagem do perfil

// Personagem: parte => quantidade de opções (mesma ordem das listas do app.js)
$AVATAR = ['skin' => 6, 'hair' => 7, 'hairColor' => 8, 'eyes' => 5, 'eyeColor' => 5, 'mouth' => 5, 'nose' => 4];

// Melhorias da loja: cada compra aumenta 1 nível, até o limite (coluna => [preço, máximo])
$UPGRADES = ['maxh' => ['price' => 20, 'max' => 8], 'area' => ['price' => 20, 'max' => 12]];

// Interesses (tag => rótulo) – fonte única, enviada ao front
$INTERESTS = ['slow'=>'Vídeos mais lentos','short'=>'Vídeos mais curtos','logic'=>'Atividades mais lógicas','interactive'=>'Exercícios interativos','visual'=>'Explicações visuais','practical'=>'Exemplos práticos','focus'=>'Modo foco','steps'=>'Quebra de tarefas','simple'=>'Linguagem simples','positive'=>'Reforço positivo','pace'=>'Personalização de ritmo','images'=>'Conteúdo com imagens','sensory'=>'Apoio sensorial','context'=>'Conteúdo contextualizado'];

if (!$db->query("SELECT 1 FROM activities LIMIT 1")->fetch()) {
  // [matéria, título, pergunta, opções, índice da resposta, tags]
  $seed = [
    ['Matemática','Soma','Quanto é 7 + 5?',[10,11,12,13],2,'simple,positive,focus'],
    ['Matemática','Subtração','Quanto é 15 − 8?',[6,7,8,9],1,'simple,practical,slow'],
    ['Matemática','Tabuada','Quanto é 6 × 4?',[20,24,26,28],1,'logic,steps,interactive'],
    ['Matemática','Divisão','Quanto é 18 ÷ 3?',[5,6,7,9],1,'logic,visual,steps'],
    ['Matemática','Padrões','Qual número vem depois? 2, 4, 6, 8, ?',[9,10,11,12],1,'logic,visual,images,pace'],
    ['Matemática','Compras','Você tem R$ 10 e gasta R$ 4 num lanche. Quanto sobra?',['R$ 5','R$ 6','R$ 7','R$ 14'],1,'practical,context,short'],
    ['Inglês','Cores','Como se diz "azul" em inglês?',['Red','Blue','Green','Black'],1,'visual,images,simple'],
    ['Inglês','Animais','Qual é "gato" em inglês?',['Dog','Bird','Cat','Fish'],2,'images,simple,positive,sensory'],
    ['Inglês','Verbo to be','Complete: I ___ happy.',['am','is','are','be'],0,'steps,simple,focus'],
    ['Inglês','Números','Como se escreve 5 em inglês?',['Four','Five','Six','Fife'],1,'simple,slow,short'],
    ['Inglês','Saudações','Qual saudação usamos de manhã?',['Good night','Good morning','Good bye','Thank you'],1,'context,practical,interactive'],
    ['Inglês','Plural','Qual é o plural de "book"?',['bookes','books','bookies','book'],1,'logic,steps,pace'],
  ];
  $st = $db->prepare("INSERT INTO activities(subject,title,q,options,answer,tags) VALUES(?,?,?,?,?,?)");
  foreach ($seed as $s) { $s[3] = json_encode($s[3], JSON_UNESCAPED_UNICODE); $st->execute($s); }
  $st = $db->prepare("INSERT INTO blocks(name,color,price) VALUES(?,?,?)");
  foreach ([['Pedra','#9fb6b0',3],['Grama','#8fc27f',4],['Madeira','#c9964f',4],['Cor ciano','#00b8c8',5],['Água','#4f9fe0',5],['Vidro','#b8ecf2',6],['Tijolo','#d9694b',6],['Ouro','#f2b84b',10]] as $b) $st->execute($b);
}

// Migração: categoria e textura dos blocos + novas cores. Roda uma vez e mantém os ids (inventários e mundos continuam válidos).
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 1) {
  $db->exec('BEGIN IMMEDIATE');
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 1) {
    $db->exec("ALTER TABLE blocks ADD COLUMN cat TEXT DEFAULT 'build'");
    $db->exec("ALTER TABLE blocks ADD COLUMN tex TEXT");
    $st = $db->prepare("UPDATE blocks SET tex=? WHERE name=?");
    foreach (['Pedra'=>'stone','Grama'=>'grass','Madeira'=>'wood','Água'=>'water','Vidro'=>'glass','Tijolo'=>'brick','Ouro'=>'gold'] as $name => $tex) $st->execute([$tex, $name]);
    $db->exec("UPDATE blocks SET name='Ciano', cat='color' WHERE name='Cor ciano'");
    $st = $db->prepare("INSERT INTO blocks(name,color,price,cat) VALUES(?,?,1,'color')");
    foreach ([['Vermelho','#e5484d'],['Laranja','#f5832a'],['Amarelo','#f7d231'],['Verde','#35a853'],['Azul','#3563d9'],['Roxo','#8b55c9'],['Rosa','#ee7fb2'],['Marrom','#8a5a3b'],['Branco','#f4f6f7'],['Cinza','#8b959c'],['Preto','#33383d']] as $b) $st->execute($b);
    $db->exec('PRAGMA user_version = 1');
  }
  $db->exec('COMMIT');
}

// Migração 2: blocos de cor passam a custar 1 cristal (vale para bancos novos e antigos).
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 2) {
  $db->exec("UPDATE blocks SET price=1 WHERE cat='color'");
  $db->exec('PRAGMA user_version = 2');
}

// Migração 3: novas atividades (vale para bancos novos e antigos).
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 3) {
  $db->exec('BEGIN IMMEDIATE');
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 3) {
    // [matéria, título, pergunta, opções, índice da resposta, tags]
    $more = [
      ['Matemática','Soma de dezenas','Quanto é 24 + 13?',[27,36,37,47],2,'steps,logic,pace'],
      ['Matemática','Subtração de dezenas','Quanto é 50 − 20?',[20,30,40,70],1,'simple,focus,short'],
      ['Matemática','Dobro','Qual é o dobro de 9?',[11,16,18,19],2,'simple,positive,logic'],
      ['Matemática','Tabuada do 7','Quanto é 7 × 8?',[48,54,56,64],2,'logic,steps,interactive'],
      ['Matemática','Repartir','12 balas divididas igualmente entre 4 amigos. Quantas cada um recebe?',[2,3,4,8],1,'practical,context,visual'],
      ['Matemática','Metade','Qual é a metade de 30?',[10,12,15,20],2,'simple,slow,positive'],
      ['Matemática','Formas','Quantos lados tem um triângulo?',[2,3,4,5],1,'visual,images,sensory'],
      ['Matemática','Horas','Quantos minutos há em 2 horas?',[60,100,120,200],2,'practical,context,steps'],
      ['Matemática','Frações','Uma pizza tem 4 fatias iguais e você come 1. Que fração você comeu?',['1/2','1/3','1/4','4/1'],2,'visual,images,context'],
      ['Inglês','Família','Como se diz "mãe" em inglês?',['Father','Mother','Sister','Brother'],1,'simple,context,positive'],
      ['Inglês','Frutas','Qual é "maçã" em inglês?',['Banana','Grape','Apple','Orange'],2,'images,visual,simple'],
      ['Inglês','Escola','O que significa "book"?',['Caneta','Livro','Mesa','Mochila'],1,'practical,short,focus'],
      ['Inglês','Dias da semana','Como se diz "segunda-feira" em inglês?',['Sunday','Monday','Friday','Tuesday'],1,'steps,slow,pace'],
      ['Inglês','Pronomes','Qual pronome significa "ela"?',['He','She','It','They'],1,'logic,simple,steps'],
      ['Inglês','He e She','Complete: She ___ my friend.',['am','is','are','be'],1,'logic,focus,interactive'],
      ['Inglês','Perguntas','O que significa "What is your name?"',['Quantos anos você tem?','Qual é o seu nome?','Onde você mora?','Como você está?'],1,'context,practical,interactive'],
      ['Inglês','Educação','Como se diz "obrigado" em inglês?',['Please','Sorry','Thank you','Hello'],2,'positive,practical,short'],
      ['Inglês','Corpo','Qual é "mão" em inglês?',['Foot','Head','Hand','Eye'],2,'images,sensory,visual'],
    ];
    $st = $db->prepare("INSERT INTO activities(subject,title,q,options,answer,tags) VALUES(?,?,?,?,?,?)");
    foreach ($more as $s) { $s[3] = json_encode($s[3], JSON_UNESCAPED_UNICODE); $st->execute($s); }
    $db->exec('PRAGMA user_version = 3');
  }
  $db->exec('COMMIT');
}

// Migração 4: novos blocos de construção com textura.
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 4) {
  $db->exec('BEGIN IMMEDIATE');
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 4) {
    // [nome, cor, preço, textura]
    $st = $db->prepare("INSERT INTO blocks(name,color,price,tex,cat) VALUES(?,?,?,?,'build')");
    foreach ([
      ['Terra','#8a5f3c',2,'dirt'],
      ['Areia','#e6d39a',3,'sand'],
      ['Folhas','#3f8a3a',3,'leaves'],
      ['Tábuas','#c4915a',4,'planks'],
      ['Neve','#f3f8fb',4,'snow'],
      ['Gelo','#a8dcf5',5,'ice'],
      ['Carvão','#596064',5,'coal'],
      ['Cacto','#3f8f45',5,'cactus'],
      ['Abóbora','#e8861e',6,'pumpkin'],
      ['Lava','#e8581a',8,'lava'],
      ['Obsidiana','#1d1530',9,'obsidian'],
      ['Diamante','#3fd6dc',12,'diamond'],
    ] as $b) $st->execute($b);
    $db->exec('PRAGMA user_version = 4');
  }
  $db->exec('COMMIT');
}

function out($d, $code = 200) { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function q($sql, $p = []) { global $db; $s = $db->prepare($sql); $s->execute($p); return $s; }
$in = json_decode(file_get_contents('php://input'), true) ?: [];
$a = $_GET['a'] ?? '';
$today = date('Y-m-d');

// Baú dos 5 acertos seguidos: sorteia entre bloco de construção, bloco de cor ou 1 a 50 cristais.
function openChest($uid) {
  $t = ['block', 'color', 'crystals'][random_int(0, 2)];
  if ($t !== 'crystals') {
    $b = q("SELECT id,name,color,tex,cat FROM blocks WHERE cat=? ORDER BY RANDOM() LIMIT 1", [$t === 'color' ? 'color' : 'build'])->fetch();
    if ($b) {
      q("INSERT INTO inv VALUES(?,?,1) ON CONFLICT(user_id,block_id) DO UPDATE SET qty=qty+1", [$uid, $b['id']]);
      return ['type' => $t, 'block' => $b];
    }
  }
  $n = random_int(1, 50);
  q("UPDATE users SET crystals=crystals+? WHERE id=?", [$n, $uid]);
  return ['type' => 'crystals', 'amount' => $n];
}

function state() {
  global $today;
  $u = q("SELECT id,name,email,crystals,xp,streak,last_day,tags,build,world,combo,area,maxh,avatar FROM users WHERE id=?", [$_SESSION['uid'] ?? 0])->fetch();
  if (!$u) return null;
  $u['avatar'] = (object) (json_decode($u['avatar'] ?? '{}', true) ?: []);
  $u['area'] = (int) $u['area'];
  $u['maxh'] = (int) $u['maxh'];
  $u['tags'] = json_decode($u['tags'], true);
  $u['build'] = json_decode($u['build'], true);
  // sequência quebrada se passou mais de 1 dia sem atividade
  if ($u['last_day'] && $u['last_day'] < date('Y-m-d', strtotime('-1 day'))) $u['streak'] = 0;
  $u['today'] = (int) q("SELECT COUNT(*) FROM done WHERE user_id=? AND day=?", [$u['id'], $today])->fetchColumn();
  $inv = [];
  foreach (q("SELECT block_id,qty FROM inv WHERE user_id=?", [$u['id']])->fetchAll() as $r) $inv[$r['block_id']] = (int) $r['qty'];
  global $UPGRADES;
  return ['user' => $u, 'inv' => $inv, 'upgrades' => $UPGRADES, 'blocks' => q("SELECT * FROM blocks ORDER BY id")->fetchAll()];
}

if ($a === 'register') {
  $n = trim($in['name'] ?? ''); $e = strtolower(trim($in['email'] ?? '')); $p = $in['pass'] ?? '';
  if (!$n || !filter_var($e, FILTER_VALIDATE_EMAIL) || strlen($p) < 6) out(['error' => 'Preencha nome, e-mail válido e senha com 6+ caracteres.'], 422);
  if (q("SELECT 1 FROM users WHERE email=?", [$e])->fetch()) out(['error' => 'Este e-mail já tem cadastro.'], 409);
  q("INSERT INTO users(name,email,pass) VALUES(?,?,?)", [$n, $e, password_hash($p, PASSWORD_DEFAULT)]);
  $_SESSION['uid'] = $db->lastInsertId(); out(['ok' => 1]);
}
if ($a === 'login') {
  $u = q("SELECT id,pass FROM users WHERE email=?", [strtolower(trim($in['email'] ?? ''))])->fetch();
  if (!$u || !password_verify($in['pass'] ?? '', $u['pass'])) out(['error' => 'E-mail ou senha incorretos.'], 401);
  $_SESSION['uid'] = $u['id']; out(['ok' => 1]);
}
if ($a === 'logout') { session_destroy(); out(['ok' => 1]); }
if ($a === 'meta') out(['interests' => $INTERESTS]);

$S = state();
if (!$S) out(['error' => 'auth'], 401);
$uid = $S['user']['id'];

if ($a === 'me') out($S);

if ($a === 'interests') {
  $t = array_values(array_intersect(array_keys($INTERESTS), $in['tags'] ?? []));
  q("UPDATE users SET tags=? WHERE id=?", [json_encode($t), $uid]); out(['ok' => 1]);
}

if ($a === 'avatar') {
  $av = [];
  foreach ($AVATAR as $k => $n) {
    $v = $in['avatar'][$k] ?? 0;
    if (!is_int($v) || $v < 0 || $v >= $n) out(['error' => 'Personagem inválido.'], 422);
    $av[$k] = $v;
  }
  q("UPDATE users SET avatar=? WHERE id=?", [json_encode($av), $uid]); out(['ok' => 1]);
}

if ($a === 'feed') {
  // Algoritmo: pontua cada atividade pelas tags em comum com os interesses; mais relevantes primeiro.
  $mine = $S['user']['tags'];
  $done = array_column(q("SELECT activity_id FROM done WHERE user_id=?", [$uid])->fetchAll(), 'activity_id');
  $list = [];
  $LES = ['Matemática' => ['Operações do dia a dia', 'Padrões e compras', 'Contas maiores', 'Multiplicar e repartir', 'Formas, tempo e frações'], 'Inglês' => ['Primeiras palavras', 'Frases e números', 'Família, frutas e escola', 'Dias e pronomes', 'Conversas e corpo']]; $n = [];
  foreach (q("SELECT id,subject,title,q,options,tags FROM activities ORDER BY id")->fetchAll() as $r) {
    $k = $n[$r['subject']] = ($n[$r['subject']] ?? -1) + 1; // cada lição = 3 etapas
    $r['lesson'] = intdiv($k, 3); $r['ltitle'] = $LES[$r['subject']][$r['lesson']] ?? 'Lição';
    $tags = explode(',', $r['tags']);
    $r['options'] = json_decode($r['options'], true);
    $r['match'] = array_values(array_intersect($tags, $mine));
    $r['score'] = count($r['match']);
    $r['done'] = in_array($r['id'], $done);
    unset($r['tags']); $list[] = $r;
  }
  usort($list, fn($x, $y) => [$x['done'], $y['score'], $x['id']] <=> [$y['done'], $x['score'], $y['id']]);
  out($list);
}

if ($a === 'answer') {
  $act = q("SELECT * FROM activities WHERE id=?", [$in['id'] ?? 0])->fetch();
  if (!$act) out(['error' => 'Atividade não encontrada.'], 404);
  $ok = (int) ($in['choice'] ?? -1) === (int) $act['answer'];
  $first = !q("SELECT 1 FROM done WHERE user_id=? AND activity_id=?", [$uid, $act['id']])->fetch();
  $r = ['correct' => $ok, 'right' => (int) $act['answer'], 'crystals' => 0, 'xp' => 0];
  if ($ok && $first) {
    $u = $S['user'];
    $streak = $u['last_day'] === $today ? $u['streak'] : ($u['last_day'] === date('Y-m-d', strtotime('-1 day')) ? $u['streak'] + 1 : 1);
    $r['crystals'] = 2; $r['xp'] = 10;
    q("INSERT INTO done VALUES(?,?,?)", [$uid, $act['id'], $today]);
    q("UPDATE users SET crystals=crystals+2,xp=xp+10,streak=?,last_day=? WHERE id=?", [$streak, $today, $uid]);
  } elseif ($ok) {
    // prática (já concluída antes): +1 cristal por acerto, sem XP
    $r['crystals'] = 1;
    q("UPDATE users SET crystals=crystals+1 WHERE id=?", [$uid]);
  }
  // sequência de acertos: errar zera; no 5º acerto seguido abre o baú e recomeça
  $combo = $ok ? (int) $S['user']['combo'] + 1 : 0;
  if ($combo >= 5) { $combo = 0; $r['chest'] = openChest($uid); }
  q("UPDATE users SET combo=? WHERE id=?", [$combo, $uid]);
  $r['combo'] = $combo;
  out($r);
}

if ($a === 'buy') {
  $b = q("SELECT * FROM blocks WHERE id=?", [$in['id'] ?? 0])->fetch();
  if (!$b) out(['error' => 'Bloco inexistente.'], 404);
  if ($S['user']['crystals'] < $b['price']) out(['error' => 'Cristais insuficientes. Faça mais atividades!'], 402);
  q("UPDATE users SET crystals=crystals-? WHERE id=?", [$b['price'], $uid]);
  q("INSERT INTO inv VALUES(?,?,1) ON CONFLICT(user_id,block_id) DO UPDATE SET qty=qty+1", [$uid, $b['id']]);
  out(['ok' => 1]);
}

if ($a === 'upgrade') {
  $k = $in['type'] ?? '';
  if (!is_string($k) || !isset($UPGRADES[$k])) out(['error' => 'Melhoria inexistente.'], 404);
  ['price' => $price, 'max' => $max] = $UPGRADES[$k];
  $db->exec('BEGIN IMMEDIATE');
  $u = q("SELECT crystals,area,maxh,build FROM users WHERE id=?", [$uid])->fetch();
  $error = $u[$k] >= $max ? 'Essa melhoria já está no nível máximo.' : ($u['crystals'] < $price ? 'Cristais insuficientes. Faça mais atividades!' : null);
  if ($error) { $db->exec('ROLLBACK'); out(['error' => $error], 422); }
  q("UPDATE users SET crystals=crystals-?,$k=$k+1 WHERE id=?", [$price, $uid]); // $k vem da lista fixa acima
  if ($k === 'area') {
    // reposiciona os blocos para que continuem na mesma linha e coluna no terreno maior
    $n = (int) $u['area']; $new = array_fill(0, ($n + 1) * ($n + 1), []);
    foreach (json_decode($u['build'], true) ?: [] as $i => $cell) if ($i < $n * $n) $new[intdiv($i, $n) * ($n + 1) + $i % $n] = $cell;
    q("UPDATE users SET build=? WHERE id=?", [json_encode($new), $uid]);
  }
  $db->exec('COMMIT');
  out(['ok' => 1]);
}

if ($a === 'save') {
  // Respeita o tamanho do terreno e a altura que o usuário possui
  $build = $in['build'] ?? [];
  if (!is_array($build) || count($build) > $S['user']['area'] ** 2) out(['error' => 'Construção maior que o seu terreno.'], 422);
  foreach ($build as $cell) if (!is_array($cell) || count($cell) > $S['user']['maxh']) out(['error' => 'Construção acima da sua altura máxima.'], 422);
  // Só salva se a construção usa apenas blocos que o usuário possui
  $use = [];
  foreach ($in['build'] ?? [] as $cell) foreach ((array) $cell as $id) { if ($id === null) continue; /* camada vazia */ $use[$id] = ($use[$id] ?? 0) + 1; }
  foreach ($use as $id => $n) if ($n > ($S['inv'][$id] ?? 0)) out(['error' => 'Você usou blocos que não possui.'], 422);
  q("UPDATE users SET build=?,world=? WHERE id=?", [json_encode($in['build'] ?? []), mb_substr(trim($in['name'] ?? ''), 0, 40) ?: 'Meu mundo', $uid]); out(['ok' => 1]);
}
out(['error' => 'Ação inválida.'], 400);
//teste 2