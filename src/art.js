/* Habitat Pets — parametric pet art.
   Every pet is drawn from its breed, individual coat drift, markings, stage
   and mood, so a Labrador and a Corgi are genuinely different pictures and
   the same pet at newborn / young / adult reads as the same animal grown up.
   Pure SVG, no image assets.

   Construction: a soft-shaded mascot body (seated, paws forward, tail behind)
   carrying a big rounded head with big catching eyes, ears shaped by breed,
   a lighter muzzle, markings clipped to the silhouette, and a neck accessory.
   The head is also drawn on its own for avatars, so a pet's face is identical
   in the list, the top bar, the room and a photograph. */

let UID = 0;
const nid = () => `hp${++UID}`;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/* ---------------------------------------------------------------- colour */

function hexToRgb(h) {
  const s = String(h || '#000000').replace('#', '');
  const v = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [
    parseInt(v.slice(0, 2), 16) || 0,
    parseInt(v.slice(2, 4), 16) || 0,
    parseInt(v.slice(4, 6), 16) || 0,
  ];
}
function rgbToHex(r, g, b) {
  const f = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${f(r)}${f(g)}${f(b)}`;
}
export function mix(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
export function lighten(c, t = 0.2) { return mix(c, '#ffffff', t); }
export function darken(c, t = 0.2) { return mix(c, '#241a12', t); }

/* luminance, so every coat gets an outline that reads against the room */
function luminance(c) {
  const [r, g, b] = hexToRgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
function outlineFor(c) {
  const l = luminance(c);
  if (l < 0.32) return lighten(c, 0.34);
  if (l > 0.74) return darken(c, 0.44);
  return darken(c, 0.3);
}

/* ---------------------------------------------------------------- gradients */

function linGrad(id, stops, { x1 = 0.2, y1 = 0, x2 = 0.8, y2 = 1 } = {}) {
  const s = stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('');
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s}</linearGradient>`;
}

function radGrad(id, stops, { cx = 0.5, cy = 0.5, r = 0.5 } = {}) {
  const s = stops.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('');
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${s}</radialGradient>`;
}

/* ---------------------------------------------------------------- stage */

function stageShape(stageId) {
  if (stageId === 'newborn') return { s: 0.82, head: 1.15, ear: 0.94, legs: 0.9 };
  if (stageId === 'young') return { s: 0.92, head: 1.07, ear: 1, legs: 0.96 };
  return { s: 1, head: 1, ear: 1, legs: 1 };
}

/* ---------------------------------------------------------------- tail */

/* Anchored to the right hip of the seated body, drawn behind it. */
function tailFor(build, coat) {
  const t = build.tail || 'wag';
  const col = coat.shade ? mix(coat.shade, coat.base, 0.45) : darken(coat.base, 0.1);
  const light = lighten(col, 0.28);
  const tip = lighten(coat.belly || col, 0.04);
  const base = 'M126 168';
  const wrap = (inner) => `<g class="tail-wag" style="transform-origin:126px 168px">${inner}</g>`;
  const s = (d, width, colour, op = 1) => `<path d="${d}" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" fill="none" opacity="${op}"/>`;

  if (t === 'fluff') {
    return wrap(`${s(`${base} C 146 172 162 158 160 138`, 16, col)}${s(`${base} C 146 172 162 158 160 138`, 6, light, 0.5)}
      <circle cx="160" cy="136" r="10" fill="${col}"/><circle cx="157" cy="133" r="5" fill="${light}" opacity="0.6"/>`);
  }
  if (t === 'feather') {
    return wrap(`${s(`${base} C 146 170 158 156 156 140`, 10, col)}${s(`${base} C 146 170 158 156 156 140`, 4, light, 0.5)}
      <path d="M150 146 q 12 -6 16 4 q -10 8 -18 2 Z" fill="${tip}" opacity="0.85"/>`);
  }
  if (t === 'ring') {
    return wrap(`${s(`${base} C 146 172 164 160 162 142 C 160 130 146 130 144 140 C 142 150 152 152 158 146`, 8, col)}${s(`${base} C 146 172 164 160 162 142`, 3, light, 0.45)}`);
  }
  if (t === 'whip') {
    return wrap(`${s(`${base} C 142 170 154 158 154 142`, 7, col)}<circle cx="154" cy="141" r="4.4" fill="${col}"/><circle cx="152.6" cy="139.6" r="1.6" fill="${light}" opacity="0.6"/>`);
  }
  if (t === 'curl') {
    return wrap(`${s(`${base} C 142 172 152 158 148 144 C 143 134 133 138 134 147 C 135 157 146 158 148 148`, 9, col)}${s(`${base} C 142 172 152 158 148 144`, 3, light, 0.4)}`);
  }
  return wrap(`${s(`${base} C 144 170 154 158 152 142`, 10, col)}${s(`${base} C 144 170 154 158 152 142`, 3.4, light, 0.45)}<circle cx="152" cy="140" r="5" fill="${tip}" opacity="0.8"/>`);
}

/* ---------------------------------------------------------------- markings */

function headMarkings(marks, coat, clipId) {
  const dark = coat.mark || darken(coat.base, 0.3);
  const light = lighten(coat.belly, 0.18);
  const clip = (inner) => `<g clip-path="url(#${clipId})">${inner}</g>`;
  if (marks === 'mask') {
    return clip(`<path d="M58 80 C60 54 80 44 100 46 C120 44 140 54 142 80
        C132 96 116 98 100 96 C84 98 68 96 58 80 Z" fill="${dark}" opacity="0.78"/>
      <path d="M70 96 q 30 12 60 0" stroke="${dark}" stroke-width="4" fill="none" opacity="0.35"/>`);
  }
  if (marks === 'blaze') {
    return clip(`<path d="M100 40 C108 44 110 58 108 72 L106 92 C104 98 96 98 94 92 L92 72 C90 58 92 44 100 40 Z" fill="${light}" opacity="0.94"/>`);
  }
  if (marks === 'points') {
    return clip(`<path d="M60 62 C68 46 84 40 100 42 C116 40 132 46 140 62 C126 52 110 50 100 52 C90 50 74 52 60 62 Z" fill="${dark}" opacity="0.72"/>
      <ellipse cx="100" cy="98" rx="24" ry="16" fill="${dark}" opacity="0.55"/>`);
  }
  if (marks === 'cap') {
    return clip(`<path d="M60 62 C64 40 84 34 100 34 C116 34 136 40 140 62 C122 52 78 52 60 62 Z" fill="${dark}" opacity="0.82"/>`);
  }
  if (marks === 'spots') {
    const dots = [[72, 58, 6.2], [88, 48, 4.6], [118, 56, 5.6], [130, 70, 4.6], [64, 78, 4.2], [136, 90, 3.6], [86, 62, 3.4], [112, 72, 3.2]];
    return clip(dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${dark}" opacity="0.86"/>`).join(''));
  }
  if (marks === 'stripes') {
    return clip(`<g stroke="${dark}" stroke-width="4.4" stroke-linecap="round" fill="none" opacity="0.62">
      <path d="M94 44 q6 12 5 22"/><path d="M106 44 q-6 12 -5 22"/>
      <path d="M66 66 q8 -6 14 -1"/><path d="M134 66 q-8 -6 -14 -1"/>
      <path d="M62 82 q8 -4 14 1"/><path d="M138 82 q-8 -4 -14 1"/>
    </g>`);
  }
  if (marks === 'freckles') {
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += `<circle cx="${82 + i * 7}" cy="${98 + (i % 2) * 2}" r="1.5" fill="${darken(coat.base, 0.34)}" opacity="0.7"/>`;
    }
    return clip(out);
  }
  if (marks === 'mane') {
    return clip(`<circle cx="100" cy="76" r="46" fill="none" stroke="${lighten(coat.base, 0.28)}" stroke-width="11" opacity="0.72"/>
      <circle cx="100" cy="76" r="40" fill="none" stroke="${darken(coat.base, 0.2)}" stroke-width="2" opacity="0.25"/>`);
  }
  if (marks === 'tufts') {
    return `<g fill="${lighten(coat.base, 0.12)}" stroke="${outlineFor(coat.base)}" stroke-width="1">
      <path d="M88 44 l-5 -15 l11 9 Z"/><path d="M100 42 l0 -16 l7 13 Z"/><path d="M112 45 l6 -14 l3 14 Z"/>
    </g>`;
  }
  if (marks === 'patch') {
    return clip(`<path d="M60 74 C58 52 78 42 96 46 C86 60 80 76 84 94 C70 94 62 86 60 74 Z" fill="${dark}" opacity="0.72"/>`);
  }
  return clip(`<ellipse cx="76" cy="56" rx="20" ry="13" fill="#ffffff" opacity="0.13"/>`);
}

function bodyMarkings(marks, coat, clipId) {
  const dark = coat.mark || darken(coat.base, 0.3);
  const light = lighten(coat.belly, 0.2);
  const clip = (inner) => `<g clip-path="url(#${clipId})">${inner}</g>`;
  if (marks === 'saddle') {
    return clip(`<path d="M58 128 C74 112 126 112 142 128 L142 152 C126 136 74 136 58 152 Z" fill="${dark}" opacity="0.82"/>`);
  }
  if (marks === 'spots') {
    const dots = [[76, 140, 7], [96, 128, 5], [120, 140, 6.5], [108, 158, 5.5], [80, 164, 5], [128, 168, 4], [92, 174, 4.2]];
    return clip(dots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${dark}" opacity="0.8"/>`).join(''));
  }
  if (marks === 'stripes') {
    let out = '';
    for (let i = 0; i < 6; i++) {
      const y = 124 + i * 10;
      out += `<path d="M58 ${y} q 42 ${i % 2 ? -9 : 9} 84 0" stroke="${dark}" stroke-width="5" fill="none" opacity="0.55"/>`;
    }
    return clip(out);
  }
  if (marks === 'patch') {
    return clip(`<path d="M58 128 C72 116 92 118 96 134 C100 152 96 170 92 186 L60 186 Z" fill="${dark}" opacity="0.8"/>`);
  }
  if (marks === 'socks') {
    return clip(`<rect x="58" y="168" width="84" height="24" fill="${light}" opacity="0.92"/>`);
  }
  if (marks === 'cape') {
    return clip(`<path d="M58 124 C76 110 124 110 142 124 L142 164 C124 148 76 148 58 164 Z" fill="${dark}" opacity="0.82"/>`);
  }
  return '';
}

/* ---------------------------------------------------------------- accessories */

function accessorySVG(acc, coat, cx, neckY) {
  if (!acc) return '';
  if (acc === 'bandana') {
    return `<g>
      <path d="M${cx - 28} ${neckY - 6} L${cx + 28} ${neckY - 6} L${cx + 2} ${neckY + 30} Z" fill="#c96b4a" stroke="#a4532f" stroke-width="1.2"/>
      <path d="M${cx - 20} ${neckY} L${cx + 20} ${neckY} L${cx + 3} ${neckY + 21} Z" fill="#f6e7d4" opacity="0.86"/>
      <path d="M${cx - 28} ${neckY - 6} L${cx + 28} ${neckY - 6}" stroke="#a4532f" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M${cx - 20} ${neckY - 3} h40" stroke="#f6e7d4" stroke-width="1.2" opacity="0.4"/>
    </g>`;
  }
  if (acc === 'tag') {
    return `<g>
      <path d="M${cx - 26} ${neckY - 4} Q${cx} ${neckY + 10} ${cx + 26} ${neckY - 4}"
        stroke="#b8892f" stroke-width="4.6" fill="none" stroke-linecap="round"/>
      <circle cx="${cx + 1}" cy="${neckY + 12}" r="5.8" fill="#e8c064" stroke="#a9771f" stroke-width="1.3"/>
      <circle cx="${cx + 1}" cy="${neckY + 12}" r="2.4" fill="#fff3c4" opacity="0.7"/>
      <circle cx="${cx + 1}" cy="${neckY + 12}" r="1.4" fill="#a9771f" opacity="0.5"/>
    </g>`;
  }
  if (acc === 'scarf') {
    return `<g>
      <path d="M${cx - 25} ${neckY - 6} Q${cx} ${neckY + 13} ${cx + 25} ${neckY - 6} Q${cx + 27} ${neckY + 9} ${cx + 16} ${neckY + 14}
        Q${cx} ${neckY + 22} ${cx - 16} ${neckY + 14} Q${cx - 27} ${neckY + 9} ${cx - 25} ${neckY - 6} Z" fill="#8b7bb8" stroke="#6b5b98" stroke-width="1.2"/>
      <path d="M${cx + 13} ${neckY + 10} l 12 24 q 4 8 -2 9 q -7 1 -8 -6 l -6 -24 Z" fill="#7b6ba8" stroke="#6b5b98" stroke-width="1"/>
      <path d="M${cx - 16} ${neckY + 2} q 16 10 32 0" stroke="#a79ad0" stroke-width="1.4" fill="none" opacity="0.5"/>
    </g>`;
  }
  return '';
}

/* ---------------------------------------------------------------- face */

function eyeGroups(coat, kind, mood, sleeping, SID) {
  const dark = darken(coat.base, 0.5);
  const lash = darken(coat.base, 0.62);
  const xs = [86.5, 113.5];
  const y = 77;
  const closed = sleeping || mood === 'sleepy';
  const happy = mood === 'happy';
  if (closed) {
    return xs.map((x) => `<g>
      <path d="M${x - 8} ${y + 1} Q${x} ${y + 7} ${x + 8} ${y + 1}" stroke="${lash}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M${x - 8} ${y + 1} q -2 2 -3 4 M${x + 8} ${y + 1} q 2 2 3 4" stroke="${lash}" stroke-width="1.4" fill="none" stroke-linecap="round" opacity="0.6"/>
    </g>`).join('');
  }
  if (happy) {
    return xs.map((x) => `<g>
      <path d="M${x - 9} ${y + 3} Q${x} ${y - 9} ${x + 9} ${y + 3}" stroke="${lash}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <path d="M${x - 9} ${y + 3} q -2 2 -3 3 M${x + 9} ${y + 3} q 2 2 3 3" stroke="${lash}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="0.65"/>
    </g>`).join('');
  }
  const sad = mood === 'sad';
  const hungry = mood === 'hungry';
  return xs.map((x, i) => {
    const side = i === 0 ? -1 : 1;
    const tilt = sad ? side * 1.6 : hungry ? -side * 0.6 : 0;
    const lidY = sad ? y - 8 : y - 10;
    return `<g>
      <ellipse cx="${x}" cy="${y + 0.6}" rx="10.4" ry="11" fill="#2a1d16" opacity="0.2"/>
      <ellipse cx="${x}" cy="${y}" rx="9.6" ry="10.2" fill="#fffdf6"/>
      <ellipse cx="${x}" cy="${y + 0.6}" rx="8.2" ry="9" fill="url(#${SID}iris)"/>
      <ellipse cx="${x}" cy="${y + 0.6}" rx="8.2" ry="9" fill="none" stroke="${darken(coat.eye, 0.4)}" stroke-width="1" opacity="0.55"/>
      <ellipse cx="${x}" cy="${y + 1.2}" rx="${kind === 'cat' ? 2.8 : 4.6}" ry="${kind === 'cat' ? 6.6 : 5.8}" fill="#1c1411"/>
      <ellipse cx="${x - 3.2}" cy="${y - 3.4}" rx="2.6" ry="3" fill="#ffffff" opacity="0.96"/>
      <circle cx="${x + 3.2}" cy="${y + 4.4}" r="1.4" fill="#ffffff" opacity="0.68"/>
      <path d="M${x - 9.6} ${lidY + 2} Q${x} ${lidY - 4 - tilt} ${x + 9.6} ${lidY + 2 - tilt}"
        stroke="${lash}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.85"/>
      ${sad ? `<path d="M${x - 9} ${y - 14} q 9 ${-3} 18 2" stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.5"/>` : ''}
      ${hungry ? `<path d="M${x - 9} ${y - 15} q 9 -4 18 0" stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.55"/>` : ''}
      <ellipse cx="${x}" cy="${y + 8.4}" rx="7" ry="2.2" fill="#ffffff" opacity="0.28"/>
    </g>`;
  }).join('');
}

function mouthMarkup(coat, mood, sleeping) {
  const line = darken(coat.base, 0.55);
  const m = sleeping ? 'neutral' : mood;
  if (m === 'happy') {
    return `<g>
      <path d="M100 96 Q92 106 84 98" stroke="${line}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M100 96 Q108 106 116 98" stroke="${line}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M89 101 Q100 116 111 101 Q100 105 89 101 Z" fill="#b4575f"/>
      <path d="M95 106 Q100 112 105 106 Q100 104 95 106 Z" fill="#e08c93" opacity="0.9"/>
    </g>`;
  }
  if (m === 'sad') {
    return `<path d="M89 104 Q100 96 111 104" stroke="${line}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  }
  if (m === 'hungry') {
    return `<g>
      <path d="M100 96 v4" stroke="${line}" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M100 100 Q93 106 88 101" stroke="${line}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M100 100 Q107 106 112 101" stroke="${line}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M96 102 q4 9 9 2 q 3 -2 0 -4 Z" fill="#e39297"/>
    </g>`;
  }
  if (m === 'neutral' || m === 'sleepy') {
    return `<path d="M93 101 Q100 105 107 101" stroke="${line}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  }
  return `<g>
    <path d="M100 96 v4" stroke="${line}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M100 100 Q93 107 87 101" stroke="${line}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M100 100 Q107 107 113 101" stroke="${line}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </g>`;
}

function earsMarkup(build, coat, opts, SID) {
  const base = coat.base;
  const earCol = coat.ear || darken(base, 0.1);
  const edge = outlineFor(base);
  const inner = mix(earCol, '#e09a90', 0.42);
  const k = opts.earScale || 1;
  const ear = build.ear || 'pointy';
  const fill = `url(#${SID}earFill)`;

  if (ear === 'floppy') {
    const L = 40 * k;
    return `<g class="ear-flop" style="transform-origin:72px 52px">
        <path d="M74 44 C56 40 46 58 48 78 C50 96 60 ${L + 46} 72 ${L + 46} C84 ${L + 46} 88 82 84 62 C82 52 80 46 74 44 Z"
          fill="${fill}" stroke="${edge}" stroke-width="1.6"/>
        <path d="M72 54 C62 58 58 72 60 86 C62 98 68 104 74 ${L + 36}" stroke="${darken(base, 0.26)}" stroke-width="2" fill="none" opacity="0.45"/>
        <path d="M66 56 C58 64 56 78 58 88" stroke="${lighten(base, 0.4)}" stroke-width="1.6" fill="none" opacity="0.35"/>
      </g>
      <g class="ear-flop" style="transform-origin:128px 52px">
        <path d="M126 44 C144 40 154 58 152 78 C150 96 140 ${L + 46} 128 ${L + 46} C116 ${L + 46} 112 82 116 62 C118 52 120 46 126 44 Z"
          fill="${fill}" stroke="${edge}" stroke-width="1.6"/>
        <path d="M128 54 C138 58 142 72 140 86 C138 98 132 104 126 ${L + 36}" stroke="${darken(base, 0.26)}" stroke-width="2" fill="none" opacity="0.45"/>
        <path d="M134 56 C142 64 144 78 142 88" stroke="${lighten(base, 0.4)}" stroke-width="1.6" fill="none" opacity="0.35"/>
      </g>`;
  }
  if (ear === 'round') {
    return `<ellipse cx="70" cy="52" rx="${16 * k}" ry="${15 * k}" fill="${fill}" stroke="${edge}" stroke-width="1.6"/>
      <ellipse cx="130" cy="52" rx="${16 * k}" ry="${15 * k}" fill="${fill}" stroke="${edge}" stroke-width="1.6"/>
      <ellipse cx="70" cy="53" rx="${10 * k}" ry="${9 * k}" fill="${inner}" opacity="0.82"/>
      <ellipse cx="130" cy="53" rx="${10 * k}" ry="${9 * k}" fill="${inner}" opacity="0.82"/>`;
  }
  if (ear === 'fold') {
    return `<path d="M70 54 q -12 -14 -2 -19 q 12 -4 17 9 q 2 9 -7 12 Z" fill="${fill}" stroke="${edge}" stroke-width="1.6"/>
      <path d="M130 54 q 12 -14 2 -19 q -12 -4 -17 9 q -2 9 7 12 Z" fill="${fill}" stroke="${edge}" stroke-width="1.6"/>
      <path d="M66 45 q 8 1 12 8" stroke="${inner}" stroke-width="2.4" fill="none" opacity="0.7"/>
      <path d="M134 45 q -8 1 -12 8" stroke="${inner}" stroke-width="2.4" fill="none" opacity="0.7"/>`;
  }
  if (ear === 'tufted') {
    const h = 40 * k;
    return `<path d="M76 54 L82 ${54 - h} L99 50 Z" fill="${fill}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M124 54 L118 ${54 - h} L101 50 Z" fill="${fill}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M80 50 L84 ${54 - h * 0.72} L95 50 Z" fill="${inner}" opacity="0.78"/>
      <path d="M120 50 L116 ${54 - h * 0.72} L105 50 Z" fill="${inner}" opacity="0.78"/>
      <path d="M82 ${54 - h} l -4 -8 M75 ${58 - h * 0.8} l -6 -3 M118 ${54 - h} l 4 -8 M125 ${58 - h * 0.8} l 6 -3"
        stroke="${lighten(base, 0.55)}" stroke-width="1.8" stroke-linecap="round" opacity="0.85"/>`;
  }
  const cat = build.face === 'cat';
  if (cat) {
    const h = 34 * k;
    return `<path d="M72 60 C68 42 72 ${30 - h * 0.2} 78 ${26 - h * 0.2} C90 ${32 - h * 0.1} 96 46 96 60 Z"
        fill="${fill}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M128 60 C132 42 128 ${30 - h * 0.2} 122 ${26 - h * 0.2} C110 ${32 - h * 0.1} 104 46 104 60 Z"
        fill="${fill}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M78 56 C75 44 79 36 82 32 C88 37 92 48 92 56 Z" fill="${inner}" opacity="0.78"/>
      <path d="M122 56 C125 44 121 36 118 32 C112 37 108 48 108 56 Z" fill="${inner}" opacity="0.78"/>`;
  }
  /* dog ears: shorter, broader, tipped a little outward */
  const h = 26 * k;
  return `<path d="M82 58 C74 48 68 ${50 - h} 68 ${58 - h} C80 ${54 - h} 92 46 96 58 Z"
      fill="${fill}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M118 58 C126 48 132 ${50 - h} 132 ${58 - h} C120 ${54 - h} 108 46 104 58 Z"
      fill="${fill}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M84 54 C79 48 75 ${56 - h} 75 ${60 - h} C83 ${57 - h} 88 52 91 55 Z" fill="${inner}" opacity="0.8"/>
    <path d="M116 54 C121 48 125 ${56 - h} 125 ${60 - h} C117 ${57 - h} 112 52 109 55 Z" fill="${inner}" opacity="0.8"/>`;
}

/* ---------------------------------------------------------------- the pet */

export function petSVG(breed, opts = {}) {
  if (!breed || !breed.coat || !breed.build) return '';
  const coat = breed.coat;
  const build = breed.build;
  const marks = breed.marks || 'none';
  const face = build.face || 'dog';
  const SID = nid();
  const st = stageShape(opts.stageId || 'adult');
  const sleeping = !!opts.sleeping;
  const mood = sleeping ? 'sleepy' : (opts.mood || opts.expression || 'content');
  const scruffy = clamp01(opts.scruffy || 0);
  const dirt = clamp01(opts.dirt != null ? opts.dirt : 0);
  const acc = opts.accessory || null;
  const size = (st.s || 1) * (Number(build.size) || 1);
  const headScale = st.head || 1;
  const label = String(opts.label || breed.name || 'A pet');
  const safeLabel = label.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const moodName = sleeping ? 'asleep' : mood === 'happy' ? 'bright and happy' : mood === 'sad' ? 'a little sad' : mood === 'hungry' ? 'hungry' : mood === 'sleepy' ? 'sleepy' : 'content';

  const base = coat.base;
  const belly = coat.belly || lighten(base, 0.5);
  const nose = coat.nose || '#3a2a24';
  const edge = outlineFor(base);
  const dark = darken(base, 0.34);
  const whiteHi = lighten(base, 0.34);
  const bodyClip = `${SID}b`;
  const headClip = `${SID}h`;
  const bodyPath = 'M76 118 C66 132 62 156 66 172 Q70 184 88 184 L112 184 Q130 184 134 172 C138 156 134 132 124 118 Q100 108 76 118 Z';
  const fluffy = build.tail === 'fluff' || build.ear === 'floppy' || build.ear === 'tufted' || face === 'cat';

  const scruffTufts = scruffy > 0.32 ? `
    <path d="M66 140 l -7 -4 l 3 7 l -6 2 M134 142 l 7 -4 l -3 7 l 6 2" stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.55"/>
    <path d="M80 122 l -4 -7 l 7 2 M120 122 l 4 -7 l -7 2" stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.4"/>` : '';
  const dirtSpots = dirt > 0.14 ? `
    <ellipse cx="82" cy="152" rx="${6 + dirt * 8}" ry="${4 + dirt * 5}" fill="#8a6a45" opacity="${0.16 + dirt * 0.26}"/>
    <ellipse cx="119" cy="136" rx="${4 + dirt * 6}" ry="${3 + dirt * 4}" fill="#8a6a45" opacity="${0.13 + dirt * 0.22}"/>` : '';

  return `<svg class="pet-svg" viewBox="0 0 200 200" role="img" aria-label="${safeLabel}, ${moodName}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    ${radGrad(`${SID}coat`, [[0, lighten(base, 0.3)], [0.45, base], [1, darken(base, 0.22)]], { cx: 0.36, cy: 0.28, r: 0.85 })}
    ${radGrad(`${SID}head`, [[0, lighten(base, 0.34)], [0.5, base], [1, darken(base, 0.2)]], { cx: 0.34, cy: 0.26, r: 0.86 })}
    ${radGrad(`${SID}earFill`, [[0, lighten(coat.ear || base, 0.22)], [0.6, coat.ear || base], [1, darken(coat.ear || base, 0.24)]], { cx: 0.38, cy: 0.24, r: 0.85 })}
    ${linGrad(`${SID}belly`, [[0, lighten(belly, 0.24)], [1, darken(belly, 0.12)]], { x1: 0.3, y1: 0, x2: 0.7, y2: 1 })}
    ${radGrad(`${SID}muzzle`, [[0, lighten(belly, 0.3)], [0.7, lighten(belly, 0.1)], [1, darken(belly, 0.12)]], { cx: 0.42, cy: 0.3, r: 0.85 })}
    ${radGrad(`${SID}iris`, [[0, lighten(coat.eye, 0.46)], [0.55, coat.eye], [1, darken(coat.eye, 0.28)]], { cx: 0.38, cy: 0.34, r: 0.75 })}
    ${radGrad(`${SID}ground`, [[0, '#3b2a1c', 0.34], [0.6, '#3b2a1c', 0.14], [1, '#3b2a1c', 0]], { cx: 0.5, cy: 0.5, r: 0.5 })}
    <clipPath id="${bodyClip}"><path d="${bodyPath}"/></clipPath>
    <clipPath id="${headClip}"><ellipse cx="100" cy="80" rx="40" ry="36"/></clipPath>
  </defs>

  <ellipse cx="100" cy="187" rx="56" ry="9.5" fill="url(#${SID}ground)"/>
  <ellipse cx="100" cy="185" rx="34" ry="5" fill="#3a2a1a" opacity="0.22"/>

  <g transform="translate(100 186) scale(${size}) translate(-100 -186)">
    ${tailFor(build, coat)}

    <g class="pet-body ${sleeping ? 'is-asleep' : ''}">
      <g class="breathe">
        <!-- rear haunches behind the torso -->
        <ellipse cx="76" cy="164" rx="22" ry="19" fill="${darken(base, 0.08)}" stroke="${edge}" stroke-width="1.1"/>
        <ellipse cx="124" cy="164" rx="22" ry="19" fill="${darken(base, 0.08)}" stroke="${edge}" stroke-width="1.1"/>
        <ellipse cx="74" cy="166" rx="12" ry="8" fill="${whiteHi}" opacity="0.3"/>
        <ellipse cx="126" cy="166" rx="12" ry="8" fill="${whiteHi}" opacity="0.3"/>

        <!-- seated body -->
        <path d="${bodyPath}" fill="url(#${SID}coat)" stroke="${edge}" stroke-width="1.5"/>
        ${bodyMarkings(marks, coat, bodyClip)}
        <g clip-path="url(#${bodyClip})">
          <ellipse cx="72" cy="150" rx="12" ry="34" fill="${whiteHi}" opacity="0.2"/>
          <ellipse cx="132" cy="158" rx="10" ry="28" fill="${dark}" opacity="0.14"/>
          <ellipse cx="100" cy="182" rx="36" ry="12" fill="${dark}" opacity="0.14"/>
        </g>

        <!-- chest bib -->
        <ellipse cx="100" cy="146" rx="21" ry="27" fill="url(#${SID}belly)" opacity="0.96"/>
        <path d="M86 132 q 4 7 7 2 q 3 6 7 1 q 4 5 7 0 q 3 5 7 -2" stroke="${lighten(belly, 0.2)}" stroke-width="2" fill="none" opacity="0.5"/>

        <!-- front legs and paws -->
        <path d="M85 154 Q82 170 84 178 Q87 185 95 184 Q101 183 100 177 L99 155 Z" fill="url(#${SID}coat)" stroke="${edge}" stroke-width="1.2"/>
        <path d="M115 154 Q118 170 116 178 Q113 185 105 184 Q99 183 100 177 L101 155 Z" fill="url(#${SID}coat)" stroke="${edge}" stroke-width="1.2"/>
        <ellipse cx="92" cy="181" rx="9.6" ry="5" fill="${lighten(belly, 0.14)}"/>
        <ellipse cx="108" cy="181" rx="9.6" ry="5" fill="${lighten(belly, 0.14)}"/>
        <path d="M88 181 v 3.4 M92 181 v 3.8 M96 181 v 3.4 M104 181 v 3.4 M108 181 v 3.8 M112 181 v 3.4"
          stroke="${darken(base, 0.26)}" stroke-width="0.9" opacity="0.35" stroke-linecap="round"/>

        ${fluffy ? `<path d="M67 146 q -5 5 -3 11 q 3 -3 5 -8 M133 146 q 5 5 3 11 q -3 -3 -5 -8" stroke="${lighten(base, 0.2)}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.42"/>` : ''}
        ${scruffTufts}
        ${dirtSpots}

        <!-- neck shadow then head -->
        <ellipse cx="100" cy="116" rx="27" ry="10" fill="${dark}" opacity="0.24"/>

        <g transform="translate(100 112) scale(${headScale}) translate(-100 -112)">
          ${earsMarkup(build, coat, { earScale: st.ear }, SID)}

          <!-- skull -->
          <ellipse cx="100" cy="80" rx="40" ry="36" fill="url(#${SID}head)" stroke="${edge}" stroke-width="1.7"/>
          ${face === 'monkey' ? `<ellipse cx="100" cy="84" rx="34" ry="30" fill="${mix(base, belly, 0.55)}" opacity="0.9"/>` : ''}
          ${headMarkings(marks, coat, headClip)}
          <g clip-path="url(#${headClip})">
            <ellipse cx="78" cy="58" rx="17" ry="20" fill="#ffffff" opacity="0.1"/>
            <ellipse cx="100" cy="112" rx="34" ry="14" fill="${dark}" opacity="0.12"/>
          </g>

          <!-- cheek fluff -->
          ${fluffy ? `<path d="M62 82 l -8 3 l 6 4 l -6 4 M138 82 l 8 3 l -6 4 l 6 4" stroke="${lighten(base, 0.22)}" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.5"/>` : ''}

          <!-- muzzle -->
          <ellipse cx="100" cy="95" rx="${face === 'monkey' ? 24 : ({ broad: 23, long: 20, short: 21, flat: 19 }[build.muzzle] || 22)}" ry="${face === 'monkey' ? 15 : ({ broad: 15, long: 17, short: 13, flat: 12 }[build.muzzle] || 15)}" fill="url(#${SID}muzzle)"/>
          <ellipse cx="86" cy="95" rx="11" ry="8" fill="${lighten(belly, 0.24)}" opacity="0.8"/>
          <ellipse cx="114" cy="95" rx="11" ry="8" fill="${lighten(belly, 0.24)}" opacity="0.8"/>
          <!-- nose -->
          <path d="M100 86 Q106 86.5 106 90 Q105 94 100 95 Q95 94 94 90 Q94 86.5 100 86 Z" fill="${nose}" stroke="${darken(nose, 0.24)}" stroke-width="0.9"/>
          <ellipse cx="97.4" cy="89" rx="2" ry="1.2" fill="#ffffff" opacity="0.5"/>
          ${face === 'cat' ? `<g stroke="${darken(base, 0.42)}" stroke-width="1.1" stroke-linecap="round" opacity="0.5">
            <path d="M80 94 L58 88 M80 97 L56 96 M80 100 L58 104"/>
            <path d="M120 94 L142 88 M120 97 L144 96 M120 100 L142 104"/>
          </g>` : ''}

          <!-- mouth -->
          ${mouthMarkup(coat, mood, sleeping)}

          <!-- eyes on top so they always read -->
          <g class="${sleeping ? '' : 'blink'}" style="transform-origin:100px 77px">
            ${eyeGroups(coat, face, mood, sleeping, SID)}
          </g>
          <ellipse cx="86" cy="72" rx="4" ry="2.6" fill="#ffffff" opacity="0.5" transform="rotate(-18 86 72)"/>
          <ellipse cx="114" cy="72" rx="4" ry="2.6" fill="#ffffff" opacity="0.5" transform="rotate(18 114 72)"/>
          ${acc === 'flower' ? `<g transform="translate(128 46) scale(1.1)">
            ${[0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i / 6) * Math.PI * 2;
              const px = Math.cos(a) * 6.4, py = Math.sin(a) * 6.4;
              return `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="5" ry="3.4" fill="#fbf6ec" stroke="#e6dcc9" stroke-width="0.7" transform="rotate(${Math.round((a * 180) / Math.PI)} ${px.toFixed(1)} ${py.toFixed(1)})"/>`;
            }).join('')}
            <circle cx="0" cy="0" r="3.6" fill="#e8b04b"/></g>` : ''}
        </g>

        <!-- neck accessory sits over the chest -->
        ${accessorySVG(acc, coat, 100, 120)}
      </g>
    </g>
  </g>
</svg>`;
}

export function petHeadSVG(breed, opts = {}) {
  if (!breed || !breed.coat || !breed.build) return '';
  const SID = nid();
  const coat = breed.coat;
  const build = breed.build;
  const marks = breed.marks || 'none';
  const face = build.face || 'dog';
  const st = stageShape(opts.stageId || 'adult');
  const sleeping = !!opts.sleeping;
  const mood = sleeping ? 'sleepy' : (opts.mood || 'content');
  const base = coat.base;
  const belly = coat.belly || lighten(base, 0.5);
  const nose = coat.nose || '#3a2a24';
  const edge = outlineFor(base);
  const dark = darken(base, 0.34);
  const fluffy = build.tail === 'fluff' || build.ear === 'floppy' || build.ear === 'tufted' || face === 'cat';
  const acc = opts.accessory || null;

  return `<svg viewBox="36 12 128 128" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      ${radGrad(`${SID}head`, [[0, lighten(base, 0.34)], [0.5, base], [1, darken(base, 0.2)]], { cx: 0.34, cy: 0.26, r: 0.86 })}
      ${radGrad(`${SID}earFill`, [[0, lighten(coat.ear || base, 0.22)], [0.6, coat.ear || base], [1, darken(coat.ear || base, 0.24)]], { cx: 0.38, cy: 0.24, r: 0.85 })}
      ${radGrad(`${SID}muzzle`, [[0, lighten(belly, 0.3)], [0.7, lighten(belly, 0.1)], [1, darken(belly, 0.12)]], { cx: 0.42, cy: 0.3, r: 0.85 })}
      ${radGrad(`${SID}iris`, [[0, lighten(coat.eye, 0.46)], [0.55, coat.eye], [1, darken(coat.eye, 0.28)]], { cx: 0.38, cy: 0.34, r: 0.75 })}
      <clipPath id="${SID}h"><ellipse cx="100" cy="80" rx="40" ry="36"/></clipPath>
    </defs>
    <g transform="translate(100 112) scale(${st.head}) translate(-100 -112)">
      ${earsMarkup(build, coat, { earScale: st.ear * 0.94 }, SID)}
      <ellipse cx="100" cy="80" rx="40" ry="36" fill="url(#${SID}head)" stroke="${edge}" stroke-width="1.7"/>
      ${face === 'monkey' ? `<ellipse cx="100" cy="84" rx="34" ry="30" fill="${mix(base, belly, 0.55)}" opacity="0.9"/>` : ''}
      ${headMarkings(marks, coat, `${SID}h`)}
      <g clip-path="url(#${SID}h)">
        <ellipse cx="78" cy="58" rx="17" ry="20" fill="#ffffff" opacity="0.1"/>
        <ellipse cx="100" cy="112" rx="34" ry="14" fill="${dark}" opacity="0.12"/>
      </g>
      ${fluffy ? `<path d="M62 82 l -8 3 l 6 4 l -6 4 M138 82 l 8 3 l -6 4 l 6 4" stroke="${lighten(base, 0.22)}" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.5"/>` : ''}
      <ellipse cx="100" cy="95" rx="${face === 'monkey' ? 24 : ({ broad: 23, long: 20, short: 21, flat: 19 }[build.muzzle] || 22)}" ry="${face === 'monkey' ? 15 : ({ broad: 15, long: 17, short: 13, flat: 12 }[build.muzzle] || 15)}" fill="url(#${SID}muzzle)"/>
      <ellipse cx="86" cy="95" rx="11" ry="8" fill="${lighten(belly, 0.24)}" opacity="0.8"/>
      <ellipse cx="114" cy="95" rx="11" ry="8" fill="${lighten(belly, 0.24)}" opacity="0.8"/>
      <path d="M100 86 Q106 86.5 106 90 Q105 94 100 95 Q95 94 94 90 Q94 86.5 100 86 Z" fill="${nose}" stroke="${darken(nose, 0.24)}" stroke-width="0.9"/>
      <ellipse cx="97.4" cy="89" rx="2" ry="1.2" fill="#ffffff" opacity="0.5"/>
      ${face === 'cat' ? `<g stroke="${darken(base, 0.42)}" stroke-width="1.1" stroke-linecap="round" opacity="0.5">
        <path d="M80 94 L58 88 M80 97 L56 96 M80 100 L58 104"/>
        <path d="M120 94 L142 88 M120 97 L144 96 M120 100 L142 104"/>
      </g>` : ''}
      ${mouthMarkup(coat, mood, sleeping)}
      <g class="${sleeping ? '' : 'blink'}" style="transform-origin:100px 77px">
        ${eyeGroups(coat, face, mood, sleeping, SID)}
      </g>
      <ellipse cx="86" cy="72" rx="4" ry="2.6" fill="#ffffff" opacity="0.5" transform="rotate(-18 86 72)"/>
      <ellipse cx="114" cy="72" rx="4" ry="2.6" fill="#ffffff" opacity="0.5" transform="rotate(18 114 72)"/>
    </g>
    ${acc === 'flower' ? `<g transform="translate(126 46) scale(1.1)">
      ${[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * 6.4, py = Math.sin(a) * 6.4;
        return `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="5" ry="3.4" fill="#fbf6ec" stroke="#e6dcc9" stroke-width="0.7" transform="rotate(${Math.round((a * 180) / Math.PI)} ${px.toFixed(1)} ${py.toFixed(1)})"/>`;
      }).join('')}
      <circle cx="0" cy="0" r="3.6" fill="#e8b04b"/></g>` : ''}
    ${acc === 'bandana' ? `<path d="M74 108 Q100 120 126 108 L103 138 L97 138 Z" fill="#c96b4a" stroke="#a4532f" stroke-width="1.2"/><path d="M80 111 Q100 119 120 111" stroke="#f6e7d4" stroke-width="2.4" fill="none" opacity="0.8"/>` : ''}
    ${acc === 'scarf' ? `<path d="M74 108 Q100 122 126 108 Q128 118 116 124 Q100 132 84 124 Q72 118 74 108 Z" fill="#8b7bb8" stroke="#6b5b98" stroke-width="1.2"/>` : ''}
    ${acc === 'tag' ? `<path d="M76 109 Q100 122 124 109" stroke="#b8892f" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="100" cy="122" r="5" fill="#e8c064" stroke="#a9771f" stroke-width="1.2"/>` : ''}
  </svg>`;
}

export function breedPortrait(breed, opts = {}) {
  return petSVG(breed, { stageId: opts.stageId || 'adult', mood: opts.mood || 'happy', label: breed.name, ...opts });
}

export function petAppearance(pet) {
  return pet && pet.breed ? pet.breed : null;
}
