<?php
// Cyancube – gera os ícones do app (PNG) com o mascote. Uso: icon.php?s=192 (tamanho) &m=1 (maskable, com margem extra)
$s = max(48, min(1024, (int) ($_GET['s'] ?? 192)));
$m = !empty($_GET['m']);
header('Cache-Control: public, max-age=31536000, immutable');

if (!function_exists('imagecreatetruecolor')) { // sem GD: devolve o mesmo desenho em SVG
  header('Content-Type: image/svg+xml');
  echo '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#dff3f5"/><rect x="31" y="31" width="44" height="44" rx="13" fill="#00828f"/><rect x="25" y="25" width="44" height="44" rx="13" fill="#00b8c8"/><ellipse cx="38" cy="45" rx="2.4" ry="3.2" fill="#0f2a3a"/><ellipse cx="56" cy="45" rx="2.4" ry="3.2" fill="#0f2a3a"/><path d="M38 54Q47 61 56 54" fill="none" stroke="#0f2a3a" stroke-width="2.6" stroke-linecap="round"/></svg>';
  exit;
}

$k = 2; // desenha em dobro e reduz, para as bordas ficarem suaves
$W = $s * $k;
$im = imagecreatetruecolor($W, $W);
imageantialias($im, true);
$c = fn($h) => imagecolorallocate($im, hexdec(substr($h, 0, 2)), hexdec(substr($h, 2, 2)), hexdec(substr($h, 4, 2)));
function rr($im, $x1, $y1, $x2, $y2, $r, $col) {
  imagefilledrectangle($im, $x1 + $r, $y1, $x2 - $r, $y2, $col);
  imagefilledrectangle($im, $x1, $y1 + $r, $x2, $y2 - $r, $col);
  foreach ([[$x1 + $r, $y1 + $r], [$x2 - $r, $y1 + $r], [$x1 + $r, $y2 - $r], [$x2 - $r, $y2 - $r]] as [$cx, $cy])
    imagefilledellipse($im, $cx, $cy, $r * 2, $r * 2, $col);
}
imagefilledrectangle($im, 0, 0, $W, $W, $c('dff3f5'));

$size = $W * ($m ? 0.40 : 0.52); // tamanho do cubo (maskable: dentro da área segura)
$off = $size * 0.12;             // deslocamento da sombra
$x = ($W - $size - $off) / 2;
$y = ($W - $size - $off) / 2;
$r = $size * 0.29;
rr($im, (int) ($x + $off), (int) ($y + $off), (int) ($x + $off + $size), (int) ($y + $off + $size), (int) $r, $c('00828f'));
rr($im, (int) $x, (int) $y, (int) ($x + $size), (int) ($y + $size), (int) $r, $c('00b8c8'));

$ink = $c('0f2a3a');
$ex = $size * 0.26; $ey = $size * 0.40;
imagefilledellipse($im, (int) ($x + $size / 2 - $ex), (int) ($y + $ey), (int) ($size * 0.09), (int) ($size * 0.12), $ink);
imagefilledellipse($im, (int) ($x + $size / 2 + $ex), (int) ($y + $ey), (int) ($size * 0.09), (int) ($size * 0.12), $ink);
imagesetthickness($im, max(2, (int) ($size * 0.07)));
imagearc($im, (int) ($x + $size / 2), (int) ($y + $size * 0.56), (int) ($size * 0.42), (int) ($size * 0.30), 20, 160, $ink);

$out = imagecreatetruecolor($s, $s);
imagecopyresampled($out, $im, 0, 0, 0, 0, $s, $s, $W, $W);
header('Content-Type: image/png');
imagepng($out);
