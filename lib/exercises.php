<?php
defined('CYANO') or exit; // não pode ser aberto direto

// ===== Exercícios configurados por dados =====
// Cada atividade é (type, content). Para criar conteúdo novo basta preencher dados (activity_save).
//  learn    {title, text, img?, say?}  (cartão de teoria: ler e tocar em "Entendi")
//  quiz     {q, options[], answer}
//  gap      {text com ___, options[2-3], answer}
//  sentence {pt, words[] na ordem certa, extra[] (só níveis avançados)}
//  match    {pairs: [[palavra, imagem]] 2 a 4}
//  memory   {pairs: [[palavra, imagem]] 2 a 4 → 4 a 8 cartas}
//  spell    {img, word}
//  listen   {say, options[] (palavras ou imagens), answer}
//  draw     {text, shape}  (traçar um número, letra ou forma por cima do guia)
//  rhythm   {text, pattern[] de 0 (grave) e 1 (agudo), 2 a 6 batidas}
//  math     {mode:'build', a, op, b, img}  ou  {mode:'group', total, groups, img}
// Opcionais em todos: hint (dica), audio (arquivo de áudio; sem ele o aparelho lê o texto),
// lang ('pt-BR' ou 'en-US': idioma da voz; padrão en-US).
// "imagem" é o nome de um desenho do app (cat, apple...) ou o caminho de um arquivo.
// formas que o aparelho sabe desenhar como guia (mesma lista de js/methods.js)
const DRAW_SHAPES = ['1','2','4','7','A','L','T','V','triangle','square','circle','house','sun'];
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
    case 'learn':
      $o = ['title' => mb_substr($str($c['title'] ?? ''), 0, 60), 'text' => $str($c['text'] ?? ''), 'img' => $str($c['img'] ?? '')];
      if ($o['title'] === '' || $o['text'] === '') return null;
      if ($str($c['say'] ?? '') !== '') $o['say'] = $str($c['say']);
      break;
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
    case 'draw':
      $o = ['text' => $str($c['text'] ?? ''), 'shape' => $str($c['shape'] ?? '')];
      if ($o['text'] === '' || !in_array($o['shape'], DRAW_SHAPES, true)) return null;
      break;
    case 'rhythm':
      $p = is_array($c['pattern'] ?? null) ? array_values($c['pattern']) : [];
      if (count($p) < 2 || count($p) > 6 || array_filter($p, fn($x) => $x !== 0 && $x !== 1)) return null;
      $o = ['text' => $str($c['text'] ?? '') ?: 'Repita o ritmo.', 'pattern' => $p];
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
  if (in_array($c['lang'] ?? '', ['pt-BR', 'en-US'], true)) $o['lang'] = $c['lang'];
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
  if (isset($c['lang'])) $v['lang'] = $c['lang'];
  switch ($type) {
    case 'learn': return $v + ['title' => $c['title'], 'text' => $c['text'], 'img' => $c['img'] ?? '', 'say' => $c['say'] ?? ''];
    case 'draw': return $v + ['text' => $c['text'], 'shape' => $c['shape']];
    case 'rhythm': return $v + ['text' => $c['text'], 'pattern' => $c['pattern']];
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
    case 'learn': return [$ans === true, [], null];
    // o traço é conferido no aparelho (js/methods.js): o servidor só registra que foi concluído
    case 'draw': return [$ans === true, [], $hint ?? 'Passe o dedo por cima de todo o desenho claro.'];
    case 'rhythm': return [...$wrongAt($c['pattern']), $hint ?? 'Toque em "Ouvir o ritmo" e olhe qual tambor acende.'];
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