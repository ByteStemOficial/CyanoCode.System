<?php
// CyanoCode – backend. Banco SQLite criado e populado automaticamente (cyano_data/data.sqlite).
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
$INTERESTS = ['games'=>'Jogos','videos'=>'Vídeos','music'=>'Música','space'=>'Espaço','animals'=>'Animais','sports'=>'Esportes','art'=>'Arte e desenho','nature'=>'Natureza'];

// Configurações de acessibilidade/preferências aceitas (chave => 'bool' ou lista de valores válidos)
$SETTINGS = ['reducedMotion' => 'bool', 'sound' => 'bool', 'textSize' => ['m', 'g'], 'sessionLength' => ['short', 'medium', 'long']];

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

// Migração 5: contas (Google, papel, idade, consentimento, responsável), preferências/Torre e atividades por dados.
// Esquema:
//  users:      + role ('learner'|'guardian'), age, onboarded, consent_at/consent_by/consent_ver (LGPD art. 14),
//                guardian_id (perfil acompanhado por um responsável), google_sub, is_author (adulto autorizado a criar conteúdo),
//                settings (acessibilidade, JSON), tower (estado da Torre, JSON)
//  activities: + type, theme, format, duration (min), content (JSON), active  → nova atividade = só preencher dados
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 5) {
  $db->exec('BEGIN IMMEDIATE');
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 5) {
    foreach ([
      "ALTER TABLE users ADD COLUMN role TEXT",
      "ALTER TABLE users ADD COLUMN age INT",
      "ALTER TABLE users ADD COLUMN onboarded INT DEFAULT 0",
      "ALTER TABLE users ADD COLUMN consent_at TEXT",
      "ALTER TABLE users ADD COLUMN consent_by TEXT",
      "ALTER TABLE users ADD COLUMN consent_ver INT",
      "ALTER TABLE users ADD COLUMN guardian_id INT",
      "ALTER TABLE users ADD COLUMN google_sub TEXT",
      "ALTER TABLE users ADD COLUMN is_author INT DEFAULT 0",
      "ALTER TABLE users ADD COLUMN settings TEXT DEFAULT '{}'",
      "ALTER TABLE users ADD COLUMN tower TEXT DEFAULT '{}'",
      "ALTER TABLE activities ADD COLUMN type TEXT DEFAULT 'quiz'",
      "ALTER TABLE activities ADD COLUMN theme TEXT",
      "ALTER TABLE activities ADD COLUMN format TEXT DEFAULT 'multiple_choice'",
      "ALTER TABLE activities ADD COLUMN duration INT DEFAULT 1",
      "ALTER TABLE activities ADD COLUMN content TEXT",
      "ALTER TABLE activities ADD COLUMN active INT DEFAULT 1",
    ] as $sql) { try { $db->exec($sql); } catch (Exception $e) {} }
    $db->exec("CREATE UNIQUE INDEX IF NOT EXISTS users_google ON users(google_sub)");
    $db->exec("CREATE INDEX IF NOT EXISTS users_guardian ON users(guardian_id)");
    // contas que já existiam continuam funcionando sem passar pelo cadastro novo
    $db->exec("UPDATE users SET role='learner', onboarded=1, consent_ver=0 WHERE role IS NULL AND guardian_id IS NULL");
    // atividades antigas passam a ter tema e conteúdo em JSON
    $st = $db->prepare("UPDATE activities SET theme=?, content=? WHERE id=?");
    foreach ($db->query("SELECT id,subject,q,options,answer FROM activities WHERE content IS NULL")->fetchAll() as $r)
      $st->execute([$r['subject'], json_encode(['q' => $r['q'], 'options' => json_decode($r['options'], true), 'answer' => (int) $r['answer']], JSON_UNESCAPED_UNICODE), $r['id']]);
    $db->exec('PRAGMA user_version = 5');
  }
  $db->exec('COMMIT');
}

// Migração 6: vídeos curtos e curados, ligados a uma etapa da trilha (activity_id) e aos interesses (tags).
// Só adultos autorizados cadastram; não existe feed aberto nem busca livre.
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 6) {
  $db->exec('BEGIN IMMEDIATE');
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 6) {
    $db->exec("CREATE TABLE IF NOT EXISTS videos(id INTEGER PRIMARY KEY, activity_id INT, yt TEXT, title TEXT, sec INT, tags TEXT DEFAULT '', active INT DEFAULT 1)");
    $db->exec("CREATE INDEX IF NOT EXISTS videos_activity ON videos(activity_id)");
    $db->exec('PRAGMA user_version = 6');
  }
  $db->exec('COMMIT');
}

// Migração 7: interesses visuais (8 temas) e tema principal. As atividades já existentes ganham as novas tags;
// tags antigas (que não existem mais) saem das atividades e dos vídeos.
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 7) {
  $db->exec('BEGIN IMMEDIATE');
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 7) {
    try { $db->exec("ALTER TABLE users ADD COLUMN theme_main TEXT"); } catch (Exception $e) {}
    $map = [
      'Matemática|Soma' => 'games,space', 'Matemática|Subtração' => 'animals,nature', 'Matemática|Tabuada' => 'games,music',
      'Matemática|Divisão' => 'sports,games', 'Matemática|Padrões' => 'art,music', 'Matemática|Compras' => 'games,videos',
      'Matemática|Soma de dezenas' => 'space,games', 'Matemática|Subtração de dezenas' => 'nature,animals', 'Matemática|Dobro' => 'animals,music',
      'Matemática|Tabuada do 7' => 'games,sports', 'Matemática|Repartir' => 'sports,animals', 'Matemática|Metade' => 'nature,art',
      'Matemática|Formas' => 'art,space', 'Matemática|Horas' => 'videos,sports', 'Matemática|Frações' => 'art,nature',
      'Inglês|Cores' => 'art,nature', 'Inglês|Animais' => 'animals,nature', 'Inglês|Verbo to be' => 'games,videos',
      'Inglês|Números' => 'games,sports', 'Inglês|Saudações' => 'videos,music', 'Inglês|Plural' => 'music,games',
      'Inglês|Família' => 'videos,animals', 'Inglês|Frutas' => 'nature,art', 'Inglês|Escola' => 'videos,games',
      'Inglês|Dias da semana' => 'music,sports', 'Inglês|Pronomes' => 'videos,games', 'Inglês|He e She' => 'games,music',
      'Inglês|Perguntas' => 'videos,space', 'Inglês|Educação' => 'music,videos', 'Inglês|Corpo' => 'sports,animals',
    ];
    $st = $db->prepare("UPDATE activities SET tags=? WHERE subject=? AND title=?");
    foreach ($map as $k => $t) { [$s, $ti] = explode('|', $k, 2); $st->execute([$t, $s, $ti]); }
    $valid = array_keys($INTERESTS);
    foreach (['activities', 'videos'] as $tb) {
      $up = $db->prepare("UPDATE $tb SET tags=? WHERE id=?");
      foreach ($db->query("SELECT id,tags FROM $tb")->fetchAll() as $r) {
        $clean = implode(',', array_values(array_intersect($valid, $r['tags'] === null || $r['tags'] === '' ? [] : explode(',', $r['tags']))));
        if ($clean !== (string) $r['tags']) $up->execute([$clean, $r['id']]);
      }
    }
    $db->exec('PRAGMA user_version = 7');
  }
  $db->exec('COMMIT');
}

// ===== Exercícios configurados por dados =====
// Cada atividade é (type, content). Para criar conteúdo novo basta preencher dados (activity_save).
//  quiz     {q, options[], answer}
//  gap      {text com ___, options[2-3], answer}
//  sentence {pt, words[] na ordem certa, extra[] (só níveis avançados)}
//  match    {pairs: [[palavra, imagem]] 2 a 4}
//  memory   {pairs: [[palavra, imagem]] 2 a 4 → 4 a 8 cartas}
//  spell    {img, word}
//  listen   {say, options[] (palavras ou imagens), answer}
//  math     {mode:'build', a, op, b, img}  ou  {mode:'group', total, groups, img}
// Opcionais em todos: hint (dica), audio (arquivo de áudio; sem ele o aparelho lê o texto).
// "imagem" é o nome de um desenho do app (cat, apple...) ou o caminho de um arquivo.
function mathResult($c) {
  $a = $c['a']; $b = $c['b'];
  return $c['op'] === '+' ? $a + $b : ($c['op'] === '-' ? $a - $b : ($c['op'] === '×' ? $a * $b : intdiv($a, $b)));
}
// valida e limpa o conteúdo; devolve null se estiver incompleto
function cleanContent($type, $c) {
  if (!is_array($c)) return null;
  $str = fn($v) => is_scalar($v) ? mb_substr(trim((string) $v), 0, 200) : '';
  $list = fn($v) => is_array($v) ? array_values(array_filter(array_map($str, $v), fn($x) => $x !== '')) : [];
  $pairs = function ($v) use ($list) {
    if (!is_array($v) || count($v) < 2 || count($v) > 4) return null;
    $out = [];
    foreach ($v as $p) { $p = $list($p); if (count($p) !== 2) return null; $out[] = $p; }
    foreach ([0, 1] as $i) if (count(array_unique(array_column($out, $i))) !== count($out)) return null;
    return $out;
  };
  $o = [];
  switch ($type) {
    case 'quiz': case 'gap': case 'listen':
      $key = ['quiz' => 'q', 'gap' => 'text', 'listen' => 'say'][$type];
      $o[$key] = $str($c[$key] ?? ''); $o['options'] = $list($c['options'] ?? null); $o['answer'] = $c['answer'] ?? -1;
      $max = $type === 'gap' ? 3 : 6;
      if ($o[$key] === '' || count($o['options']) < 2 || count($o['options']) > $max || !is_int($o['answer']) || !isset($o['options'][$o['answer']])) return null;
      break;
    case 'sentence':
      $o = ['pt' => $str($c['pt'] ?? ''), 'words' => $list($c['words'] ?? null), 'extra' => $list($c['extra'] ?? [])];
      if ($o['pt'] === '' || count($o['words']) < 2 || count($o['words']) > 10) return null;
      break;
    case 'match': case 'memory':
      $o['pairs'] = $pairs($c['pairs'] ?? null);
      if (!$o['pairs']) return null;
      break;
    case 'spell':
      $o = ['img' => $str($c['img'] ?? ''), 'word' => mb_strtolower($str($c['word'] ?? ''))];
      if ($o['img'] === '' || mb_strlen($o['word']) < 2 || mb_strlen($o['word']) > 10) return null;
      break;
    case 'math':
      $o = ['mode' => ($c['mode'] ?? '') === 'group' ? 'group' : 'build', 'img' => $str($c['img'] ?? '') ?: 'star'];
      if ($o['mode'] === 'group') {
        $t = $c['total'] ?? 0; $g = $c['groups'] ?? 0;
        if (!is_int($t) || !is_int($g) || $g < 2 || $g > 4 || $t < $g || $t > 24 || $t % $g) return null;
        $o += ['total' => $t, 'groups' => $g];
      } else {
        $a = $c['a'] ?? null; $b = $c['b'] ?? null; $op = $c['op'] ?? '';
        if (!is_int($a) || !is_int($b) || $a < 0 || $b < 0 || $a > 20 || $b > 20 || !in_array($op, ['+', '-', '×', '÷'], true)) return null;
        if (($op === '-' && $b > $a) || ($op === '÷' && (!$b || $a % $b))) return null;
        $o += ['a' => $a, 'op' => $op, 'b' => $b];
      }
      break;
    default: return null;
  }
  foreach (['hint', 'audio'] as $k) if ($str($c[$k] ?? '') !== '') $o[$k] = $str($c[$k]);
  return $o;
}
function mixed_order($v) { // embaralha sem devolver já na ordem certa
  if (count(array_unique($v)) < 2) return $v;
  $o = $v;
  do shuffle($o); while ($o === $v);
  return $o;
}
// o que o aparelho recebe (sem o índice da resposta certa)
function exerciseView($type, $c) {
  $v = isset($c['audio']) ? ['audio' => $c['audio']] : [];
  switch ($type) {
    case 'quiz': return $v + ['q' => $c['q'], 'options' => $c['options']];
    case 'gap': return $v + ['text' => $c['text'], 'options' => $c['options']];
    case 'listen': return $v + ['say' => $c['say'], 'options' => $c['options']];
    case 'sentence': return $v + ['pt' => $c['pt'], 'say' => implode(' ', $c['words']), 'n' => count($c['words']), 'pieces' => mixed_order(array_merge($c['words'], $c['extra'] ?? []))];
    case 'spell': return $v + ['img' => $c['img'], 'n' => mb_strlen($c['word']), 'pieces' => mixed_order(mb_str_split($c['word']))];
    case 'match': return $v + ['words' => array_column($c['pairs'], 0), 'imgs' => mixed_order(array_column($c['pairs'], 1))];
    case 'memory':
      $cards = [];
      foreach ($c['pairs'] as $i => [$w, $img]) { $cards[] = ['p' => $i, 'word' => $w]; $cards[] = ['p' => $i, 'img' => $img]; }
      shuffle($cards); return $v + ['cards' => $cards];
    case 'math':
      if ($c['mode'] === 'group') return $v + ['mode' => 'group', 'total' => $c['total'], 'groups' => $c['groups'], 'img' => $c['img']];
      $r = mathResult($c);
      $pieces = array_map('strval', [$c['a'], $c['op'], $c['b'], '=', $r, $r + 1]);
      shuffle($pieces);
      return $v + ['mode' => 'build', 'a' => $c['a'], 'b' => $c['b'], 'op' => $c['op'], 'img' => $c['img'], 'pieces' => $pieces];
  }
  return $v;
}
// confere a resposta: [acertou, posições erradas, dica]
function checkExercise($type, $c, $ans) {
  $wrongAt = function ($want) use ($ans) {
    $got = is_array($ans) ? array_values($ans) : []; $w = [];
    foreach ($got as $i => $x) if (!array_key_exists($i, $want) || $x !== $want[$i]) $w[] = $i;
    return [count($got) === count($want) && !$w, $w];
  };
  $hint = $c['hint'] ?? null;
  switch ($type) {
    case 'quiz': case 'gap': case 'listen':
      $ok = $ans === $c['answer'];
      return [$ok, $ok ? [] : [$ans], $hint ?? 'A resposta começa com "' . mb_substr($c['options'][$c['answer']], 0, 1) . '".'];
    case 'sentence': return [...$wrongAt($c['words']), $hint ?? 'A frase começa com "' . $c['words'][0] . '".'];
    case 'spell': return [...$wrongAt(mb_str_split($c['word'])), $hint ?? 'A palavra começa com "' . mb_substr($c['word'], 0, 1) . '".'];
    case 'match': return [...$wrongAt(array_column($c['pairs'], 1)), $hint ?? 'Toque no som de cada palavra e procure o desenho.'];
    case 'memory':
      $got = is_array($ans) ? $ans : []; sort($got);
      return [$got === array_keys($c['pairs']), [], $hint ?? 'Vire duas cartas com calma.'];
    case 'math':
      if ($c['mode'] === 'group') {
        $each = intdiv($c['total'], $c['groups']);
        return [...$wrongAt(array_fill(0, $c['groups'], $each)), $hint ?? 'Coloque um de cada vez em cada grupo, até acabar.'];
      }
      $r = mathResult($c);
      $want = array_map('strval', [$c['a'], $c['op'], $c['b'], '=', $r]);
      if (in_array($c['op'], ['+', '×'], true) && is_array($ans) && ($ans[0] ?? null) === $want[2] && ($ans[2] ?? null) === $want[0])
        [$want[0], $want[2]] = [$want[2], $want[0]];
      return [...$wrongAt($want), $hint ?? 'Comece pelo número ' . $c['a'] . '.'];
  }
  return [false, [], null];
}

// Migração 8: exercícios em formato de minijogo. Cada etapa da trilha passa a ter 8 (5 jogos + 3 perguntas).
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 8) {
  $db->exec('BEGIN IMMEDIATE');
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 8) {
    $db->exec("ALTER TABLE activities ADD COLUMN lesson INT");
    $db->exec("ALTER TABLE activities ADD COLUMN pos INT DEFAULT 9");
    $up = $db->prepare("UPDATE activities SET lesson=?,pos=? WHERE id=?"); $n = [];
    foreach ($db->query("SELECT id,subject FROM activities ORDER BY id")->fetchAll() as $r) {
      $k = $n[$r['subject']] = ($n[$r['subject']] ?? -1) + 1;
      $up->execute([intdiv($k, 3), 6 + $k % 3, $r['id']]);
    }
    $S_ = fn($pt, $en, $extra = '') => ['sentence', 'Montar frase', ['pt' => $pt, 'words' => explode(' ', $en), 'extra' => $extra ? explode(' ', $extra) : []]];
    $pairs = fn($s) => array_map(fn($p) => explode(':', $p), explode(' ', $s));
    $M = fn($s) => ['match', 'Ligar palavra e desenho', ['pairs' => $pairs($s)]];
    $Me = fn($s) => ['memory', 'Jogo da memória', ['pairs' => $pairs($s)]];
    $G = fn($t, $o, $a) => ['gap', 'Completar', ['text' => $t, 'options' => $o, 'answer' => $a]];
    $W = fn($w) => ['spell', 'Montar palavra', ['img' => $w, 'word' => $w]];
    $L = fn($say, $o, $a) => ['listen', 'Ouvir e escolher', ['say' => $say, 'options' => $o, 'answer' => $a]];
    $B = fn($a, $op, $b, $img) => ['math', 'Montar a conta', ['mode' => 'build', 'a' => $a, 'op' => $op, 'b' => $b, 'img' => $img]];
    $A = fn($t, $g, $img) => ['math', 'Agrupar', ['mode' => 'group', 'total' => $t, 'groups' => $g, 'img' => $img]];
    $games = [
      'Inglês' => [
        [$M('cat:cat dog:dog fish:fish'), $S_('Eu sou feliz.', 'I am happy'), $W('cat'), $L('dog', ['cat', 'dog', 'bird'], 1), $Me('sun:sun moon:moon')],
        [$S_('Ele é meu cachorro.', 'He is my dog'), $L('five', ['4', '5', '6'], 1), $G('Good ___! (de manhã)', ['night', 'morning'], 1), $W('sun'), $Me('ball:ball car:car tree:tree')],
        [$M('apple:apple banana:banana book:book'), $S_('Eu tenho um livro.', 'I have a book'), $W('apple'), $L('banana', ['apple', 'banana', 'orange'], 1), $G('This ___ my mother.', ['is', 'are'], 0)],
        [$S_('Ela é minha amiga.', 'She is my friend', 'He'), $G('___ is a girl.', ['He', 'She', 'It'], 1), $Me('house:house star:star hand:hand book:book'), $W('house'), $L('Monday', ['Sunday', 'Monday', 'Friday'], 1)],
        [$S_('Eu gosto do meu gato.', 'I like my cat', 'dog is'), $M('hand:hand eye:eye foot:foot'), $W('hand'), $L('foot', ['hand', 'eye', 'foot'], 2), $G('___ you very much!', ['Thank', 'Sorry', 'Please'], 0)],
      ],
      'Matemática' => [
        [$B(3, '+', 2, 'apple'), $A(6, 2, 'ball'), $G('4 + ___ = 6', ['1', '2', '3'], 1), $B(5, '-', 2, 'star'), $L('seven', ['6', '7', '8'], 1)],
        [$G('2, 4, 6, ___', ['7', '8', '9'], 1), $B(4, '+', 4, 'book'), $A(8, 2, 'apple'), $G('10 − ___ = 7', ['2', '3', '4'], 1), $B(9, '-', 4, 'ball')],
        [$B(12, '+', 5, 'star'), $G('20 + ___ = 30', ['5', '10', '20'], 1), $B(15, '-', 6, 'fish'), $A(10, 2, 'fish'), $G('6 + 6 = ___', ['10', '12', '14'], 1)],
        [$A(12, 3, 'star'), $B(3, '×', 4, 'apple'), $A(12, 4, 'ball'), $B(12, '÷', 3, 'banana'), $G('5 × ___ = 20', ['3', '4', '5'], 1)],
        [$A(16, 4, 'balloon'), $B(2, '×', 6, 'sun'), $G('Metade de 10 é ___', ['4', '5', '6'], 1), $B(18, '÷', 2, 'tree'), $G('1 hora = ___ minutos', ['30', '60', '100'], 1)],
      ],
    ];
    $tg = $db->prepare("SELECT tags FROM activities WHERE subject=? AND lesson=? AND pos=?");
    $ins = $db->prepare("INSERT INTO activities(subject,theme,title,type,format,q,options,answer,content,tags,lesson,pos) VALUES(?,?,?,?,?,'','[]',0,?,?,?,?)");
    foreach ($games as $subject => $lessons) foreach ($lessons as $l => $items) foreach ($items as $p => [$type, $title, $content]) {
      $tg->execute([$subject, $l, 6 + $p % 3]);
      $ins->execute([$subject, $subject, $title, $type, $type, json_encode(cleanContent($type, $content), JSON_UNESCAPED_UNICODE), (string) $tg->fetchColumn(), $l, $p + 1]);
    }
    $db->exec('PRAGMA user_version = 8');
  }
  $db->exec('COMMIT');
}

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

// ===== Torre (opcional). Estado em users.tower: andares, andares prontos para colocar, recorde e queda pendente.
// Só está em jogo o que a própria Torre vai pagar: nada da carteira, da trilha ou do Ateliê se perde numa queda.
const TOWER_MAX = 10;       // andares por torre
const TOWER_SAVE_COST = 10; // cristais para segurar a torre (1 vez por torre e 1 vez a cada 7 dias)
function towerPot($n) { return $n * ($n + 3); }                              // prêmio de uma torre com n andares
function towerRisk($n) { return min(50, $n * 10); }                          // chance (%) de cair ao colocar o próximo
function towerFall($n) { return $n ? max(1, intdiv(towerPot($n), 2)) : 0; }  // prêmio menor se cair
function towerLoad($uid) {
  $t = json_decode((string) q("SELECT tower FROM users WHERE id=?", [$uid])->fetchColumn(), true) ?: [];
  return $t + ['floors' => 0, 'ready' => 0, 'record' => 0, 'goal_day' => null, 'pending' => false, 'saved' => false, 'save_day' => null];
}
function towerStore($uid, $t) { q("UPDATE users SET tower=? WHERE id=?", [json_encode($t), $uid]); }
// meta do dia concluída = um andar pronto. Ele fica guardado, sem prazo.
function towerSync($uid) {
  global $today;
  $t = towerLoad($uid);
  if ($t['goal_day'] === $today) return;
  $set = json_decode((string) q("SELECT settings FROM users WHERE id=?", [$uid])->fetchColumn(), true) ?: [];
  $goal = ['short' => 3, 'medium' => 6, 'long' => 10][$set['sessionLength'] ?? 'medium'] ?? 6;
  if ((int) q("SELECT COUNT(*) FROM done WHERE user_id=? AND day=?", [$uid, $today])->fetchColumn() < $goal) return;
  $t['goal_day'] = $today; $t['ready']++;
  towerStore($uid, $t);
}
function towerView($uid) {
  $t = towerLoad($uid); $n = $t['floors'];
  $week = !$t['save_day'] || $t['save_day'] <= date('Y-m-d', strtotime('-7 days'));
  return ['floors' => $n, 'ready' => $t['ready'], 'record' => $t['record'], 'pending' => $t['pending'], 'max' => TOWER_MAX,
    'pot' => towerPot($n), 'next' => towerPot(min(TOWER_MAX, $n + 1)), 'risk' => towerRisk($n), 'fall' => towerFall($n),
    'cost' => TOWER_SAVE_COST, 'can_save' => !$t['saved'] && $week];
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
if ($a === 'meta') out(['interests' => $INTERESTS, 'googleClientId' => $GCID]);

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
  $lesson = max(0, min(99, (int) ($in['lesson'] ?? 0))); $pos = max(1, min(99, (int) ($in['pos'] ?? 9)));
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
  if (!is_string($m) || !in_array($m, $t, true)) $m = count($t) === 1 ? $t[0] : null;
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
  q("UPDATE users SET settings=? WHERE id=?", [json_encode($cur), $uid]); out(['ok' => 1]);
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
  $LES = ['Matemática' => ['Operações do dia a dia', 'Padrões e compras', 'Contas maiores', 'Multiplicar e repartir', 'Formas, tempo e frações'], 'Inglês' => ['Primeiras palavras', 'Frases e números', 'Família, frutas e escola', 'Dias e pronomes', 'Conversas e corpo']];
  foreach (q("SELECT id,subject,title,type,content,tags,lesson,pos FROM activities WHERE active=1 ORDER BY lesson,pos,id")->fetchAll() as $r) {
    $c = json_decode($r['content'] ?? 'null', true);
    if (!is_array($c)) continue;
    $r['lesson'] = (int) $r['lesson']; $r['pos'] = (int) $r['pos']; $r['ltitle'] = $LES[$r['subject']][$r['lesson']] ?? 'Lição';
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
    $r['crystals'] = 2; $r['xp'] = 10;
    q("INSERT INTO done VALUES(?,?,?)", [$uid, $act['id'], $today]);
    q("UPDATE users SET crystals=crystals+2,xp=xp+10,streak=?,last_day=? WHERE id=?", [$streak, $today, $uid]);
  } elseif ($ok) {
    // revisão (etapa já concluída antes): +1 cristal por acerto, sem XP
    $r['crystals'] = 1;
    q("UPDATE users SET crystals=crystals+1 WHERE id=?", [$uid]);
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
  $pay = 0; $result = '';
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
    $pay = towerFall($n); $reset(); $result = 'fell';
  }
  if ($pay) q("UPDATE users SET crystals=crystals+? WHERE id=?", [$pay, $uid]);
  towerStore($uid, $t);
  $db->exec('COMMIT');
  out(['ok' => 1, 'result' => $result, 'pay' => $pay]);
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