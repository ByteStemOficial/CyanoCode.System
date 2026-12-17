<?php
defined('CYANO') or exit; // não pode ser aberto direto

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

// Migração 9: índices para as consultas feitas em toda tela.
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 9) {
  $db->exec('CREATE INDEX IF NOT EXISTS done_day ON done(user_id, day)');
  $db->exec('CREATE INDEX IF NOT EXISTS activities_order ON activities(active, lesson, pos)');
  $db->exec('PRAGMA user_version = 9');
}
