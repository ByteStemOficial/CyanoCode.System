<?php
// Cyancube – backend. Banco SQLite criado e populado automaticamente (cyano_data/data.sqlite).
// Login com Google: defina o ID de cliente na variável de ambiente CYANCUBE_GOOGLE_CLIENT_ID
// ou troque o texto abaixo. Sem ID válido, o botão do Google fica oculto e só o e-mail/senha funciona.
$GCID = getenv('CYANCUBE_GOOGLE_CLIENT_ID') ?: 'COLE_SEU_CLIENT_ID.apps.googleusercontent.com';
if (strpos($GCID, 'COLE_SEU') === 0) $GCID = '';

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
define('CYANO', 1);
require __DIR__ . '/lib/exercises.php';
require __DIR__ . '/lib/tower.php';

$db = new PDO('sqlite:' . $dir . '/data.sqlite');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
// Personagem: parte => quantidade de opções (mesma ordem das listas do app.js)
$AVATAR = ['skin' => 6, 'hair' => 7, 'hairColor' => 8, 'eyes' => 5, 'eyeColor' => 5, 'mouth' => 5, 'nose' => 4];

// Melhorias da loja: cada compra aumenta 1 nível, até o limite (coluna => [preço, máximo])
$UPGRADES = ['maxh' => ['price' => 20, 'max' => 8], 'area' => ['price' => 20, 'max' => 12]];

// Interesses (tag => rótulo) – fonte única, enviada ao front
// Metodologias (como a pessoa prefere aprender) e temas de hiperfoco (o que aparece nos exemplos)
$METHODS = ['games'=>'Minigames','videos'=>'Vídeos','music'=>'Música','art'=>'Desenho'];
$THEMES = ['dinos'=>'Dinossauros','building'=>'Construção','trains'=>'Trens','space'=>'Espaço','animals'=>'Animais','sports'=>'Esportes','nature'=>'Natureza'];
$INTERESTS = $METHODS + $THEMES;
$NEURO = ['adhd', 'autism', 'dyslexia', 'dyscalculia', 'other'];

// Configurações de acessibilidade/preferências aceitas (chave => 'bool' ou lista de valores válidos)
$SETTINGS = ['reducedMotion' => 'bool', 'sound' => 'bool', 'textSize' => ['m', 'g', 'gg'], 'sessionLength' => ['short', 'medium', 'long'],
  'theme' => ['light', 'dark'], 'density' => ['img', 'mix', 'text']];

// Cria e atualiza o banco só quando necessário (antes isso era conferido a cada requisição).
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 9) require __DIR__ . '/lib/migrations.php';
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 10) require __DIR__ . '/lib/content.php';
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 11) require __DIR__ . '/lib/content2.php';

function out($d, $code = 200) { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function q($sql, $p = []) { global $db; $s = $db->prepare($sql); $s->execute($p); return $s; }
$in = json_decode(file_get_contents('php://input'), true) ?: [];
$a = $_GET['a'] ?? '';
$today = date('Y-m-d');

// Valida o token do Google no servidor (assinatura, público-alvo, emissor, validade e e-mail verificado).
function googleVerify($tok, $cid) {
  if (!$cid || !is_string($tok) || $tok === '' || strlen($tok) > 4096) return null;
  $url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($tok);
  $body = null;
  if (function_exists('curl_init')) {
    $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8, CURLOPT_SSL_VERIFYPEER => true]);
    $body = curl_exec($c); $code = curl_getinfo($c, CURLINFO_HTTP_CODE); curl_close($c);
    if ($code !== 200) $body = null;
  } else {
    $body = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 8]]));
  }
  $d = $body ? json_decode($body, true) : null;
  if (!is_array($d) || ($d['aud'] ?? '') !== $cid || empty($d['sub']) || empty($d['email'])) return null;
  if (!in_array($d['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)) return null;
  if ((int) ($d['exp'] ?? 0) < time()) return null;
  $ev = $d['email_verified'] ?? false;
  if (!($ev === true || $ev === 'true')) return null;
  return $d;
}

// Conta que fez login (responsável ou aprendiz).
function acct() {
  $r = q("SELECT id,name,email,role,age,onboarded,is_author FROM users WHERE id=? AND guardian_id IS NULL", [$_SESSION['uid'] ?? 0])->fetch();
  return $r ?: null;
}
// Perfil que está sendo usado: o próprio aprendiz, ou o perfil escolhido por um responsável.
function activeProfile($ac) {
  if ($ac['role'] !== 'guardian') return $ac['onboarded'] ? (int) $ac['id'] : null;
  $p = (int) ($_SESSION['pid'] ?? 0);
  if ($p && q("SELECT 1 FROM users WHERE id=? AND guardian_id=?", [$p, $ac['id']])->fetch()) return $p;
  $f = q("SELECT id FROM users WHERE guardian_id=? ORDER BY id LIMIT 1", [$ac['id']])->fetchColumn();
  $_SESSION['pid'] = $f ? (int) $f : null;
  return $f ? (int) $f : null;
}
// Etapa de cadastro que falta (null = tudo pronto).
function setupStep($ac, $pid) {
  if (!$ac['role']) return 'who';
  if ($ac['role'] === 'guardian') return $pid ? null : 'child';
  if ($ac['onboarded']) return null;
  if ($ac['age'] === null) return 'age';
  return (int) $ac['age'] < 18 ? 'consent_guardian' : 'consent';
}
// Apaga perfis e tudo que é deles (direito de exclusão – LGPD).
function wipe($ids) {
  global $db;
  $db->exec('BEGIN IMMEDIATE');
  foreach ($ids as $i) {
    q("DELETE FROM done WHERE user_id=?", [$i]);
    q("DELETE FROM inv WHERE user_id=?", [$i]);
    q("DELETE FROM users WHERE id=?", [$i]);
  }
  $db->exec('COMMIT');
}
function login($id) { session_regenerate_id(true); $_SESSION['uid'] = (int) $id; unset($_SESSION['pid']); }

// Baú dos 5 acertos seguidos: sorteia entre bloco de construção, bloco de cor ou 1 a 10 cristais.
function openChest($uid) {
  $t = ['block', 'color', 'crystals'][random_int(0, 2)];
  if ($t !== 'crystals') {
    $b = q("SELECT id,name,color,tex,cat FROM blocks WHERE cat=? ORDER BY RANDOM() LIMIT 1", [$t === 'color' ? 'color' : 'build'])->fetch();
    if ($b) {
      q("INSERT INTO inv VALUES(?,?,1) ON CONFLICT(user_id,block_id) DO UPDATE SET qty=qty+1", [$uid, $b['id']]);
      return ['type' => $t, 'block' => $b];
    }
  }
  $n = random_int(1, 10);
  q("UPDATE users SET crystals=crystals+? WHERE id=?", [$n, $uid]);
  return ['type' => 'crystals', 'amount' => $n];
}

function state($pid) {
  global $today, $INTERESTS;
  $u = q("SELECT id,name,email,age,crystals,xp,streak,last_day,tags,build,world,combo,area,maxh,avatar,settings,tower,theme_main FROM users WHERE id=?", [$pid])->fetch();
  if (!$u) return null;
  $u['id'] = (int) $u['id'];
  $u['avatar'] = (object) (json_decode($u['avatar'] ?? '{}', true) ?: []);
  $u['settings'] = (object) (json_decode($u['settings'] ?? '{}', true) ?: []);
  $u['tower'] = (object) (json_decode($u['tower'] ?? '{}', true) ?: []);
  $u['area'] = (int) $u['area'];
  $u['maxh'] = (int) $u['maxh'];
  $u['tags'] = array_values(array_intersect(array_keys($INTERESTS), json_decode($u['tags'], true) ?: [])); // só interesses que ainda existem
  $u['theme_main'] = in_array($u['theme_main'], $u['tags'], true) ? $u['theme_main'] : null; // tema principal (um só)
  $u['build'] = json_decode($u['build'], true);
  // sequência quebrada se passou mais de 1 dia sem atividade
  if ($u['last_day'] && $u['last_day'] < date('Y-m-d', strtotime('-1 day'))) $u['streak'] = 0;
  $u['today'] = (int) q("SELECT COUNT(*) FROM done WHERE user_id=? AND day=?", [$u['id'], $today])->fetchColumn();
  $inv = [];
  foreach (q("SELECT block_id,qty FROM inv WHERE user_id=?", [$u['id']])->fetchAll() as $r) $inv[$r['block_id']] = (int) $r['qty'];
  global $UPGRADES;
  return ['user' => $u, 'tower' => towerView($u['id']), 'inv' => $inv, 'upgrades' => $UPGRADES, 'blocks' => q("SELECT * FROM blocks ORDER BY id")->fetchAll()];
}

if ($a === 'register') {
  $n = trim($in['name'] ?? ''); $e = strtolower(trim($in['email'] ?? '')); $p = $in['pass'] ?? '';
  if (!$n || !filter_var($e, FILTER_VALIDATE_EMAIL) || !is_string($p) || strlen($p) < 6) out(['error' => 'Preencha nome, e-mail válido e senha com 6+ caracteres.'], 422);
  if (q("SELECT 1 FROM users WHERE email=?", [$e])->fetch()) out(['error' => 'Este e-mail já tem cadastro.'], 409);
  q("INSERT INTO users(name,email,pass) VALUES(?,?,?)", [mb_substr($n, 0, 40), $e, password_hash($p, PASSWORD_DEFAULT)]);
  login($db->lastInsertId()); out(['ok' => 1]);
}
if ($a === 'login') {
  $u = q("SELECT id,pass FROM users WHERE email=? AND guardian_id IS NULL", [strtolower(trim($in['email'] ?? ''))])->fetch();
  if (!$u || !$u['pass'] || !password_verify((string) ($in['pass'] ?? ''), $u['pass'])) out(['error' => 'E-mail ou senha incorretos.'], 401);
  login($u['id']); out(['ok' => 1]);
}
// Entrada com Google: no primeiro login o perfil é criado automaticamente, sem formulário.
if ($a === 'google') {
  $d = googleVerify($in['credential'] ?? '', $GCID);
  if (!$d) out(['error' => 'Não foi possível entrar com o Google. Tente de novo.'], 401);
  $sub = $d['sub']; $e = strtolower($d['email']);
  $u = q("SELECT id FROM users WHERE google_sub=?", [$sub])->fetch();
  if (!$u) {
    $u = q("SELECT id FROM users WHERE email=? AND guardian_id IS NULL", [$e])->fetch();
    if ($u) q("UPDATE users SET google_sub=? WHERE id=?", [$sub, $u['id']]); // mesma pessoa, e-mail verificado pelo Google
    else {
      $nm = mb_substr(trim($d['given_name'] ?? $d['name'] ?? '') ?: 'Você', 0, 40);
      q("INSERT INTO users(name,email,google_sub) VALUES(?,?,?)", [$nm, $e, $sub]);
      $u = ['id' => $db->lastInsertId()];
    }
  }
  login($u['id']); out(['ok' => 1]);
}
if ($a === 'logout') { session_destroy(); out(['ok' => 1]); }
if ($a === 'meta') out(['interests' => $INTERESTS, 'methods' => array_keys($METHODS), 'themes' => array_keys($THEMES), 'googleClientId' => $GCID]);

$acct = acct();
if (!$acct) out(['error' => 'auth'], 401);
$me = (int) $acct['id'];
$pid = activeProfile($acct);
$step = setupStep($acct, $pid);

if ($a === 'me') {
  $o = ['account' => ['id' => $me, 'name' => $acct['name'], 'email' => $acct['email'], 'role' => $acct['role'], 'author' => (bool) $acct['is_author']], 'step' => $step];
  if ($acct['role'] === 'guardian')
    $o['profiles'] = array_map(fn($r) => ['id' => (int) $r['id'], 'name' => $r['name'], 'age' => $r['age'] === null ? null : (int) $r['age']], q("SELECT id,name,age FROM users WHERE guardian_id=? ORDER BY id", [$me])->fetchAll());
  if ($step || !$pid) out($o);
  towerSync($pid);
  out($o + state($pid));
}

// ===== Cadastro em telas curtas =====
// 1) Quem vai usar? ("Eu mesmo" ou "Meu filho(a) / alguém que eu acompanho")
if ($a === 'setup_role') {
  if ($acct['role']) out(['error' => 'Essa escolha já foi feita.'], 409);
  $r = $in['role'] ?? '';
  if (!in_array($r, ['learner', 'guardian'], true)) out(['error' => 'Escolha uma opção.'], 422);
  q("UPDATE users SET role=? WHERE id=?", [$r, $me]); out(['ok' => 1]);
}
// 2) Idade (quem usa por conta própria)
if ($a === 'setup_age') {
  if ($acct['role'] !== 'learner' || $acct['onboarded']) out(['error' => 'Etapa inválida.'], 409);
  $age = $in['age'] ?? null;
  if (!is_int($age) || $age < 3 || $age > 120) out(['error' => 'Digite uma idade válida.'], 422);
  q("UPDATE users SET age=? WHERE id=?", [$age, $me]); out(['ok' => 1]);
}
// 3) Consentimento. Menor de 18: um responsável confirma (nome + aceite).
if ($a === 'consent') {
  if ($acct['role'] !== 'learner' || $acct['onboarded'] || $acct['age'] === null) out(['error' => 'Etapa inválida.'], 409);
  if (($in['accept'] ?? false) !== true) out(['error' => 'Marque a opção para continuar.'], 422);
  $by = 'self';
  if ((int) $acct['age'] < 18) {
    $g = trim((string) ($in['guardian'] ?? ''));
    if (mb_strlen($g) < 2 || mb_strlen($g) > 60) out(['error' => 'Digite o nome do responsável.'], 422);
    $by = 'guardian:' . $g;
  }
  q("UPDATE users SET consent_at=?,consent_by=?,consent_ver=1,onboarded=1 WHERE id=?", [date('c'), $by, $me]);
  out(['ok' => 1, 'first' => 1]);
}
// Responsável cria o perfil de quem vai usar (o aceite é dele)
if ($a === 'child_create') {
  if ($acct['role'] !== 'guardian') out(['error' => 'Só responsáveis criam perfis.'], 403);
  $n = trim((string) ($in['name'] ?? '')); $age = $in['age'] ?? null;
  if ($n === '' || mb_strlen($n) > 40) out(['error' => 'Digite o nome (até 40 letras).'], 422);
  if (!is_int($age) || $age < 3 || $age > 99) out(['error' => 'Digite uma idade válida.'], 422);
  if (($in['accept'] ?? false) !== true) out(['error' => 'Marque a opção para continuar.'], 422);
  if ((int) q("SELECT COUNT(*) FROM users WHERE guardian_id=?", [$me])->fetchColumn() >= 10) out(['error' => 'Limite de 10 perfis.'], 422);
  q("INSERT INTO users(name,role,age,onboarded,consent_at,consent_by,consent_ver,guardian_id) VALUES(?,?,?,?,?,?,?,?)",
    [$n, 'learner', $age, 1, date('c'), 'guardian:' . $me, 1, $me]);
  $_SESSION['pid'] = (int) $db->lastInsertId();
  out(['ok' => 1, 'first' => 1]);
}
if ($a === 'switch') {
  if ($acct['role'] !== 'guardian') out(['error' => 'Ação inválida.'], 403);
  $p = (int) ($in['id'] ?? 0);
  if (!q("SELECT 1 FROM users WHERE id=? AND guardian_id=?", [$p, $me])->fetch()) out(['error' => 'Perfil não encontrado.'], 404);
  $_SESSION['pid'] = $p; out(['ok' => 1]);
}
if ($a === 'delete_profile') {
  $p = (int) ($in['id'] ?? 0);
  if ($acct['role'] !== 'guardian' || !q("SELECT 1 FROM users WHERE id=? AND guardian_id=?", [$p, $me])->fetch()) out(['error' => 'Perfil não encontrado.'], 404);
  wipe([$p]);
  if ((int) ($_SESSION['pid'] ?? 0) === $p) unset($_SESSION['pid']);
  out(['ok' => 1]);
}
if ($a === 'delete_account') {
  if (($in['confirm'] ?? false) !== true) out(['error' => 'Confirme para apagar.'], 422);
  $ids = array_map('intval', array_column(q("SELECT id FROM users WHERE guardian_id=?", [$me])->fetchAll(), 'id'));
  $ids[] = $me;
  wipe($ids); session_destroy(); out(['ok' => 1]);
}

// ===== Conteúdo: só adultos autorizados (is_author = 1, definido direto no banco) =====
if (in_array($a, ['activity_list', 'activity_save', 'video_list', 'video_save'], true)) {
  if (!$acct['is_author']) out(['error' => 'Sem permissão.'], 403);
}
if ($a === 'activity_list') {
  $l = q("SELECT id,type,subject,theme,title,format,duration,content,tags,active,lesson,pos FROM activities ORDER BY id")->fetchAll();
  foreach ($l as &$r) { $r['content'] = json_decode($r['content'] ?? 'null', true); $r['tags'] = $r['tags'] === '' ? [] : explode(',', $r['tags']); } unset($r);
  out($l);
}
if ($a === 'activity_save') {
  // {id?, type, subject, theme, title, lesson, pos, duration, tags[], active, content} – ver formatos em cleanContent
  $type = (string) ($in['type'] ?? 'quiz');
  $content = cleanContent($type, $in['content'] ?? null);
  if (!$content) out(['error' => 'Tipo ou conteúdo inválido.'], 422);
  $subject = mb_substr(trim((string) ($in['subject'] ?? '')), 0, 40); $title = mb_substr(trim((string) ($in['title'] ?? '')), 0, 60);
  if (!$subject || !$title) out(['error' => 'Preencha matéria e título.'], 422);
  $tags = implode(',', array_values(array_intersect(array_keys($INTERESTS), (array) ($in['tags'] ?? []))));
  $theme = mb_substr(trim((string) ($in['theme'] ?? '')) ?: $subject, 0, 40);
  $dur = max(1, min(30, (int) ($in['duration'] ?? 1)));
  $active = array_key_exists('active', $in) ? (int) !empty($in['active']) : 1;
  $lesson = max(0, min(99, (int) ($in['lesson'] ?? 0))); $pos = max(0, min(99, (int) ($in['pos'] ?? 9)));
  $row = [$type, $subject, $theme, $title, $type, $dur, $content['q'] ?? '', json_encode($content['options'] ?? [], JSON_UNESCAPED_UNICODE),
    $content['answer'] ?? 0, json_encode($content, JSON_UNESCAPED_UNICODE), $tags, $active, $lesson, $pos];
  $id = (int) ($in['id'] ?? 0);
  if ($id) {
    if (!q("SELECT 1 FROM activities WHERE id=?", [$id])->fetch()) out(['error' => 'Atividade não encontrada.'], 404);
    q("UPDATE activities SET type=?,subject=?,theme=?,title=?,format=?,duration=?,q=?,options=?,answer=?,content=?,tags=?,active=?,lesson=?,pos=? WHERE id=?", [...$row, $id]);
  } else {
    q("INSERT INTO activities(type,subject,theme,title,format,duration,q,options,answer,content,tags,active,lesson,pos) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)", $row);
    $id = (int) $db->lastInsertId();
  }
  out(['ok' => 1, 'id' => $id]);
}
if ($a === 'video_list') {
  $l = q("SELECT id,activity_id,yt,title,sec,tags,active FROM videos ORDER BY id")->fetchAll();
  foreach ($l as &$r) { $r['tags'] = $r['tags'] === '' ? [] : explode(',', $r['tags']); } unset($r);
  out($l);
}
if ($a === 'video_save') {
  // {id?, activity_id, youtube (link ou ID de 11 caracteres), title, duration (segundos, 5 a 300), tags[], active}
  $aid = (int) ($in['activity_id'] ?? 0);
  if (!q("SELECT 1 FROM activities WHERE id=?", [$aid])->fetch()) out(['error' => 'Etapa da trilha não encontrada.'], 404);
  $raw = trim((string) ($in['youtube'] ?? ''));
  if (preg_match('/^[A-Za-z0-9_-]{11}$/', $raw)) $yt = $raw;
  elseif (preg_match('~(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{11})~', $raw, $mm)) $yt = $mm[1];
  else out(['error' => 'Link ou ID do YouTube inválido.'], 422);
  $title = mb_substr(trim((string) ($in['title'] ?? '')), 0, 60);
  if ($title === '') out(['error' => 'Digite o título do vídeo.'], 422);
  $sec = (int) ($in['duration'] ?? 0);
  if ($sec < 5 || $sec > 300) out(['error' => 'Vídeos devem ter entre 5 segundos e 5 minutos.'], 422);
  $tags = implode(',', array_values(array_intersect(array_keys($INTERESTS), (array) ($in['tags'] ?? []))));
  $active = array_key_exists('active', $in) ? (int) !empty($in['active']) : 1;
  $id = (int) ($in['id'] ?? 0);
  if ($id) {
    if (!q("SELECT 1 FROM videos WHERE id=?", [$id])->fetch()) out(['error' => 'Vídeo não encontrado.'], 404);
    q("UPDATE videos SET activity_id=?,yt=?,title=?,sec=?,tags=?,active=? WHERE id=?", [$aid, $yt, $title, $sec, $tags, $active, $id]);
  } else {
    q("INSERT INTO videos(activity_id,yt,title,sec,tags,active) VALUES(?,?,?,?,?,?)", [$aid, $yt, $title, $sec, $tags, $active]);
    $id = (int) $db->lastInsertId();
  }
  out(['ok' => 1, 'id' => $id]);
}

// ===== A partir daqui o cadastro precisa estar completo e há um perfil ativo =====
if ($step || !$pid) out(['error' => 'setup'], 403);
$uid = $pid;
$S = state($pid);

if ($a === 'interests') {
  $t = array_values(array_intersect(array_keys($INTERESTS), (array) ($in['tags'] ?? [])));
  $m = $in['main'] ?? null; // tema principal: um só, e precisa estar entre os escolhidos
  if (!is_string($m) || !in_array($m, $t, true) || !isset($THEMES[$m])) $m = array_values(array_intersect($t, array_keys($THEMES)))[0] ?? null;
  q("UPDATE users SET tags=?,theme_main=? WHERE id=?", [json_encode($t), $m, $uid]); out(['ok' => 1]);
}

if ($a === 'settings') {
  $cur = (array) $S['user']['settings']; $new = is_array($in['settings'] ?? null) ? $in['settings'] : [];
  foreach ($SETTINGS as $k => $rule) {
    if (!array_key_exists($k, $new)) continue;
    $v = $new[$k];
    if ($rule === 'bool' ? !is_bool($v) : !in_array($v, $rule, true)) out(['error' => 'Configuração inválida.'], 422);
    $cur[$k] = $v;
  }
  // neurodivergência: opcional, só o que a pessoa marcar; lista vazia apaga
  if (array_key_exists('neuro', $new)) {
    if (!is_array($new['neuro'])) out(['error' => 'Configuração inválida.'], 422);
    $cur['neuro'] = array_values(array_intersect($NEURO, $new['neuro']));
    if (!$cur['neuro']) unset($cur['neuro']);
  }
  q("UPDATE users SET settings=? WHERE id=?", [json_encode($cur), $uid]); out(['ok' => 1]);
}

if ($a === 'profile') {
  $n = trim((string) ($in['name'] ?? ''));
  if ($n === '' || mb_strlen($n) > 40) out(['error' => 'Digite o nome (até 40 letras).'], 422);
  q("UPDATE users SET name=? WHERE id=?", [$n, $uid]); out(['ok' => 1]);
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
  // Entrega todas as atividades com unidade e lição. A ordem e a frequência por metodologia são decididas no aparelho (js/trail.js).
  $mine = $S['user']['tags'];
  $main = $S['user']['theme_main'];
  $done = array_column(q("SELECT activity_id FROM done WHERE user_id=?", [$uid])->fetchAll(), 'activity_id');
  // Vídeo de cada etapa: entre os curados, o que mais combina com os interesses ("Recomendado" = há tags em comum).
  $vids = [];
  foreach (q("SELECT id,activity_id,yt,title,sec,tags FROM videos WHERE active=1 ORDER BY id")->fetchAll() as $v) {
    $vt = $v['tags'] === '' ? [] : explode(',', $v['tags']);
    $m = count(array_intersect($vt, $mine)) + (in_array($main, $vt, true) ? 1 : 0); // tema principal pesa mais
    $cur = $vids[$v['activity_id']] ?? null;
    if (!$cur || $m > $cur['m']) $vids[$v['activity_id']] = ['m' => $m, 'v' => $v];
  }
  $list = [];
  // Título de cada lição (por matéria) e de cada unidade (5 lições por unidade: unidade = lição ÷ 5)
  $LES = [
    'Matemática' => ['Operações do dia a dia', 'Padrões e compras', 'Contas maiores', 'Multiplicar e repartir', 'Formas, tempo e frações', 'Dezenas', 'Dobro e metade', 'Tempo e dinheiro'],
    'Inglês' => ['Primeiras palavras', 'Frases e números', 'Família, frutas e escola', 'Dias e pronomes', 'Conversas e corpo', 'Casa e rotina', 'Ações', 'Perguntas'],
    'Ciências' => ['Seres vivos', 'Corpo humano', 'Planeta Terra'],
  ];
  $UNITS = [
    'Matemática' => ['A matemática ao seu redor', 'Contas com mais passos'],
    'Inglês' => ['O inglês ao seu redor', 'Falando do dia a dia'],
    'Ciências' => ['O mundo ao seu redor'],
  ];
  foreach (q("SELECT id,subject,title,type,content,tags,lesson,pos FROM activities WHERE active=1 ORDER BY lesson,pos,id")->fetchAll() as $r) {
    $c = json_decode($r['content'] ?? 'null', true);
    if (!is_array($c)) continue;
    $r['lesson'] = (int) $r['lesson']; $r['pos'] = (int) $r['pos'];
    $r['ltitle'] = $LES[$r['subject']][$r['lesson']] ?? 'Lição';
    $r['unit'] = intdiv($r['lesson'], 5);
    $r['utitle'] = $UNITS[$r['subject']][$r['unit']] ?? 'Unidade';
    $tags = explode(',', $r['tags']);
    $r['c'] = exerciseView($r['type'], $c);
    $r['match'] = array_values(array_intersect($tags, $mine));
    $r['score'] = count($r['match']) + (in_array($main, $tags, true) ? 1 : 0);
    $r['done'] = in_array($r['id'], $done);
    $vv = $vids[$r['id']] ?? null;
    $r['video'] = $vv ? ['id' => (int) $vv['v']['id'], 'yt' => $vv['v']['yt'], 'title' => $vv['v']['title'], 'sec' => (int) $vv['v']['sec'], 'rec' => $vv['m'] > 0] : null;
    unset($r['tags'], $r['content']); $list[] = $r;
  }
  usort($list, fn($x, $y) => [$x['done'], $y['score'], $x['id']] <=> [$y['done'], $x['score'], $y['id']]);
  out($list);
}

if ($a === 'answer') {
  $act = q("SELECT * FROM activities WHERE id=? AND active=1", [$in['id'] ?? 0])->fetch();
  if (!$act) out(['error' => 'Atividade não encontrada.'], 404);
  [$ok, $wrong, $hint] = checkExercise($act['type'], json_decode($act['content'] ?? 'null', true) ?: [], $in['answer'] ?? null);
  $first = !q("SELECT 1 FROM done WHERE user_id=? AND activity_id=?", [$uid, $act['id']])->fetch();
  $r = ['correct' => $ok, 'wrong' => $wrong, 'crystals' => 0, 'xp' => 0];
  if (!$ok && (int) ($in['tries'] ?? 0) >= 2) $r['hint'] = $hint; // dica depois de 2 erros
  if ($ok && $first) {
    $u = $S['user'];
    $streak = $u['last_day'] === $today ? $u['streak'] : ($u['last_day'] === date('Y-m-d', strtotime('-1 day')) ? $u['streak'] + 1 : 1);
    // economia: 1 cristal por atividade nova (antes eram 2). Revisão é só prática: sem cristais e sem XP.
    $r['crystals'] = 1; $r['xp'] = 10;
    q("INSERT INTO done VALUES(?,?,?)", [$uid, $act['id'], $today]);
    q("UPDATE users SET crystals=crystals+1,xp=xp+10,streak=?,last_day=? WHERE id=?", [$streak, $today, $uid]);
  }
  // acertos juntados: errar não tira nada; no 5º abre o baú e recomeça
  $combo = (int) $S['user']['combo'] + ($ok ? 1 : 0);
  if ($combo >= 5) { $combo = 0; $r['chest'] = openChest($uid); }
  q("UPDATE users SET combo=? WHERE id=?", [$combo, $uid]);
  if ($ok && $first) towerSync($uid);
  $r['combo'] = $combo;
  out($r);
}

if (in_array($a, ['tower_build', 'tower_collect', 'tower_save', 'tower_accept'], true)) {
  $db->exec('BEGIN IMMEDIATE'); // evita colocar ou recolher duas vezes
  $t = towerLoad($uid); $n = $t['floors'];
  $fail = function ($m) use ($db) { $db->exec('ROLLBACK'); out(['error' => $m], 422); };
  $pay = 0; $result = ''; $blk = null;
  $reset = function () use (&$t) { $t['floors'] = 0; $t['pending'] = false; $t['saved'] = false; };
  if ($a === 'tower_build') {
    if ($t['pending']) $fail('Primeiro decida o que fazer com a torre.');
    if ($t['ready'] < 1) $fail('Cumpra a meta de um dia para ganhar um andar.');
    if ($n >= TOWER_MAX) $fail('A torre está completa. Recolha o prêmio.');
    $t['ready']--;
    if (random_int(1, 100) <= towerRisk($n)) { $t['pending'] = true; $result = 'wobble'; }
    else { $t['floors'] = $n + 1; $t['record'] = max($t['record'], $n + 1); $result = 'up'; }
  } elseif ($a === 'tower_collect') {
    if ($t['pending'] || !$n) $fail('Não há prêmio para recolher agora.');
    $pay = towerPot($n); $reset(); $result = 'collected';
  } elseif ($a === 'tower_save') {
    if (!$t['pending'] || !towerView($uid)['can_save']) $fail('Não dá para segurar a torre agora.');
    if (($in['confirm'] ?? false) !== true) $fail('Confirme para usar os cristais.');
    if ((int) q("SELECT crystals FROM users WHERE id=?", [$uid])->fetchColumn() < TOWER_SAVE_COST) $fail('Cristais insuficientes.');
    q("UPDATE users SET crystals=crystals-? WHERE id=?", [TOWER_SAVE_COST, $uid]);
    $t['pending'] = false; $t['saved'] = true; $t['save_day'] = $today; $result = 'saved';
  } else {
    if (!$t['pending']) $fail('A torre está de pé.');
    $pay = towerFall($n);
    if ($n >= TOWER_MILESTONE) $blk = towerBlock($uid); // marco: passou de 5 andares, ganha 1 bloco aleatório
    $reset(); $result = 'fell';
  }
  if ($pay) q("UPDATE users SET crystals=crystals+? WHERE id=?", [$pay, $uid]);
  towerStore($uid, $t);
  $db->exec('COMMIT');
  out(['ok' => 1, 'result' => $result, 'pay' => $pay, 'block' => $blk ? $blk['name'] : null]);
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