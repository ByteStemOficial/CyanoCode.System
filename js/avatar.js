// ===== Personagem do perfil (desenhado em SVG) =====
const SKINS = [
  "#ffe0c4",
  "#f5c6a0",
  "#e0a878",
  "#c2855a",
  "#8d5a3b",
  "#5c3826",
];
const HAIRC = [
  "#1f1a17",
  "#5a3820",
  "#a0622d",
  "#e8c15a",
  "#c9452c",
  "#9aa0a6",
  "#3563d9",
  "#ee7fb2",
];
const EYEC = ["#3b2618", "#7a4a22", "#2f7d4f", "#2f6fc4", "#68757d"];
const LINE =
  'fill="none" stroke="#3a2218" stroke-width="2.5" stroke-linecap="round"';
// cada cabelo: [nome, parte de trás, parte da frente]
const HAIRS = [
  ["Careca", "", ""],
  [
    "Curto",
    "",
    '<path d="M24 46Q22 16 50 16Q78 16 76 46Q70 30 50 30Q30 30 24 46Z"/>',
  ],
  [
    "Franja",
    "",
    '<path d="M23 50Q18 15 50 15Q82 15 77 50L72 36Q56 40 44 30Q38 40 28 38Z"/>',
  ],
  [
    "Longo",
    '<path d="M20 88Q14 14 50 14Q86 14 80 88Z"/>',
    '<path d="M25 44Q28 20 52 21Q72 22 75 44Q60 38 52 27Q44 40 25 44Z"/>',
  ],
  [
    "Cacheado",
    "",
    [
      [27, 42],
      [28, 29],
      [38, 21],
      [50, 18],
      [62, 21],
      [72, 29],
      [73, 42],
      [41, 28],
      [59, 28],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`)
      .join(""),
  ],
  [
    "Coque",
    '<circle cx="50" cy="13" r="11"/>',
    '<path d="M24 47Q21 18 50 18Q79 18 76 47Q68 29 50 29Q32 29 24 47Z"/>',
  ],
  [
    "Moicano",
    "",
    '<path d="M41 32L39 12L47 18L51 6L56 18L63 13L59 32Q50 27 41 32Z"/>',
  ],
];
const EYES = [
  [
    "Redondos",
    (x, c) =>
      `<circle cx="${x}" cy="48" r="5" fill="#fff"/><circle cx="${x}" cy="48" r="3" fill="${c}"/>`,
  ],
  [
    "Grandes",
    (x, c) =>
      `<ellipse cx="${x}" cy="48" rx="6" ry="7" fill="#fff"/><circle cx="${x}" cy="49" r="4.2" fill="${c}"/><circle cx="${x + 1.5}" cy="47" r="1.3" fill="#fff"/>`,
  ],
  ["Pontinhos", (x, c) => `<circle cx="${x}" cy="48" r="3.2" fill="${c}"/>`],
  [
    "Felizes",
    (x, c) =>
      `<path d="M${x - 5} 50Q${x} 42 ${x + 5} 50" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  ],
  [
    "Cílios",
    (x, c) =>
      `<circle cx="${x}" cy="49" r="4" fill="${c}"/><path d="M${x - 6} 46Q${x} 40 ${x + 6} 46M${x - 5} 44l-2-3M${x + 5} 44l2-3" ${LINE}/>`,
  ],
];
const MOUTHS = [
  ["Sorriso", `<path d="M40 66Q50 75 60 66" ${LINE}/>`],
  [
    "Risada",
    '<path d="M39 64H61Q59 77 50 77Q41 77 39 64Z" fill="#7a2230"/><path d="M42 65H58V68H42Z" fill="#fff"/>',
  ],
  ["Neutra", `<path d="M43 69H57" ${LINE}/>`],
  ["Surpresa", '<ellipse cx="50" cy="69" rx="4.5" ry="6" fill="#7a2230"/>'],
  [
    "Língua",
    `<path d="M40 66Q50 73 60 66" ${LINE}/><path d="M48 70Q48 79 54 78Q59 76 57 69Z" fill="#e8687a"/>`,
  ],
];
const NOSES = [
  ["Pequeno", `<path d="M47 58Q50 61 53 58" ${LINE}/>`],
  ["Reto", `<path d="M51 50L47 59H52" ${LINE} stroke-linejoin="round"/>`],
  [
    "Redondo",
    '<ellipse cx="50" cy="57" rx="5" ry="4" fill="rgba(90,30,10,.25)"/>',
  ],
  [
    "Botão",
    '<circle cx="47" cy="58" r="1.6" fill="#3a2218"/><circle cx="53" cy="58" r="1.6" fill="#3a2218"/>',
  ],
];
// parte => [título, opções, é cor?]
const PARTS = {
  skin: ["Cor da pele", SKINS, true],
  hair: ["Cabelo", HAIRS],
  hairColor: ["Cor do cabelo", HAIRC, true],
  eyes: ["Olhos", EYES],
  eyeColor: ["Cor dos olhos", EYEC, true],
  mouth: ["Boca", MOUTHS],
  nose: ["Nariz", NOSES],
};
const AV0 = {
  skin: 1,
  hair: 1,
  hairColor: 1,
  eyes: 0,
  eyeColor: 0,
  mouth: 0,
  nose: 0,
};
function avatarSVG(av) {
  const a = { ...AV0, ...av },
    skin = SKINS[a.skin],
    [, back, front] = HAIRS[a.hair],
    hc = HAIRC[a.hairColor];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#bfe9ee"/>
    <g fill="${hc}">${back}</g>
    <path d="M18 100Q20 80 50 80Q80 80 82 100Z" fill="#00828f"/><rect x="43" y="70" width="14" height="15" rx="6" fill="${skin}"/>
    <circle cx="24" cy="52" r="6" fill="${skin}"/><circle cx="76" cy="52" r="6" fill="${skin}"/>
    <ellipse cx="50" cy="50" rx="27" ry="30" fill="${skin}"/>
    ${EYES[a.eyes][1](39, EYEC[a.eyeColor])}${EYES[a.eyes][1](61, EYEC[a.eyeColor])}
    ${NOSES[a.nose][1]}${MOUTHS[a.mouth][1]}
    <g fill="${hc}">${front}</g></svg>`;
}
const setAv = (k, i) => {
  S.av[k] = i;
  draw();
};
async function saveAvatar() {
  const r = await api("avatar", { avatar: S.av });
  if (r.error) {
    S.err = r.error;
    return draw();
  }
  go("settings");
}
