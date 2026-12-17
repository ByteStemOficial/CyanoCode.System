<?php
defined('CYANO') or exit; // não pode ser aberto direto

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
