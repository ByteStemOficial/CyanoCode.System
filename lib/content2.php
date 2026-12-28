<?php
defined('CYANO') or exit; // não pode ser aberto direto

// Migração 11: atividades de desenho (traçar) e de música (repetir ritmo) nas três matérias,
// para as preferências "Desenho" e "Música" terem o que mostrar em cada etapa.
$db->exec('BEGIN IMMEDIATE');
if ((int) $db->query('PRAGMA user_version')->fetchColumn() < 11) {
  $D = fn($text, $shape) => ['draw', 'Desenhar', ['text' => $text, 'shape' => $shape]];
  $R = fn($text, $pattern) => ['rhythm', 'Repetir o ritmo', ['text' => $text, 'pattern' => $pattern, 'lang' => 'pt-BR']];
  $plan = [
    'Matemática' => [
      [$D('3 + 4 = 7. Desenhe o 7.', '7'), $R('Toque 3 batidas.', [0, 0, 0])],
      [$D('2, 4, 6... Desenhe o 2, o primeiro da fila.', '2'), $R('Um padrão que se repete.', [0, 1, 0, 1])],
      [$D('Desenhe o número 4.', '4'), $R('Dois graves e dois agudos.', [0, 0, 1, 1])],
      [$D('Um quadrado tem 4 lados iguais. Desenhe.', 'square'), $R('3 grupos de 2 batidas.', [0, 1, 0, 1, 0, 1])],
      [$D('Um triângulo tem 3 lados. Desenhe.', 'triangle'), $R('Reparta: metade grave, metade aguda.', [0, 0, 0, 1, 1, 1])],
      [$D('1 dezena. Desenhe o 1.', '1'), $R('Conte as batidas.', [1, 0, 0, 1, 0])],
      [$D('Um círculo pode ser dividido ao meio. Desenhe.', 'circle'), $R('O dobro: cada batida duas vezes.', [0, 0, 1, 1])],
      [$D('O relógio é redondo. Desenhe um círculo.', 'circle'), $R('Tic-tac do relógio.', [1, 0, 1, 0])],
    ],
    'Inglês' => [
      [$D('A is for apple. Desenhe a letra A.', 'A'), $R('Ap-ple: duas batidas.', [1, 0])],
      [$D('Desenhe a letra T, de "two".', 'T'), $R('One, two, three.', [0, 0, 1])],
      [$D('Desenhe a letra L, de "lemon".', 'L'), $R('Ba-na-na: três batidas.', [0, 1, 0])],
      [$D('Sun é sol. Desenhe o sol.', 'sun'), $R('Mon-day: duas batidas.', [1, 0])],
      [$D('Desenhe a letra V, de "very".', 'V'), $R('Hel-lo, my friend.', [0, 1, 0, 1])],
      [$D('House é casa. Desenhe uma casa.', 'house'), $R('Kit-chen, kit-chen.', [1, 0, 1, 0])],
      [$D('Desenhe a letra A, de "apple".', 'A'), $R('Run, jump, run, jump.', [0, 1, 0, 1])],
      [$D('Desenhe a letra T, de "tree".', 'T'), $R('What is your name?', [1, 0, 0, 1])],
    ],
    'Ciências' => [
      [$D('A planta precisa do sol. Desenhe o sol.', 'sun'), $R('Gotas de chuva.', [1, 1, 1, 0])],
      [$D('Desenhe um círculo, como o olho.', 'circle'), $R('O coração bate: tum, tim.', [0, 1, 0, 1])],
      [$D('Desenhe o sol, que ilumina o dia.', 'sun'), $R('Dia e noite.', [1, 0, 1, 0])],
    ],
  ];
  $ins = $db->prepare("INSERT INTO activities(subject,theme,title,type,format,q,options,answer,content,tags,lesson,pos) VALUES(?,?,?,?,?,'','[]',0,?,'',?,?)");
  foreach ($plan as $subject => $lessons) foreach ($lessons as $lesson => $items) foreach ($items as $p => [$type, $title, $content]) {
    $clean = cleanContent($type, $content);
    if ($clean) $ins->execute([$subject, $subject, $title, $type, $type, json_encode($clean, JSON_UNESCAPED_UNICODE), $lesson, 20 + $p]);
  }
  $db->exec('PRAGMA user_version = 11');
}
$db->exec('COMMIT');
