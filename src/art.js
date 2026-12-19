/* Habitat Pets — parametric pet art.
   Every pet is drawn from its breed, coat, markings, stage and mood,
   so a Labrador and a Corgi are genuinely different pictures, and the
   same pet at newborn / young / adult reads as the same animal grown up.
   Pure SVG, no image assets. */

let UID = 0;
const nid = () => `hp${++UID}`;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/* shade / tint helpers on hex */
function hexToRgb(h) {
  const s = h.replace('#', '');
  const v = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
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
export function lighten(c, t) { return mix(c, '#ffffff', t); }
export function darken(c, t) { return mix(c, '#241a12', t); }

/* ---------------------------------------------------------------- geometry */

const GEO = {
  ground: 180,
  cx: 100,
  headY: 84,
  headR: 41,
  bodyY: 143,
  bodyRX: 38,
  bodyRY: 33,
};

function stageScale(stageId) {
  if (stageId === 'newborn') return { s: 0.78, head: 1.2, body: 0.9 };
  if (stageId === 'young') return { s: 0.9, head: 1.09, body: 0.96 };
  return { s: 1, head: 1, body: 1 };
}

/* ---------------------------------------------------------------- pieces */

function eye(cx, cy, r, eyeColor, opts = {}) {
  const { style = 'open', kindStyle = 'round' } = opts;
  const iris = eyeColor || '#3d2c1d';
  if (style === 'closed' || style === 'sleepy') {
    const d = style === 'sleepy'
      ? `M ${cx - r} ${cy} Q ${cx} ${cy + r * 0.5} ${cx + r} ${cy}`
      : `M ${cx - r} ${cy} Q ${cx} ${cy + r * 0.62} ${cx + r} ${cy}`;
    return `<path d="${d}" stroke="#2c221a" stroke-width="${r * 0.42}" stroke-linecap="round" fill="none"/>`;
  }
  if (style === 'happy') {
    return `<path d="M ${cx - r} ${cy + r * 0.3} Q ${cx} ${cy - r * 0.85} ${cx + r} ${cy + r * 0.3}" stroke="#2c221a" stroke-width="${r * 0.44}" stroke-linecap="round" fill="none"/>`;
  }
  if (style === 'sad') {
    return `
      <ellipse cx="${cx}" cy="${cy + r * 0.1}" rx="${r * 0.92}" ry="${r * 0.78}" fill="#fdf7ec"/>
      <ellipse cx="${cx}" cy="${cy + r * 0.16}" rx="${r * 0.68}" ry="${r * 0.62}" fill="${iris}"/>
      <ellipse cx="${cx - r * 0.24}" cy="${cy - r * 0.1}" rx="${r * 0.2}" ry="${r * 0.18}" fill="#fff" opacity="0.9"/>
      <path d="M ${cx - r * 0.95} ${cy - r * 0.5} Q ${cx} ${cy - r * 1.15} ${cx + r * 0.95} ${cy - r * 0.42}" stroke="#2c221a" stroke-width="${r * 0.3}" stroke-linecap="round" fill="none"/>`;
  }
  const glint = kindStyle === 'cat'
    ? `<ellipse cx="${cx}" cy="${cy}" rx="${r * 0.42}" ry="${r * 0.62}" fill="#2c221a"/><ellipse cx="${cx - r * 0.16}" cy="${cy - r * 0.22}" rx="${r * 0.17}" ry="${r * 0.2}" fill="#fff"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${r * 0.52}" fill="#2c221a"/><circle cx="${cx - r * 0.18}" cy="${cy - r * 0.22}" r="${r * 0.2}" fill="#fff"/>`;
  return `
    <g class="blink" style="transform-origin:${cx}px ${cy}px">
      <ellipse cx="${cx}" cy="${cy}" rx="${r * 0.92}" ry="${r * 0.95}" fill="#fdf7ec"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${r * 0.86}" ry="${r * 0.89}" fill="${iris}" opacity="0.92"/>
      ${glint}
    </g>`;
}

function nose(cx, cy, w, color) {
  return `<path d="M ${cx - w} ${cy} Q ${cx} ${cy - w * 0.62} ${cx + w} ${cy} Q ${cx} ${cy + w * 0.86} ${cx - w} ${cy} Z" fill="${color}"/>
    <ellipse cx="${cx - w * 0.22}" cy="${cy - w * 0.08}" rx="${w * 0.2}" ry="${w * 0.13}" fill="#fff" opacity="0.28"/>`;
}

function mouth(cx, cy, w, style) {
  const stroke = `stroke="#4a3527" stroke-width="2.1" stroke-linecap="round" fill="none"`;
  if (style === 'open') {
    return `<path d="M ${cx - w} ${cy - 1} Q ${cx - w * 0.5} ${cy + w * 0.75} ${cx} ${cy} Q ${cx + w * 0.5} ${cy + w * 0.75} ${cx + w} ${cy - 1}" ${stroke}/>
      <path d="M ${cx - w * 0.55} ${cy + w * 0.52} Q ${cx} ${cy + w * 1.25} ${cx + w * 0.55} ${cy + w * 0.52} Q ${cx} ${cy + w * 0.2} ${cx - w * 0.55} ${cy + w * 0.52} Z" fill="#a8545a"/>
      <path d="M ${cx - w * 0.32} ${cy + w * 0.74} Q ${cx} ${cy + w * 1.16} ${cx + w * 0.32} ${cy + w * 0.74} Q ${cx} ${cy + w * 0.6} ${cx - w * 0.32} ${cy + w * 0.74} Z" fill="#d98a92"/>`;
  }
  if (style === 'tongue') {
    return `<path d="M ${cx - w} ${cy} Q ${cx} ${cy + w * 0.55} ${cx + w} ${cy}" ${stroke}/>
      <path d="M ${cx - w * 0.3} ${cy + w * 0.28} q ${w * 0.3} ${w * 0.7} ${w * 0.6} 0 q -${w * 0.3} ${w * 0.3} -${w * 0.6} 0 Z" fill="#d9808c"/>`;
  }
  if (style === 'frown') {
    return `<path d="M ${cx - w} ${cy + w * 0.35} Q ${cx} ${cy - w * 0.35} ${cx + w} ${cy + w * 0.35}" ${stroke}/>`;
  }
  if (style === 'smile') {
    return `<path d="M ${cx - w} ${cy - 1} Q ${cx} ${cy + w * 0.8} ${cx + w} ${cy - 1}" ${stroke}/>`;
  }
  return `<path d="M ${cx - w * 0.7} ${cy} L ${cx + w * 0.7} ${cy}" ${stroke}/>`;
}

function whiskers(cx, cy, r, color) {
  const s = `stroke="${color}" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.62"`;
  return `
    <path d="M ${cx - r * 0.5} ${cy - 3} L ${cx - r * 1.75} ${cy - 8}" ${s}/>
    <path d="M ${cx - r * 0.5} ${cy + 1} L ${cx - r * 1.85} ${cy + 1}" ${s}/>
    <path d="M ${cx - r * 0.5} ${cy + 4} L ${cx - r * 1.7} ${cy + 9}" ${s}/>
    <path d="M ${cx + r * 0.5} ${cy - 3} L ${cx + r * 1.75} ${cy - 8}" ${s}/>
    <path d="M ${cx + r * 0.5} ${cy + 1} L ${cx + r * 1.85} ${cy + 1}" ${s}/>
    <path d="M ${cx + r * 0.5} ${cy + 4} L ${cx + r * 1.7} ${cy + 9}" ${s}/>`;
}

/* ---------------------------------------------------------------- ears */

function earsFor(build, coat, headR, stage) {
  const { cx, headY } = GEO;
  const ear = build.ear;
  const base = coat.base, inner = mix(coat.ear || coat.base, '#e7a89c', 0.55);
  const ex = headR * 0.78, ey = headY - headR * 0.36;
  if (ear === 'floppy') {
    const len = headR * 1.02;
    return `
      <g class="ear-flop">
        <path d="M ${cx - ex} ${ey} q -${headR * 0.42} ${len * 0.42} -${headR * 0.2} ${len} q ${headR * 0.44} ${headR * 0.18} ${headR * 0.56} -${len * 0.46} Z" fill="${darken(base, 0.14)}"/>
        <path d="M ${cx - ex + 3} ${ey + 5} q -${headR * 0.26} ${len * 0.32} -${headR * 0.13} ${len * 0.72}" stroke="${mix(base, '#000', 0.18)}" stroke-width="1.6" fill="none" opacity="0.5"/>
      </g>
      <g class="ear-flop">
        <path d="M ${cx + ex} ${ey} q ${headR * 0.42} ${len * 0.42} ${headR * 0.2} ${len} q -${headR * 0.44} ${headR * 0.18} -${headR * 0.56} -${len * 0.46} Z" fill="${darken(base, 0.14)}"/>
        <path d="M ${cx + ex - 3} ${ey + 5} q ${headR * 0.26} ${len * 0.32} ${headR * 0.13} ${len * 0.72}" stroke="${mix(base, '#000', 0.18)}" stroke-width="1.6" fill="none" opacity="0.5"/>
      </g>`;
  }
  if (ear === 'pointy') {
    const h = headR * 0.86, w = headR * 0.44;
    return `
      <path d="M ${cx - ex * 1.02} ${ey + 6} L ${cx - headR * 0.6} ${ey - h} L ${cx - headR * 0.1} ${ey - headR * 0.16} Z" fill="${base}"/>
      <path d="M ${cx + ex * 1.02} ${ey + 6} L ${cx + headR * 0.6} ${ey - h} L ${cx + headR * 0.1} ${ey - headR * 0.16} Z" fill="${base}"/>
      <path d="M ${cx - ex * 0.94} ${ey + 2} L ${cx - headR * 0.58} ${ey - h * 0.74} L ${cx - headR * 0.26} ${ey - headR * 0.12} Z" fill="${inner}" opacity="0.85"/>
      <path d="M ${cx + ex * 0.94} ${ey + 2} L ${cx + headR * 0.58} ${ey - h * 0.74} L ${cx + headR * 0.26} ${ey - headR * 0.12} Z" fill="${inner}" opacity="0.85"/>`;
  }
  if (ear === 'tufted') {
    const h = headR * 0.8;
    return `
      <path d="M ${cx - ex * 1.04} ${ey + 6} L ${cx - headR * 0.68} ${ey - h} L ${cx - headR * 0.06} ${ey - headR * 0.16} Z" fill="${base}"/>
      <path d="M ${cx + ex * 1.04} ${ey + 6} L ${cx + headR * 0.68} ${ey - h} L ${cx + headR * 0.06} ${ey - headR * 0.16} Z" fill="${base}"/>
      <path d="M ${cx - ex * 0.95} ${ey + 2} L ${cx - headR * 0.64} ${ey - h * 0.76} L ${cx - headR * 0.24} ${ey - headR * 0.13} Z" fill="${inner}" opacity="0.8"/>
      <path d="M ${cx + ex * 0.95} ${ey + 2} L ${cx + headR * 0.64} ${ey - h * 0.76} L ${cx + headR * 0.24} ${ey - headR * 0.13} Z" fill="${inner}" opacity="0.8"/>
      <path d="M ${cx - headR * 0.68} ${ey - h} l -3 -6 M ${cx - headR * 0.62} ${ey - h + 3} l -5 -3" stroke="${lighten(base, 0.5)}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M ${cx + headR * 0.68} ${ey - h} l 3 -6 M ${cx + headR * 0.62} ${ey - h + 3} l 5 -3" stroke="${lighten(base, 0.5)}" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  if (ear === 'fold') {
    const w = headR * 0.4;
    return `
      <path d="M ${cx - ex} ${ey + 2} q -${w * 0.5} -${w * 1.3} ${w * 0.9} -${w * 0.5} q ${w * 0.2} ${w * 0.5} -${w * 0.2} ${w * 0.62} Z" fill="${base}"/>
      <path d="M ${cx + ex} ${ey + 2} q ${w * 0.5} -${w * 1.3} -${w * 0.9} -${w * 0.5} q -${w * 0.2} ${w * 0.5} ${w * 0.2} ${w * 0.62} Z" fill="${base}"/>
      <path d="M ${cx - ex + 3} ${ey + 1} q -${w * 0.3} -${w * 0.8} ${w * 0.5} -${w * 0.34}" stroke="${mix(base,'#000',0.2)}" stroke-width="1.4" fill="none" opacity="0.55"/>
      <path d="M ${cx + ex - 3} ${ey + 1} q ${w * 0.3} -${w * 0.8} -${w * 0.5} -${w * 0.34}" stroke="${mix(base,'#000',0.2)}" stroke-width="1.4" fill="none" opacity="0.55"/>`;
  }
  // round (monkeys)
  const r = headR * 0.42;
  return `
    <circle cx="${cx - ex * 0.94}" cy="${ey + 4}" r="${r}" fill="${darken(base, 0.08)}"/>
    <circle cx="${cx + ex * 0.94}" cy="${ey + 4}" r="${r}" fill="${darken(base, 0.08)}"/>
    <circle cx="${cx - ex * 0.94}" cy="${ey + 4}" r="${r * 0.58}" fill="${inner}" opacity="0.8"/>
    <circle cx="${cx + ex * 0.94}" cy="${ey + 4}" r="${r * 0.58}" fill="${inner}" opacity="0.8"/>`;
}

/* ---------------------------------------------------------------- tail */

function tailFor(build, coat, dark) {
  const { cx, ground } = GEO;
  const t = build.tail;
  const col = build.tailTone || darken(coat.base, 0.1);
  if (t === 'wag') {
    return `<g class="tail-wag"><path d="M ${cx + 26} ${ground - 44} q 26 4 30 -20 q 3 -18 -12 -20 q -12 -2 -12 12"
      stroke="${col}" stroke-width="14" stroke-linecap="round" fill="none"/></g>`;
  }
  if (t === 'feather' || t === 'fluff') {
    return `<g class="tail-wag"><path d="M ${cx + 24} ${ground - 40} q 30 2 32 -26 q 1 -18 -10 -22"
      stroke="${col}" stroke-width="20" stroke-linecap="round" fill="none"/>
      <path d="M ${cx + 24} ${ground - 40} q 30 2 32 -26 q 1 -18 -10 -22"
      stroke="${lighten(col, 0.22)}" stroke-width="9" stroke-linecap="round" fill="none" opacity="0.7"/></g>`;
  }
  if (t === 'whip') {
    return `<g class="tail-wag"><path d="M ${cx + 24} ${ground - 38} q 28 8 30 -16 q 1 -14 -8 -16"
      stroke="${col}" stroke-width="10" stroke-linecap="round" fill="none"/>
      <circle cx="${cx + 46}" cy="${ground - 70}" r="5" fill="${col}"/></g>`;
  }
  if (t === 'ring') {
    return `<g class="tail-wag"><path d="M ${cx + 22} ${ground - 40} q 34 6 34 -22 q 0 -20 -18 -22 q -16 -2 -14 14 q 2 12 14 10"
      stroke="${col}" stroke-width="10" stroke-linecap="round" fill="none" opacity="0.96"/></g>`;
  }
  // curl
  return `<g class="tail-wag"><path d="M ${cx + 26} ${ground - 44} q 22 0 24 -18 q 2 -14 -10 -14 q -10 0 -9 9"
    stroke="${col}" stroke-width="12" stroke-linecap="round" fill="none"/></g>`;
}

/* ---------------------------------------------------------------- markings */

function bodyMarkings(marks, coat, clipId, SID) {
  const { cx, bodyY, bodyRX, bodyRY, ground } = GEO;
  const dark = coat.mark || darken(coat.base, 0.34);
  const light = '#fffaf1';
  const inner = (extra) => `<g clip-path="url(#${clipId})">${extra}</g>`;
  switch (marks) {
    case 'spots': {
      const dots = [
        [-22, -6, 6], [-4, -18, 4.5], [16, -2, 5.5], [28, 10, 4], [-30, 14, 4], [4, 12, 6.5], [22, 24, 3.6], [-14, 26, 3.4],
      ];
      return inner(dots.map(([dx, dy, r]) => `<circle cx="${cx + dx}" cy="${bodyY + dy}" r="${r}" fill="${dark}" opacity="0.9"/>`).join(''));
    }
    case 'stripes': {
      let s = '';
      for (let i = 0; i < 5; i++) {
        const y = bodyY - bodyRY + 8 + i * 12;
        s += `<path d="M ${cx - bodyRX} ${y} q ${bodyRX} ${-7 + (i % 2) * 5} ${bodyRX * 2} 2" stroke="${dark}" stroke-width="5.5" fill="none" opacity="0.72"/>`;
      }
      return inner(s);
    }
    case 'saddle':
      return inner(`<path d="M ${cx - bodyRX} ${bodyY - 6} q ${bodyRX} -30 ${bodyRX * 2} 0 q -${bodyRX * 0.3} 22 -${bodyRX * 2} 0 Z" fill="${dark}" opacity="0.85"/>`);
    case 'patch': {
      const pid = nid();
      return inner(`<path d="M ${cx - bodyRX} ${bodyY - bodyRY + 4} q ${bodyRX * 0.9} 6 ${bodyRX * 0.6} ${bodyRY} q -${bodyRX * 0.7} -6 -${bodyRX * 0.9} -${bodyRY} Z" fill="${dark}" opacity="0.9"/>`);
    }
    case 'socks':
      return inner(`<path d="M ${cx - bodyRX} ${ground - 18} h ${bodyRX * 2} v 22 h -${bodyRX * 2} Z" fill="${light}" opacity="0.9"/>`);
    case 'cape':
      return inner(`<path d="M ${cx - bodyRX} 0 H ${cx + bodyRX} V ${ground} H ${cx - bodyRX} Z" fill="${dark}" opacity="0.9"/>
        <path d="M ${cx - 16} 0 h 32 v 40 q -16 12 -32 0 Z" fill="${light}" opacity="0.95"/>`);
    case 'points':
      return inner(`<path d="M ${cx - bodyRX} 0 H ${cx + bodyRX} V ${ground} H ${cx - bodyRX} Z" fill="${coat.base}" opacity="0"/>
        <ellipse cx="${cx}" cy="${ground - 6}" rx="${bodyRX * 0.7}" ry="10" fill="${dark}" opacity="0.35"/>`);
    case 'freckles': {
      let s = '';
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        s += `<circle cx="${cx + Math.cos(a) * bodyRX * 0.6}" cy="${bodyY + Math.sin(a) * bodyRY * 0.5}" r="2.1" fill="${darken(coat.base, 0.2)}" opacity="0.6"/>`;
      }
      return inner(s);
    }
    default:
      return inner(`<ellipse cx="${cx - bodyRX * 0.34}" cy="${bodyY - bodyRY * 0.34}" rx="${bodyRX * 0.5}" ry="${bodyRY * 0.4}" fill="#fff" opacity="0.1"/>`);
  }
}

function headMarkings(marks, coat, clipId) {
  const { cx, headY, headR } = GEO;
  const dark = coat.mark || darken(coat.base, 0.34);
  const light = '#fffaf1';
  const inner = (x) => `<g clip-path="url(#${clipId})">${x}</g>`;
  switch (marks) {
    case 'blaze':
      return inner(`<path d="M ${cx - 8} ${headY - headR * 0.95} q 8 -6 16 0 q 5 ${headR * 0.55} 0 ${headR * 0.9} q -8 6 -16 0 q -5 -${headR * 0.4} 0 -${headR * 0.9} Z" fill="${light}" opacity="0.95"/>`);
    case 'patch':
      return inner(`<path d="M ${cx - headR} ${headY - headR * 0.4} q ${headR * 0.5} -${headR * 0.7} ${headR * 0.98} -${headR * 0.12} q -${headR * 0.2} ${headR * 0.5} -${headR * 0.72} ${headR * 0.42} Z" fill="${dark}" opacity="0.92"/>`);
    case 'mask':
      return inner(`<path d="M ${cx - headR * 0.85} ${headY - headR * 0.1} q ${headR * 0.85} -${headR * 0.66} ${headR * 1.7} 0 q -${headR * 0.12} ${headR * 0.62} -${headR * 0.85} ${headR * 0.5} q -${headR * 0.73} ${headR * 0.12} -${headR * 0.85} -${headR * 0.5} Z" fill="${dark}" opacity="0.88"/>`);
    case 'stripes':
      return inner(`<path d="M ${cx - 6} ${headY - headR} h 12 v ${headR * 1.5} h -12 Z" fill="${dark}" opacity="0.5"/>
        <path d="M ${cx - headR * 0.9} ${headY - headR * 0.2} q ${headR * 0.3} -6 ${headR * 0.5} 0" stroke="${dark}" stroke-width="4" fill="none" opacity="0.6"/>
        <path d="M ${cx + headR * 0.9} ${headY - headR * 0.2} q -${headR * 0.3} -6 -${headR * 0.5} 0" stroke="${dark}" stroke-width="4" fill="none" opacity="0.6"/>`);
    case 'points':
      return inner(`<ellipse cx="${cx}" cy="${headY + headR * 0.38}" rx="${headR * 0.56}" ry="${headR * 0.42}" fill="${dark}" opacity="0.72"/>`);
    case 'spots': {
      let s = '';
      const spots = [[-0.5, -0.42, 5], [0.34, -0.5, 4], [0.62, 0.06, 4.6], [-0.66, 0.12, 3.6], [-0.2, -0.66, 3.4], [0.12, 0.5, 3.2]];
      spots.forEach(([dx, dy, r]) => { s += `<circle cx="${cx + dx * headR}" cy="${headY + dy * headR}" r="${r}" fill="${dark}" opacity="0.9"/>`; });
      return inner(s);
    }
    case 'cap':
      return inner(`<path d="M ${cx - headR} ${headY - headR * 0.3} q ${headR} -${headR * 0.9} ${headR * 2} 0 q -${headR} -${headR * 0.34} -${headR * 2} 0 Z" fill="${dark}" opacity="0.9"/>`);
    case 'freckles': {
      let s = '';
      for (let i = 0; i < 6; i++) {
        s += `<circle cx="${cx - headR * 0.4 + i * headR * 0.16}" cy="${headY + headR * 0.56}" r="1.5" fill="${darken(coat.base, 0.28)}" opacity="0.6"/>`;
      }
      return inner(s);
    }
    default:
      return inner(`<ellipse cx="${cx - headR * 0.3}" cy="${headY - headR * 0.4}" rx="${headR * 0.42}" ry="${headR * 0.3}" fill="#fff" opacity="0.12"/>`);
  }
}

/* ---------------------------------------------------------------- accessories */

function accessorySVG(acc, coat, build) {
  const { cx, headY, headR, bodyY, ground } = GEO;
  const neckY = headY + headR * 0.92;
  if (!acc) return '';
  if (acc === 'bandana' || acc === 'bandana-stripe') {
    const c1 = '#c96b4a', c2 = '#f6e7d4';
    return `<path d="M ${cx - 26} ${neckY - 4} L ${cx + 26} ${neckY - 4} L ${cx + 2} ${neckY + 30} Z" fill="${c1}"/>
      <path d="M ${cx - 20} ${neckY + 2} L ${cx + 20} ${neckY + 2} L ${cx + 4} ${neckY + 22} Z" fill="${c2}" opacity="0.8"/>
      <path d="M ${cx - 26} ${neckY - 4} L ${cx + 26} ${neckY - 4}" stroke="${darken(c1, 0.2)}" stroke-width="4" stroke-linecap="round"/>`;
  }
  if (acc === 'tag' || acc === 'collar') {
    return `<path d="M ${cx - 25} ${neckY - 2} q 25 12 50 0" stroke="#b8892f" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="${cx + 2}" cy="${neckY + 12}" r="5.5" fill="#e8c064" stroke="#a9771f" stroke-width="1.4"/>
      <circle cx="${cx + 2}" cy="${neckY + 12}" r="1.7" fill="#a9771f" opacity="0.5"/>`;
  }
  if (acc === 'scarf') {
    return `<path d="M ${cx - 24} ${neckY - 4} q 24 16 48 0 q 3 12 -6 14 q -18 8 -36 0 q -9 -3 -6 -14 Z" fill="#8b7bb8"/>
      <path d="M ${cx + 14} ${neckY + 8} l 12 24 q 4 8 -4 9 q -7 1 -8 -6 l -6 -24 Z" fill="#7b6ba8"/>
      <path d="M ${cx - 24} ${neckY - 4} q 24 16 48 0" stroke="#6b5b98" stroke-width="3" fill="none"/>`;
  }
  if (acc === 'flower') {
    const fx = cx + headR * 0.66, fy = headY - headR * 0.62;
    let petals = '';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      petals += `<ellipse cx="${fx + Math.cos(a) * 6.4}" cy="${fy + Math.sin(a) * 6.4}" rx="4.6" ry="3.4" fill="#fbf6ec" transform="rotate(${(a * 180) / Math.PI} ${fx + Math.cos(a) * 6.4} ${fy + Math.sin(a) * 6.4})"/>`;
    }
    return `${petals}<circle cx="${fx}" cy="${fy}" r="3.6" fill="#e8b04b"/>`;
  }
  return '';
}

/* ---------------------------------------------------------------- full pet */

export function petSVG(pet, opts = {}) {
  const stageId = opts.stageId || 'adult';
  const mood = opts.mood || 'content';
  const st = stageScale(stageId);
  const breed = pet;
  const coat = breed.coat;
  const build = breed.build;
  const marks = breed.marks || 'none';
  const acc = opts.accessory || null;
  const sizeMul = (build.size || 1) * st.s;
  const scruffy = opts.scruffy || 0; // 0..1
  const dirt = clamp01(opts.dirt != null ? opts.dirt : 0);

  const g = GEO;
  const headR = g.headR * st.head;
  const bodyRX = g.bodyRX * st.body * (build.size || 1);
  const bodyRY = g.bodyRY * st.body * (build.size || 1);
  const headY = g.headY + (1 - st.s) * 12;
  const bodyY = g.bodyY + (1 - st.s) * 6;

  /* ---- face style from mood ---- */
  let eyeStyle = 'open';
  let mouthStyle = 'smile';
  let browLift = 0;
  if (opts.sleeping || mood === 'sleepy') { eyeStyle = 'closed'; mouthStyle = 'neutral'; }
  if (mood === 'happy') { eyeStyle = 'happy'; mouthStyle = 'open'; }
  if (mood === 'sad') { eyeStyle = 'sad'; mouthStyle = 'frown'; browLift = 1; }
  if (mood === 'hungry') { eyeStyle = 'open'; mouthStyle = 'tongue'; browLift = 0.5; }
  if (mood === 'scruffy') { eyeStyle = 'sad'; mouthStyle = 'frown'; }
  if (opts.expression === 'greet') { eyeStyle = 'happy'; mouthStyle = 'open'; }

  const SID = nid();
  const bodyClip = `${SID}b`;
  const headClip = `${SID}h`;
  const shadowId = `${SID}s`;

  const bodyPath = `M ${g.cx - bodyRX} ${g.ground - 16}
    C ${g.cx - bodyRX - 5} ${bodyY}, ${g.cx - bodyRX * 0.72} ${bodyY - bodyRY}, ${g.cx} ${bodyY - bodyRY}
    C ${g.cx + bodyRX * 0.72} ${bodyY - bodyRY}, ${g.cx + bodyRX + 5} ${bodyY}, ${g.cx + bodyRX} ${g.ground - 16}
    Q ${g.cx + bodyRX} ${g.ground - 5} ${g.cx + bodyRX - 17} ${g.ground - 5}
    L ${g.cx - bodyRX + 17} ${g.ground - 5}
    Q ${g.cx - bodyRX} ${g.ground - 5} ${g.cx - bodyRX} ${g.ground - 16} Z`;

  const muzzleW = build.muzzle === 'flat' ? headR * 0.42 : build.muzzle === 'short' ? headR * 0.4 : build.muzzle === 'long' ? headR * 0.44 : headR * 0.46;
  const muzzleY = headY + headR * (build.muzzle === 'long' ? 0.46 : 0.4);
  const muzzleH = build.muzzle === 'long' ? headR * 0.32 : headR * 0.26;
  const faceKind = build.face;
  const eyeR = headR * 0.17;
  const eyeY = headY - headR * 0.06;
  const eyeX = headR * 0.42;

  const hasMaskFace = faceKind === 'monkey';

  const scruffTufts = scruffy > 0.3 ? `
    <path d="M ${g.cx - bodyRX * 0.9} ${bodyY - 4} l -7 -5 l 3 7 l -6 1" stroke="${darken(coat.base, 0.22)}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.7"/>
    <path d="M ${g.cx + bodyRX * 0.86} ${bodyY + 2} l 7 -4 l -3 7 l 6 2" stroke="${darken(coat.base, 0.22)}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.7"/>
    <path d="M ${g.cx + 6} ${bodyY - bodyRY - 2} l 4 -6 M ${g.cx - 4} ${bodyY - bodyRY - 1} l -2 -6" stroke="${darken(coat.base, 0.2)}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.65"/>` : '';

  const dirtSpots = dirt > 0.15 ? `
    <ellipse cx="${g.cx - bodyRX * 0.34}" cy="${bodyY + 12}" rx="${16 * dirt + 6}" ry="${9 * dirt + 4}" fill="#8a6a45" opacity="${0.22 + dirt * 0.3}"/>
    <ellipse cx="${g.cx + bodyRX * 0.42}" cy="${bodyY - 6}" rx="${10 * dirt + 4}" ry="${7 * dirt + 3}" fill="#8a6a45" opacity="${0.16 + dirt * 0.26}"/>` : '';

  return `<svg class="pet-svg" viewBox="0 0 200 200" role="img" aria-label="${escapeAttr(opts.label || 'A pet')}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="${shadowId}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4b3b28" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#4b3b28" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="${bodyClip}"><path d="${bodyPath}"/></clipPath>
    <clipPath id="${headClip}"><ellipse cx="${g.cx}" cy="${headY}" rx="${headR}" ry="${headR * 0.96}"/></clipPath>
  </defs>
  <g transform="translate(${g.cx} ${g.ground}) scale(${sizeMul}) translate(${-g.cx} ${-g.ground})">
    <ellipse cx="${g.cx}" cy="${g.ground - 1}" rx="${bodyRX * 1.28}" ry="9" fill="url(#${shadowId})"/>
    ${tailFor(build, coat, coat.mark ? darken(coat.mark, 0.1) : darken(coat.base, 0.16))}
    <g class="pet-body">
      <g class="breathe">
        <!-- back legs -->
        <ellipse cx="${g.cx - bodyRX * 0.72}" cy="${g.ground - 12}" rx="${bodyRX * 0.36}" ry="${bodyRX * 0.28}" fill="${darken(coat.base, 0.07)}"/>
        <ellipse cx="${g.cx + bodyRX * 0.72}" cy="${g.ground - 12}" rx="${bodyRX * 0.36}" ry="${bodyRX * 0.28}" fill="${darken(coat.base, 0.07)}"/>
        <!-- body -->
        <path d="${bodyPath}" fill="${coat.base}"/>
        ${bodyMarkings(marks, coat, bodyClip)}
        <ellipse cx="${g.cx}" cy="${bodyY + 2}" rx="${bodyRX * 0.56}" ry="${bodyRY * 0.62}" fill="${coat.belly}" opacity="0.92"/>
        <!-- front legs -->
        <rect x="${g.cx - bodyRX * 0.42}" y="${bodyY + 8}" width="${bodyRX * 0.28}" height="${g.ground - bodyY - 12}" rx="${bodyRX * 0.14}" fill="${coat.base}"/>
        <rect x="${g.cx + bodyRX * 0.14}" y="${bodyY + 8}" width="${bodyRX * 0.28}" height="${g.ground - bodyY - 12}" rx="${bodyRX * 0.14}" fill="${coat.base}"/>
        <ellipse cx="${g.cx - bodyRX * 0.28}" cy="${g.ground - 6}" rx="${bodyRX * 0.22}" ry="${bodyRX * 0.13}" fill="${lighten(coat.base, 0.1)}"/>
        <ellipse cx="${g.cx + bodyRX * 0.28}" cy="${g.ground - 6}" rx="${bodyRX * 0.22}" ry="${bodyRX * 0.13}" fill="${lighten(coat.base, 0.1)}"/>
        ${scruffTufts}
        ${dirtSpots}
      </g>
      <!-- head -->
      ${build.ear === 'floppy' || build.ear === 'round' ? '' : earsFor(build, coat, headR, stageId)}
      <g transform="translate(0 ${-bodyRY * 0.1})">
        <ellipse cx="${g.cx}" cy="${headY + headR * 0.4}" rx="${headR * 0.72}" ry="${headR * 0.5}" fill="${coat.base}"/>
        ${hasMaskFace ? `<ellipse cx="${g.cx}" cy="${headY + headR * 0.06}" rx="${headR * 0.82}" ry="${headR * 0.84}" fill="${mix(coat.base, coat.belly, 0.72)}"/>` : ''}
        <ellipse cx="${g.cx}" cy="${headY}" rx="${headR}" ry="${headR * 0.96}" fill="${coat.base}"/>
        ${headMarkings(marks, coat, headClip)}
        ${hasMaskFace ? `<path d="M ${g.cx - headR} ${headY - headR * 0.5} q ${headR} -${headR * 0.62} ${headR * 2} 0 q -${headR * 0.2} -${headR * 0.3} -${headR * 0.9} -${headR * 0.28} q -${headR * 0.9} ${-headR * 0.02} -${headR * 1.1} ${headR * 0.3} Z" fill="${darken(coat.base, 0.06)}" opacity="0.5"/>` : ''}
        ${build.ear === 'floppy' || build.ear === 'round' ? earsFor(build, coat, headR, stageId) : ''}
        <!-- cheeks -->
        <ellipse cx="${g.cx - headR * 0.62}" cy="${headY + headR * 0.2}" rx="${headR * 0.3}" ry="${headR * 0.22}" fill="${coat.belly}" opacity="0.55"/>
        <ellipse cx="${g.cx + headR * 0.62}" cy="${headY + headR * 0.2}" rx="${headR * 0.3}" ry="${headR * 0.22}" fill="${coat.belly}" opacity="0.55"/>
        <!-- muzzle -->
        <ellipse cx="${g.cx}" cy="${muzzleY}" rx="${muzzleW}" ry="${muzzleH}" fill="${hasMaskFace ? mix(coat.belly, '#e8c9a8', 0.5) : lighten(coat.belly, 0.2)}"/>
        <!-- eyes -->
        ${eye(g.cx - eyeX, eyeY, eyeR, coat.eye, { style: eyeStyle, kindStyle: faceKind })}
        ${eye(g.cx + eyeX, eyeY, eyeR, coat.eye, { style: eyeStyle, kindStyle: faceKind })}
        ${browLift > 0 ? `<path d="M ${g.cx - eyeX - eyeR} ${eyeY - eyeR * 1.9} q ${eyeR} -${eyeR * 0.7} ${eyeR * 2} 0" stroke="${darken(coat.base, 0.4)}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.5"/>
          <path d="M ${g.cx + eyeX - eyeR} ${eyeY - eyeR * 1.9} q ${eyeR} -${eyeR * 0.7} ${eyeR * 2} 0" stroke="${darken(coat.base, 0.4)}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.5"/>` : ''}
        ${nose(g.cx, muzzleY - muzzleH * 0.22, muzzleW * 0.42, coat.nose)}
        ${mouth(g.cx, muzzleY + muzzleH * 0.12, muzzleW * 0.52, mouthStyle)}
        ${faceKind === 'cat' ? whiskers(g.cx, muzzleY, muzzleW, darken(coat.base, 0.45)) : ''}
        ${faceKind === 'monkey' ? `
          <path d="M ${g.cx - muzzleW * 0.9} ${muzzleY - muzzleH * 0.1} q ${muzzleW * 0.9} -${muzzleH * 0.5} ${muzzleW * 1.8} 0" stroke="${darken(coat.belly, 0.12)}" stroke-width="1.6" fill="none" opacity="0.45"/>` : ''}
      </g>
    </g>
    ${accessorySVG(acc, coat, build)}
  </g>
</svg>`;
}

/* head-only avatar for cards and lists */
export function petHeadSVG(pet, opts = {}) {
  const breed = pet;
  const coat = breed.coat;
  const build = breed.build;
  const stageId = opts.stageId || 'adult';
  const st = stageScale(stageId);
  const headR = 40 * st.head;
  const SID = nid();
  const headClip = `${SID}h`;
  const mood = opts.mood || 'content';
  let eyeStyle = 'open', mouthStyle = 'smile';
  if (mood === 'sad') { eyeStyle = 'sad'; mouthStyle = 'frown'; }
  if (mood === 'happy') { eyeStyle = 'happy'; mouthStyle = 'open'; }
  if (mood === 'sleepy') { eyeStyle = 'closed'; mouthStyle = 'neutral'; }
  const cx = 100, headY = 104;
  const muzzleW = build.muzzle === 'flat' ? headR * 0.42 : headR * 0.45;
  const muzzleY = headY + headR * 0.42;
  const eyeR = headR * 0.17, eyeY = headY - headR * 0.05, eyeX = headR * 0.42;
  const earY = headY - headR * 0.36;
  const ex = headR * 0.78;
  const acc = opts.accessory || null;

  return `<svg viewBox="30 20 140 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><clipPath id="${headClip}"><ellipse cx="${cx}" cy="${headY}" rx="${headR}" ry="${headR * 0.96}"/></clipPath></defs>
  ${build.ear === 'floppy' || build.ear === 'round' ? '' : earsFor(build, coat, headR, stageId)}
  <ellipse cx="${cx}" cy="${headY + headR * 0.5}" rx="${headR * 0.74}" ry="${headR * 0.5}" fill="${coat.base}"/>
  ${build.face === 'monkey' ? `<ellipse cx="${cx}" cy="${headY + headR * 0.06}" rx="${headR * 0.82}" ry="${headR * 0.84}" fill="${mix(coat.base, coat.belly, 0.72)}"/>` : ''}
  <ellipse cx="${cx}" cy="${headY}" rx="${headR}" ry="${headR * 0.96}" fill="${coat.base}"/>
  ${headMarkings(breed.marks || 'none', coat, headClip)}
  ${build.ear === 'floppy' || build.ear === 'round' ? earsFor(build, coat, headR, stageId) : ''}
  <ellipse cx="${cx}" cy="${muzzleY}" rx="${muzzleW}" ry="${headR * 0.26}" fill="${build.face === 'monkey' ? mix(coat.belly, '#e8c9a8', 0.5) : lighten(coat.belly, 0.2)}"/>
  ${eye(cx - eyeX, eyeY, eyeR, coat.eye, { style: eyeStyle, kindStyle: build.face })}
  ${eye(cx + eyeX, eyeY, eyeR, coat.eye, { style: eyeStyle, kindStyle: build.face })}
  ${nose(cx, muzzleY - headR * 0.05, muzzleW * 0.42, coat.nose)}
  ${mouth(cx, muzzleY + headR * 0.05, muzzleW * 0.5, mouthStyle)}
  ${build.face === 'cat' ? whiskers(cx, muzzleY, muzzleW, darken(coat.base, 0.45)) : ''}
  ${acc === 'flower' ? accessorySVG('flower', coat, build) : ''}
</svg>`;
}

/* breed portrait at a larger size, used in the store and the book */
export function breedPortrait(breed, opts = {}) {
  return petSVG(breed, { stageId: opts.stageId || 'adult', mood: opts.mood || 'happy', label: breed.name, ...opts });
}

function escapeAttr(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/* person a pet is drawn as: breed + their own coat drift, so two
   Labradors are not identical */
export function petAppearance(pet) {
  const breed = pet && pet.breed ? pet.breed : null;
  return breed;
}
