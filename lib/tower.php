<?php
defined('CYANO') or exit; // não pode ser aberto direto

// ===== Torre (opcional). Estado em users.tower: andares, andares prontos para colocar, recorde e queda pendente.
// Só está em jogo o que a própria Torre vai pagar: nada da carteira, da trilha ou do Ateliê se perde numa queda.
const TOWER_MAX = 10;        // andares por torre
const TOWER_SAVE_COST = 10;  // cristais para proteger a torre (vale por 1 dia perdido)
const TOWER_BASE = 2;        // cristais do 1º andar (antes de multiplicar)
const TOWER_K = 0.25;        // quanto o prêmio cresce a cada andar
const TOWER_MILESTONE = 5;   // de 5 em 5 andares há um marco de bloco

// Prêmio de uma torre com n andares: BASE × n × (1 + K × n)  →  1:3  2:6  3:11  4:16  5:23  6:30  7:39  8:48  9:59  10:70
function towerPot($n) { return $n ? max(1, (int) round(TOWER_BASE * $n * (1 + TOWER_K * $n))) : 0; }
function towerFall($n) { return $n ? max(1, intdiv(towerPot($n), 2)) : 0; }  // prêmio menor se cair (metade)
// Marco: se a torre cair já tendo passado de 5 andares, o jogador também recebe 1 bloco aleatório.
function towerBlock($uid) {
  $b = q("SELECT id,name,color,tex,cat FROM blocks ORDER BY RANDOM() LIMIT 1")->fetch();
  if (!$b) return null;
  q("INSERT INTO inv VALUES(?,?,1) ON CONFLICT(user_id,block_id) DO UPDATE SET qty=qty+1", [$uid, $b['id']]);
  return $b;
}
function towerLoad($uid) {
  $t = json_decode((string) q("SELECT tower FROM users WHERE id=?", [$uid])->fetchColumn(), true) ?: [];
  return $t + ['floors' => 0, 'record' => 0, 'goal_day' => null, 'pending' => false, 'shield' => false, 'shield_used' => null, 'safe' => null];
}
function towerStore($uid, $t) { q("UPDATE users SET tower=? WHERE id=?", [json_encode($t), $uid]); }

// Sequência perdida = um dia inteiro sem atividade nova. Deve rodar ANTES de atualizar users.last_day.
// "safe" guarda até quando a falta já foi resolvida, para a mesma falta não derrubar a torre duas vezes.
function towerCheck($uid) {
  $t = towerLoad($uid);
  if (!$t['floors'] || $t['pending']) return;
  $yesterday = date('Y-m-d', strtotime('-1 day'));
  $last = max((string) q("SELECT last_day FROM users WHERE id=?", [$uid])->fetchColumn(), (string) $t['safe']);
  if ($last === '' || $last >= $yesterday) return;
  if ($t['shield']) { $t['shield'] = false; $t['shield_used'] = date('Y-m-d'); $t['safe'] = $yesterday; } // a proteção segura sozinha
  else $t['pending'] = true; // a torre fica pendendo até a pessoa escolher
  towerStore($uid, $t);
}
// meta do dia concluída = um andar novo, colocado na hora
function towerSync($uid) {
  global $today;
  towerCheck($uid);
  $t = towerLoad($uid);
  if ($t['pending']) return;
  // andares que estavam guardados na versão anterior entram na torre
  if (!empty($t['ready'])) {
    $t['floors'] = min(TOWER_MAX, $t['floors'] + (int) $t['ready']);
    $t['record'] = max($t['record'], $t['floors']);
    $t['ready'] = 0;
    towerStore($uid, $t);
  }
  if ($t['goal_day'] === $today || $t['floors'] >= TOWER_MAX) return;
  $set = json_decode((string) q("SELECT settings FROM users WHERE id=?", [$uid])->fetchColumn(), true) ?: [];
  $goal = ['short' => 3, 'medium' => 6, 'long' => 10][$set['sessionLength'] ?? 'medium'] ?? 6;
  if ((int) q("SELECT COUNT(*) FROM done WHERE user_id=? AND day=?", [$uid, $today])->fetchColumn() < $goal) return;
  $t['goal_day'] = $today; $t['floors']++;
  $t['record'] = max($t['record'], $t['floors']);
  towerStore($uid, $t);
}
function towerView($uid) {
  $t = towerLoad($uid); $n = $t['floors'];
  return ['floors' => $n, 'record' => $t['record'], 'pending' => $t['pending'], 'max' => TOWER_MAX,
    'pot' => towerPot($n), 'fall' => towerFall($n), 'milestone' => TOWER_MILESTONE,
    'shield' => $t['shield'], 'shield_used' => $t['shield_used'], 'cost' => TOWER_SAVE_COST];
}
