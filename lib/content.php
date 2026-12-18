<?php
defined('CYANO') or exit; // não pode ser aberto direto

// Migração 10: conserta o vazamento de inglês na matemática, cria cartões de teoria (learn),
// uma segunda unidade em Matemática e Inglês e a matéria Ciências.
//  - lição = número da lição na matéria; unidade = lição ÷ 5 (lições 0 a 4 = unidade 1, 5 a 9 = unidade 2...)
//  - títulos de lições e unidades ficam em api.php (feed)
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 10) {
  $db->exec('BEGIN IMMEDIATE');
  if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 10) {
    // 1) Vazamento: a matemática tinha um "ouvir e escolher" com a palavra "seven" (inglês). Vira uma conta de completar.
    $g = cleanContent('gap', ['text' => '3 + 4 = ___', 'options' => ['6', '7', '8'], 'answer' => 1]);
    $db->prepare("UPDATE activities SET type='gap',format='gap',title='Completar',q='',options=?,answer=1,content=? WHERE subject='Matemática' AND type='listen'")
      ->execute([json_encode($g['options'], JSON_UNESCAPED_UNICODE), json_encode($g, JSON_UNESCAPED_UNICODE)]);

    // 2) Conteúdo novo
    $pairs = fn($s) => array_map(fn($p) => explode(':', $p), explode(' ', $s));
    $LN = fn($t, $x, $img = '', $say = '') => ['learn', 'Aprender', ['title' => $t, 'text' => $x, 'img' => $img] + ($say !== '' ? ['say' => $say, 'lang' => 'en-US'] : [])];
    $Q = fn($q, $o, $a) => ['quiz', 'Pergunta', ['q' => $q, 'options' => $o, 'answer' => $a]];
    $G = fn($t, $o, $a) => ['gap', 'Completar', ['text' => $t, 'options' => $o, 'answer' => $a]];
    $S_ = fn($pt, $en, $extra = '') => ['sentence', 'Montar frase', ['pt' => $pt, 'words' => explode(' ', $en), 'extra' => $extra ? explode(' ', $extra) : []]];
    $M = fn($s) => ['match', 'Ligar palavra e desenho', ['pairs' => $pairs($s)]];
    $Me = fn($s) => ['memory', 'Jogo da memória', ['pairs' => $pairs($s)]];
    $W = fn($w) => ['spell', 'Montar palavra', ['img' => $w, 'word' => $w]];
    $L = fn($say, $o, $a) => ['listen', 'Ouvir e escolher', ['say' => $say, 'options' => $o, 'answer' => $a]];
    $B = fn($a, $op, $b, $img) => ['math', 'Montar a conta', ['mode' => 'build', 'a' => $a, 'op' => $op, 'b' => $b, 'img' => $img]];
    $A = fn($t, $g, $img) => ['math', 'Agrupar', ['mode' => 'group', 'total' => $t, 'groups' => $g, 'img' => $img]];
    $pt = fn($list) => array_map(fn($it) => [$it[0], $it[1], $it[2] + ['lang' => 'pt-BR']], $list); // voz em português (Ciências)

    $plan = [
      // cartões de teoria nas lições que já existiam
      ['Matemática', 0, [$LN('Somar e subtrair', 'Somar é juntar. Subtrair é tirar.')]],
      ['Matemática', 1, [$LN('Padrões', 'Um padrão se repete. 2, 4, 6, 8 sobe de 2 em 2.')]],
      ['Matemática', 2, [$LN('Contas maiores', 'Some primeiro as unidades e depois as dezenas.')]],
      ['Matemática', 3, [$LN('Multiplicar', 'Multiplicar é somar grupos iguais: 3 × 4 = 4 + 4 + 4.')]],
      ['Matemática', 4, [$LN('Dividir', 'Dividir é repartir em partes iguais.')]],
      ['Inglês', 0, [$LN('Primeiras palavras', 'Cat é gato. Dog é cachorro. Fish é peixe.', 'cat', 'cat. dog. fish.')]],
      ['Inglês', 1, [$LN('Eu sou, ele é', 'I am quer dizer eu sou. He is quer dizer ele é.', '', 'I am. He is. She is.')]],
      ['Inglês', 2, [$LN('Frutas e escola', 'Apple é maçã. Banana é banana. Book é livro.', 'apple', 'apple. banana. book.')]],
      ['Inglês', 3, [$LN('Dias e pronomes', 'She é ela. He é ele. Monday é segunda-feira.', '', 'she. he. Monday.')]],
      ['Inglês', 4, [$LN('Corpo', 'Hand é mão. Eye é olho. Foot é pé.', 'hand', 'hand. eye. foot.')]],

      // Matemática, unidade 2
      ['Matemática', 5, [
        $LN('Dezenas', '10 unidades formam 1 dezena. O número 20 tem 2 dezenas.'),
        $B(10, '+', 7, 'star'), $G('30 + ___ = 50', ['10', '20', '30'], 1),
        $Q('Quantas dezenas tem o número 40?', [2, 3, 4, 5], 2), $B(20, '-', 8, 'apple'),
        $A(20, 4, 'ball'), $G('Antes do 30 vem o ___', ['29', '31', '20'], 0), $Q('Quanto é 15 + 15?', [25, 30, 35, 40], 1),
      ]],
      ['Matemática', 6, [
        $LN('Dobro e metade', 'Dobro é duas vezes o número. Metade é dividir em 2 partes iguais.'),
        $B(6, '×', 2, 'fish'), $B(8, '÷', 2, 'tree'), $G('O dobro de 7 é ___', ['12', '14', '16'], 1),
        $G('A metade de 18 é ___', ['8', '9', '10'], 1), $A(14, 2, 'balloon'), $Q('Qual é o dobro de 12?', [22, 24, 26, 36], 1), $B(5, '×', 2, 'sun'),
      ]],
      ['Matemática', 7, [
        $LN('Tempo e dinheiro', '1 hora tem 60 minutos. Meia hora tem 30 minutos. 1 real tem 100 centavos.'),
        $G('Meia hora = ___ minutos', ['15', '30', '60'], 1), $Q('Quantos centavos tem 1 real?', [10, 50, 100, 1000], 2),
        $Q('Você tem R$ 20 e gasta R$ 8. Quanto sobra?', ['R$ 10', 'R$ 12', 'R$ 14', 'R$ 28'], 1), $B(20, '-', 5, 'banana'),
        $G('2 horas = ___ minutos', ['100', '120', '200'], 1), $A(18, 3, 'star'), $B(4, '×', 5, 'ball'),
      ]],

      // Inglês, unidade 2
      ['Inglês', 5, [
        $LN('Casa', 'House é casa. Room é quarto. Kitchen é cozinha.', 'house', 'house. room. kitchen.'),
        $M('house:house tree:tree sun:sun'), $W('tree'), $L('kitchen', ['room', 'kitchen', 'house'], 1),
        $S_('Eu moro em uma casa.', 'I live in a house', 'car'), $G('I ___ in a house.', ['live', 'lives'], 0),
        $Me('sun:sun moon:moon star:star'), $Q('O que significa "room"?', ['Cozinha', 'Quarto', 'Jardim', 'Porta'], 1),
      ]],
      ['Inglês', 6, [
        $LN('Verbos', 'Run é correr. Jump é pular. Eat é comer. Sleep é dormir.', '', 'run. jump. eat. sleep.'),
        $S_('Eu gosto de correr.', 'I like to run', 'jump'), $G('I ___ an apple. (comer)', ['eat', 'run', 'sleep'], 0),
        $L('jump', ['run', 'jump', 'sit'], 1), $Me('ball:ball book:book car:car'), $Q('O que significa "sleep"?', ['Comer', 'Dormir', 'Correr', 'Pular'], 1),
        $S_('Ela come uma maçã.', 'She eats an apple'), $W('fish'),
      ]],
      ['Inglês', 7, [
        $LN('Perguntas', 'What é o quê. Where é onde. Who é quem.', '', 'what. where. who.'),
        $G('___ is your name?', ['What', 'Where'], 0), $Q('O que significa "Where"?', ['Quem', 'Onde', 'Quando', 'Por quê'], 1),
        $S_('Qual é o seu nome?', 'What is your name', 'my'), $L('hello', ['hello', 'goodbye', 'sorry'], 0),
        $M('cat:cat dog:dog bird:bird'), $G('How ___ you?', ['is', 'are', 'am'], 1), $W('bird'),
      ]],

      // Ciências, unidade 1 (voz em português)
      ['Ciências', 0, $pt([
        $LN('Seres vivos', 'Plantas e animais são seres vivos. Eles nascem, crescem e precisam de água.'),
        $Q('Qual destes é um ser vivo?', ['Pedra', 'Árvore', 'Bola', 'Livro'], 1), $M('gato:cat cachorro:dog peixe:fish'),
        $Me('sol:sun lua:moon estrela:star'), $G('As plantas precisam de água e ___.', ['luz', 'pedra', 'bola'], 0),
        $Q('Qual animal vive na água?', ['Gato', 'Peixe', 'Cachorro', 'Pássaro'], 1),
        $Q('O que as plantas fazem com a luz do sol?', ['Fazem comida', 'Dormem', 'Correm', 'Voam'], 0),
      ])],
      ['Ciências', 1, $pt([
        $LN('Corpo humano', 'Usamos os olhos para ver, as mãos para pegar e os pés para andar.'),
        $M('mão:hand olho:eye pé:foot'), $Q('Com qual parte do corpo nós vemos?', ['Mão', 'Olho', 'Pé', 'Nariz'], 1),
        $G('Andamos com os ___.', ['pés', 'olhos', 'dedos'], 0), $Me('mão:hand olho:eye pé:foot'),
        $Q('Quantas mãos temos?', [1, 2, 3, 4], 1), $G('O coração ___ sangue.', ['bombeia', 'come'], 0),
        $Q('O que usamos para ouvir?', ['Orelhas', 'Joelhos', 'Cotovelos', 'Dentes'], 0),
      ])],
      ['Ciências', 2, $pt([
        $LN('Dia e noite', 'De dia vemos o Sol. De noite vemos a Lua e as estrelas.'),
        $M('sol:sun lua:moon estrela:star'), $Q('O que ilumina o dia?', ['Lua', 'Sol', 'Estrela', 'Nuvem'], 1),
        $G('De noite aparece a ___.', ['lua', 'árvore'], 0), $Q('Quantos planetas giram ao redor do Sol?', [6, 8, 10, 12], 1),
        $G('A chuva cai das ___.', ['nuvens', 'pedras'], 0), $Me('casa:house árvore:tree sol:sun'),
        $Q('O que as árvores nos dão?', ['Sombra e ar limpo', 'Bolhas', 'Neve', 'Barulho'], 0),
      ])],
    ];
    $ins = $db->prepare("INSERT INTO activities(subject,theme,title,type,format,q,options,answer,content,tags,lesson,pos) VALUES(?,?,?,?,?,'','[]',0,?,'',?,?)");
    foreach ($plan as [$subject, $lesson, $items]) foreach ($items as $p => [$type, $title, $content]) {
      $clean = cleanContent($type, $content);
      if (!$clean) continue; // conteúdo inválido nunca entra no banco
      $ins->execute([$subject, $subject, $title, $type, $type, json_encode($clean, JSON_UNESCAPED_UNICODE), $lesson, $p]);
    }
    $db->exec('PRAGMA user_version = 10');
  }
  $db->exec('COMMIT');
}