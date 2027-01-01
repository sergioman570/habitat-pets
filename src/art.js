/* Habitat Pets — parametric pet art.
   Every pet is drawn from its breed, individual coat drift, markings, stage
   and mood, so a Labrador and a Corgi are genuinely different pictures and
   the same pet at newborn / young / adult reads as the same animal grown up.
   Pure SVG, no image assets.

   Construction: a head group (ears, skull, markings, muzzle, eyes) placed on
   a seated body. The head group is shared with the avatar renderer so a pet's
   face is identical in the list and in the room. */

let UID = 0;
const nid = () => `hp${++UID}`;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

/* ---------------------------------------------------------------- colour */

function hexToRgb(h) {
  const s = String(h || '#000000').replace('#', '');
  const v = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [parseInt(v.slice(0, 2), 16) || 0, parseInt(v.slice(2, 4), 16) || 0, parseInt(v.slice(4, 6), 16) || 0];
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
  if (stageId === 'newborn') return { s: 0.76, head: 1.24, body: 0.92, ear: 0.92 };
  if (stageId === 'young') return { s: 0.89, head: 1.1, body: 0.97, ear: 1 };
  return { s: 1, head: 1, body: 1, ear: 1 };
}

/* ---------------------------------------------------------------- face bits */

function eyeShape(cx, cy, r, iris, opts = {}) {
  const { style = 'open', kind = 'dog', gid = null } = opts;
  const dark = '#2a2018';
  const irisFill = gid ? `url(#${gid})` : iris;

  if (style === 'closed' || style === 'sleepy') {
    const d = style === 'sleepy'
      ? `M ${cx - r} ${cy} Q ${cx} ${cy + r * 0.55} ${cx + r} ${cy}`
      : `M ${cx - r} ${cy - r * 0.1} Q ${cx} ${cy + r * 0.7} ${cx + r} ${cy - r * 0.1}`;
    return `<path d="${d}" stroke="${dark}" stroke-width="${r * 0.4}" stroke-linecap="round" fill="none" opacity="0.85"/>`;
  }
  if (style === 'happy') {
    return `<path d="M ${cx - r} ${cy + r * 0.35} Q ${cx} ${cy - r * 0.95} ${cx + r} ${cy + r * 0.35}"
      stroke="${dark}" stroke-width="${r * 0.46}" stroke-linecap="round" fill="none"/>`;
  }
  if (style === 'sad') {
    return `
      <ellipse cx="${cx}" cy="${cy + r * 0.12}" rx="${r * 0.95}" ry="${r * 0.8}" fill="#fdf7ec"/>
      <ellipse cx="${cx}" cy="${cy + r * 0.2}" rx="${r * 0.66}" ry="${r * 0.6}" fill="${irisFill}"/>
      <ellipse cx="${cx - r * 0.25}" cy="${cy - r * 0.08}" rx="${r * 0.2}" ry="${r * 0.16}" fill="#fff" opacity="0.9"/>
      <path d="M ${cx - r} ${cy - r * 0.55} Q ${cx} ${cy - r * 1.2} ${cx + r} ${cy - r * 0.5}"
        stroke="${dark}" stroke-width="${r * 0.3}" stroke-linecap="round" fill="none" opacity="0.7"/>`;
  }
  // open: a clean cartoon eye with a catchlight
  const tall = kind === 'cat' ? 0.82 : 1;
  return `
    <g class="blink" style="transform-origin:${cx}px ${cy}px">
      <ellipse cx="${cx}" cy="${cy}" rx="${r * 0.92}" ry="${r * 0.98 * tall}" fill="#fdf7ec"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${r * 0.8}" ry="${r * 0.88 * tall}" fill="${irisFill}"/>
      <ellipse cx="${cx}" cy="${cy + r * 0.06}" rx="${r * 0.46}" ry="${r * 0.6 * tall}" fill="${dark}"/>
      <ellipse cx="${cx - r * 0.3}" cy="${cy - r * 0.32}" rx="${r * 0.24}" ry="${r * 0.26}" fill="#fff" opacity="0.95"/>
      <ellipse cx="${cx + r * 0.26}" cy="${cy + r * 0.3}" rx="${r * 0.12}" ry="${r * 0.13}" fill="#fff" opacity="0.5"/>
    </g>`;
}

function noseShape(cx, cy, w, colour) {
  const hi = lighten(colour, 0.42);
  return `<path d="M ${cx - w} ${cy - w * 0.15}
      Q ${cx - w * 0.9} ${cy - w * 0.95} ${cx} ${cy - w * 0.95}
      Q ${cx + w * 0.9} ${cy - w * 0.95} ${cx + w} ${cy - w * 0.15}
      Q ${cx + w * 0.7} ${cy + w * 0.8} ${cx} ${cy + w * 0.92}
      Q ${cx - w * 0.7} ${cy + w * 0.8} ${cx - w} ${cy - w * 0.15} Z" fill="${colour}"/>
    <ellipse cx="${cx - w * 0.26}" cy="${cy - w * 0.42}" rx="${w * 0.26}" ry="${w * 0.17}" fill="${hi}" opacity="0.55"/>`;
}

function mouthShape(cx, cy, w, style, dark) {
  const s = `stroke="${dark}" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.85"`;
  if (style === 'open') {
    return `<path d="M ${cx} ${cy} L ${cx} ${cy + w * 0.24}" ${s}/>
      <path d="M ${cx - w * 0.62} ${cy + w * 0.2} Q ${cx} ${cy + w * 0.92} ${cx + w * 0.62} ${cy + w * 0.2}" ${s}/>
      <path d="M ${cx - w * 0.4} ${cy + w * 0.52} Q ${cx} ${cy + w * 1.16} ${cx + w * 0.4} ${cy + w * 0.52} Q ${cx} ${cy + w * 0.34} ${cx - w * 0.4} ${cy + w * 0.52} Z" fill="#a9505a" opacity="0.9"/>`;
  }
  if (style === 'tongue') {
    return `<path d="M ${cx} ${cy} L ${cx} ${cy + w * 0.2}" ${s}/>
      <path d="M ${cx - w * 0.6} ${cy + w * 0.16} Q ${cx} ${cy + w * 0.8} ${cx + w * 0.6} ${cy + w * 0.16}" ${s}/>
      <path d="M ${cx - w * 0.28} ${cy + w * 0.44} q ${w * 0.28} ${w * 0.5} ${w * 0.56} 0 q -${w * 0.28} ${w * 0.2} -${w * 0.56} 0 Z" fill="#d9808c"/>`;
  }
  if (style === 'frown') {
    return `<path d="M ${cx - w * 0.55} ${cy + w * 0.42} Q ${cx} ${cy - w * 0.15} ${cx + w * 0.55} ${cy + w * 0.42}" ${s}/>`;
  }
  if (style === 'neutral') {
    return `<path d="M ${cx - w * 0.4} ${cy + w * 0.1} L ${cx + w * 0.4} ${cy + w * 0.1}" ${s}/>`;
  }
  // smile: the classic w
  return `<path d="M ${cx} ${cy} L ${cx} ${cy + w * 0.18}" ${s}/>
    <path d="M ${cx - w * 0.5} ${cy + w * 0.14} Q ${cx - w * 0.24} ${cy + w * 0.5} ${cx} ${cy + w * 0.2}
      Q ${cx + w * 0.24} ${cy + w * 0.5} ${cx + w * 0.5} ${cy + w * 0.14}" ${s}/>`;
}

/* ---------------------------------------------------------------- ears */

function earsFor(build, coat, opts = {}) {
  const type = build.ear;
  const base = coat.base;
  const inner = mix(coat.ear || base, '#e09a90', 0.45);
  const edge = darken(base, 0.18);
  const front = opts.front === true;
  const k = opts.scale || 1;

  if ((type === 'floppy' || type === 'round') !== front) {
    if (type === 'floppy' || type === 'round') return '';
  }

  if (type === 'floppy') {
    const L = 46 * k;
    return `
      <g class="ear-flop" style="transform-origin:-30px -22px">
        <path d="M -32 -22 C -50 -14 -54 16 -44 ${-22 + L} C -38 ${-18 + L} -26 ${-16 + L} -24 ${-22 + 36} C -24 6 -22 -14 -32 -22 Z" fill="${base}" stroke="${edge}" stroke-width="1.6"/>
        <path d="M -33 -14 C -43 -6 -46 12 -40 ${L * 0.6}" stroke="${mix(base, '#000000', 0.18)}" stroke-width="1.8" fill="none" opacity="0.5"/>
      </g>
      <g class="ear-flop" style="transform-origin:32px -22px">
        <path d="M 32 -22 C 50 -14 54 16 44 ${-22 + L} C 38 ${-18 + L} 26 ${-16 + L} 24 ${-22 + 36} C 24 6 22 -14 32 -22 Z" fill="${base}" stroke="${edge}" stroke-width="1.6"/>
        <path d="M 33 -14 C 43 -6 46 12 40 ${L * 0.6}" stroke="${mix(base, '#000000', 0.18)}" stroke-width="1.8" fill="none" opacity="0.5"/>
      </g>`;
  }

  if (type === 'round') {
    return `
      <ellipse cx="-36" cy="3" rx="${15 * k}" ry="${14 * k}" fill="${darken(base, 0.08)}" stroke="${edge}" stroke-width="1.4"/>
      <ellipse cx="36" cy="3" rx="${15 * k}" ry="${14 * k}" fill="${darken(base, 0.08)}" stroke="${edge}" stroke-width="1.4"/>
      <ellipse cx="-36" cy="3" rx="${9 * k}" ry="${8 * k}" fill="${inner}" opacity="0.85"/>
      <ellipse cx="36" cy="3" rx="${9 * k}" ry="${8 * k}" fill="${inner}" opacity="0.85"/>`;
  }

  if (type === 'fold') {
    return `
      <path d="M -36 -20 q -11 -8 -3 -13 q 11 -3 15 7 q 2 7 -5 9 Z" fill="${base}" stroke="${edge}" stroke-width="1.4"/>
      <path d="M 36 -20 q 11 -8 3 -13 q -11 -3 -15 7 q -2 7 5 9 Z" fill="${base}" stroke="${edge}" stroke-width="1.4"/>`;
  }

  if (type === 'tufted') {
    const h = 36 * k;
    return `
      <path d="M -32 -26 L -22 ${-26 - h} L -6 -22 Z" fill="${base}" stroke="${edge}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M 32 -26 L 22 ${-26 - h} L 6 -22 Z" fill="${base}" stroke="${edge}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M -26 -24 L -20 ${-24 - h * 0.7} L -11 -23 Z" fill="${inner}" opacity="0.75"/>
      <path d="M 26 -24 L 20 ${-24 - h * 0.7} L 11 -23 Z" fill="${inner}" opacity="0.75"/>
      <path d="M -22 ${-26 - h} l -3 -6 M -26 ${-24 - h * 0.82} l -5 -3" stroke="${lighten(base, 0.55)}" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
      <path d="M 22 ${-26 - h} l 3 -6 M 26 ${-24 - h * 0.82} l 5 -3" stroke="${lighten(base, 0.55)}" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>`;
  }

  // pointy / perky — taller, clearly cat/dog ears with distinct inner
  const h = 38 * k;
  return `
    <path d="M -34 -20 C -36 -40 -24 ${-22 - h} -16 ${-22 - h * 0.92}
      C -8 ${-24 - h * 0.58} -4 -30 -2 -22 C -6 -8 -18 -4 -30 -8 Z"
      fill="${base}" stroke="${edge}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M 34 -20 C 36 -40 24 ${-22 - h} 16 ${-22 - h * 0.92}
      C 8 ${-24 - h * 0.58} 4 -30 2 -22 C 6 -8 18 -4 30 -8 Z"
      fill="${base}" stroke="${edge}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M -28 -22 C -28 -34 -22 ${-16 - h * 0.8} -16 ${-18 - h * 0.74}
      C -12 ${-20 - h * 0.46} -8 -26 -6 -22 C -10 -12 -18 -10 -24 -14 Z"
      fill="${inner}" opacity="0.74"/>
    <path d="M 28 -22 C 28 -34 22 ${-16 - h * 0.8} 16 ${-18 - h * 0.74}
      C 12 ${-20 - h * 0.46} 8 -26 6 -22 C 10 -12 18 -10 24 -14 Z"
      fill="${inner}" opacity="0.74"/>`;
}

/* ---------------------------------------------------------------- markings */

function clipGroup(id, inner) {
  return `<g clip-path="url(#${id})">${inner}</g>`;
}

function headMarkings(marks, coat, clipId) {
  const dark = coat.mark || darken(coat.base, 0.3);
  const light = '#fffaf1';
  switch (marks) {
    case 'blaze': {
      return clipGroup(clipId, `
        <path d="M 0 -34 C 7 -34 10 -26 9 -16 L 7 4 C 6 12 0 15 -6 11 L -8 2
          C -10 -10 -7 -28 0 -34 Z" fill="${light}" opacity="0.95"/>`);
    }
    case 'patch':
      return clipGroup(clipId, `
        <path d="M -42 -14 C -40 -36 -22 -44 -6 -40 C -2 -28 2 -16 -4 -6
          C -16 -2 -32 -2 -42 -14 Z" fill="${dark}" opacity="0.9"/>`);
    case 'mask':
      return clipGroup(clipId, `
        <path d="M -40 -4 C -36 -30 -16 -40 0 -40 C 16 -40 36 -30 40 -4
          C 30 12 12 16 0 16 C -12 16 -30 12 -40 -4 Z" fill="${dark}" opacity="0.85"/>`);
    case 'stripes':
      return clipGroup(clipId, `
        <path d="M -6 -40 h 12 v 22 h -12 Z" fill="${dark}" opacity="0.5"/>
        <path d="M -40 -14 q 8 -8 16 -2 M 40 -14 q -8 -8 -16 -2" stroke="${dark}" stroke-width="5" fill="none" opacity="0.5" stroke-linecap="round"/>
        <path d="M -38 6 q 8 -5 14 0 M 38 6 q -8 -5 -14 0" stroke="${dark}" stroke-width="4.5" fill="none" opacity="0.45" stroke-linecap="round"/>`);
    case 'points':
      return clipGroup(clipId, `
        <ellipse cx="0" cy="13" rx="21" ry="17" fill="${dark}" opacity="0.85"/>
        <path d="M -40 -22 C -30 -38 -8 -44 0 -44 C 8 -44 30 -38 40 -22
          C 26 -30 10 -32 0 -32 C -10 -30 -26 -28 -40 -22 Z" fill="${dark}" opacity="0.75"/>`);
    case 'spots': {
      let s = '';
      const spots = [[-21, -18, 6.4], [15, -27, 5.2], [27, 3, 5.8], [-27, 7, 4.8], [-6, -31, 4.2],
        [8, 19, 4.4], [-14, 22, 3.6], [22, -12, 4]];
      spots.forEach(([dx, dy, r]) => { s += `<circle cx="${dx}" cy="${dy}" r="${r}" fill="${dark}" opacity="0.92"/>`; });
      return clipGroup(clipId, s);
    }
    case 'cap':
      return clipGroup(clipId, `
        <path d="M -40 -6 C -38 -36 -20 -46 0 -46 C 20 -46 38 -36 40 -6
          C 24 -18 -24 -18 -40 -6 Z" fill="${dark}" opacity="0.9"/>`);
    case 'freckles': {
      let s = '';
      for (let i = 0; i < 7; i++) {
        s += `<circle cx="${-18 + i * 6}" cy="${16 + (i % 2) * 3}" r="1.6" fill="${darken(coat.base, 0.26)}" opacity="0.6"/>`;
      }
      return clipGroup(clipId, s);
    }
    case 'mane':
      return clipGroup(clipId, `
        <circle cx="0" cy="-4" r="43" fill="none" stroke="${lighten(coat.base, 0.3)}" stroke-width="10" opacity="0.8"/>`);
    default:
      return clipGroup(clipId, `
        <ellipse cx="-13" cy="-24" rx="17" ry="11" fill="#ffffff" opacity="0.13"/>`);
  }
}

function bodyMarkings(marks, coat, clipId, geo) {
  const dark = coat.mark || darken(coat.base, 0.3);
  const light = '#fffaf1';
  const { cx, top, bottom, halfW } = geo;
  switch (marks) {
    case 'saddle':
      return clipGroup(clipId, `
        <path d="M ${cx - halfW - 4} ${bottom - 26} Q ${cx} ${top - 8} ${cx + halfW + 4} ${bottom - 26}
          Q ${cx} ${bottom - 6} ${cx - halfW - 4} ${bottom - 26} Z" fill="${dark}" opacity="0.85"/>`);
    case 'spots': {
      let s = '';
      const dots = [[-20, -6, 6], [-2, -18, 4.5], [17, -3, 5.5], [26, 13, 4], [-27, 14, 4], [4, 12, 6.5], [21, 26, 3.6], [-13, 27, 3.4]];
      dots.forEach(([dx, dy, r]) => { s += `<circle cx="${cx + dx}" cy="${top + 26 + dy}" r="${r}" fill="${dark}" opacity="0.9"/>`; });
      return clipGroup(clipId, s);
    }
    case 'stripes': {
      let s = '';
      for (let i = 0; i < 4; i++) {
        const y = top + 14 + i * 12;
        s += `<path d="M ${cx - halfW - 2} ${y} q ${halfW} ${-8 + (i % 2) * 5} ${halfW * 2 + 4} 1" stroke="${dark}" stroke-width="5.5" fill="none" opacity="0.75"/>`;
      }
      return clipGroup(clipId, s);
    }
    case 'patch':
      return clipGroup(clipId, `
        <path d="M ${cx - halfW - 2} ${top + 8} q ${halfW * 0.86} 10 ${halfW * 0.5} ${bottom - top}
          q -${halfW * 0.6} -4 -${halfW * 0.9} -${bottom - top} Z" fill="${dark}" opacity="0.9"/>`);
    case 'socks':
      return clipGroup(clipId, `
        <path d="M ${cx - halfW - 4} ${bottom - 18} h ${halfW * 2 + 8} v 24 h -${halfW * 2 + 8} Z" fill="${light}" opacity="0.92"/>`);
    case 'cape':
      return clipGroup(clipId, `
        <path d="M ${cx - halfW - 4} 0 H ${cx + halfW + 4} V ${bottom} H ${cx - halfW - 4} Z" fill="${dark}" opacity="0.9"/>
        <path d="M ${cx - 14} ${top} h 28 v 30 q -14 12 -28 0 Z" fill="${light}" opacity="0.95"/>`);
    default:
      return clipGroup(clipId, `
        <ellipse cx="${cx - halfW * 0.4}" cy="${top + 18}" rx="${halfW * 0.42}" ry="14" fill="#ffffff" opacity="0.09"/>`);
  }
}

/* ---------------------------------------------------------------- accessories */

function accessorySVG(acc, coat, geo) {
  if (!acc) return '';
  const { cx, neckY } = geo;
  if (acc === 'bandana') {
    return `<path d="M ${cx - 25} ${neckY - 6} L ${cx + 25} ${neckY - 6} L ${cx + 2} ${neckY + 27} Z" fill="#c96b4a" stroke="#a4532f" stroke-width="1.2"/>
      <path d="M ${cx - 18} ${neckY} L ${cx + 18} ${neckY} L ${cx + 4} ${neckY + 19} Z" fill="#f6e7d4" opacity="0.85"/>
      <path d="M ${cx - 25} ${neckY - 6} L ${cx + 25} ${neckY - 6}" stroke="#a4532f" stroke-width="3.4" stroke-linecap="round"/>`;
  }
  if (acc === 'tag') {
    return `<path d="M ${cx - 24} ${neckY - 4} Q ${cx} ${neckY + 9} ${cx + 24} ${neckY - 4}"
        stroke="#b8892f" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <circle cx="${cx + 1}" cy="${neckY + 11}" r="5.4" fill="#e8c064" stroke="#a9771f" stroke-width="1.3"/>
      <circle cx="${cx + 1}" cy="${neckY + 11}" r="1.7" fill="#a9771f" opacity="0.55"/>`;
  }
  if (acc === 'scarf') {
    return `<path d="M ${cx - 22} ${neckY - 6} Q ${cx} ${neckY + 12} ${cx + 22} ${neckY - 6} Q ${cx + 24} ${neckY + 8} ${cx + 15} ${neckY + 12}
        Q ${cx} ${neckY + 20} ${cx - 15} ${neckY + 12} Q ${cx - 24} ${neckY + 8} ${cx - 22} ${neckY - 6} Z" fill="#8b7bb8" stroke="#6b5b98" stroke-width="1.2"/>
      <path d="M ${cx + 12} ${neckY + 9} l 11 22 q 4 7 -3 8 q -6 1 -7 -6 l -5 -22 Z" fill="#7b6ba8"/>`;
  }
  if (acc === 'flower') {
    const fx = 30, fy = -30;
    let petals = '';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = fx + Math.cos(a) * 6, py = fy + Math.sin(a) * 6;
      petals += `<ellipse cx="${px}" cy="${py}" rx="4.6" ry="3.2" fill="#fbf6ec" stroke="#e6dcc9" stroke-width="0.6"
        transform="rotate(${(a * 180) / Math.PI} ${px} ${py})"/>`;
    }
    return `${petals}<circle cx="${fx}" cy="${fy}" r="3.4" fill="#e8b04b"/>`;
  }
  return '';
}

/* ---------------------------------------------------------------- head */

/* Head-local space: centre (0,0), radius 40. */
function headGroup(breed, coat, opts = {}) {
  const build = breed.build;
  const marks = breed.marks || 'none';
  const SID = opts.sid;
  const headClip = `${SID}h`;
  const mood = opts.mood || 'content';
  const sleeping = opts.sleeping;
  const kind = build.face;

  let eyeStyle = 'open';
  let mouthStyle = 'smile';
  let brows = false;
  if (sleeping) { eyeStyle = 'closed'; mouthStyle = 'neutral'; }
  if (mood === 'sleepy') { eyeStyle = 'sleepy'; mouthStyle = 'neutral'; }
  if (mood === 'happy') { eyeStyle = 'happy'; mouthStyle = 'open'; }
  if (mood === 'sad') { eyeStyle = 'sad'; mouthStyle = 'frown'; brows = true; }
  if (mood === 'hungry') { mouthStyle = 'tongue'; brows = true; }
  if (opts.expression === 'greet') { eyeStyle = 'happy'; mouthStyle = 'open'; }

  const dark = darken(coat.base, 0.42);
  const muzzleBy = { broad: [21, 15], long: [17, 17], short: [19, 12], flat: [16, 10] }[build.muzzle] || [20, 14];
  const [mx, my] = muzzleBy;
  const eyeR = 8.4;
  const eyeX = 16.5;
  const eyeY = -3;
  const isMonkey = kind === 'monkey';
  const isCat = kind === 'cat';
  const fluffy = build.ear === 'floppy' || build.ear === 'tufted' || build.tail === 'fluff' || isCat;

  const muzzleFill = isMonkey ? mix(coat.belly, '#e8c4a4', 0.35) : lighten(coat.belly, 0.12);
  const muzzleY = 10 + my * 0.32;

  /* Pale coats would vanish on a pale background, so every skull gets a
     definite silhouette line. Dark coats get a light rim instead, so they
     still read against a dark room. */
  const lum = (() => {
    const [r, g, b] = hexToRgb(coat.base);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  })();
  const outline = lum < 0.34 ? lighten(coat.base, 0.4)
    : lum > 0.72 ? darken(coat.base, 0.46)
      : darken(coat.base, 0.24);
  const outlineW = lum < 0.34 ? 1.8 : lum > 0.72 ? 2.1 : 1.4;

  const headGrad = `${SID}hg`;
  const eyeGrad = `${SID}eg`;
  const muzzleGrad = `${SID}mg`;

  return `
  <defs>
    <clipPath id="${headClip}"><ellipse cx="0" cy="0" rx="40" ry="38.5"/></clipPath>
    ${linGrad(headGrad, [[0, lighten(coat.base, 0.28)], [0.5, coat.base], [1, darken(coat.base, 0.2)]], { x1: 0.18, y1: 0, x2: 0.82, y2: 1 })}
    ${linGrad(muzzleGrad, [[0, lighten(muzzleFill, 0.22)], [1, darken(muzzleFill, 0.06)]], { x1: 0.3, y1: 0, x2: 0.7, y2: 1 })}
    ${radGrad(eyeGrad, [[0, lighten(coat.eye, 0.36)], [0.6, coat.eye], [1, darken(coat.eye, 0.24)]], { cx: 0.42, cy: 0.36, r: 0.72 })}
  </defs>
  ${earsFor(build, coat, { scale: opts.earScale || 1 })}
  ${isMonkey ? `<ellipse cx="0" cy="2" rx="36" ry="34" fill="${mix(coat.base, coat.belly, 0.7)}"/>` : ''}
  <ellipse cx="0" cy="0" rx="40" ry="38.5" fill="url(#${headGrad})" stroke="${outline}" stroke-width="${outlineW}"/>
  ${headMarkings(marks, coat, headClip)}
  <!-- soft modelling: light from above, shadow underneath -->
  <g clip-path="url(#${headClip})">
    <ellipse cx="-22" cy="-14" rx="17" ry="21" fill="#ffffff" opacity="0.12"/>
    <ellipse cx="0" cy="30" rx="34" ry="16" fill="${darken(coat.base, 0.4)}" opacity="0.12"/>
    <path d="M -22 -30 q 22 -12 44 2" stroke="${lighten(coat.base, 0.55)}" stroke-width="7" fill="none" opacity="0.14"/>
    <path d="M -34 4 q 6 16 20 22" stroke="${darken(coat.base, 0.35)}" stroke-width="8" fill="none" opacity="0.08"/>
  </g>
  <!-- ears that sit in front of the skull -->
  ${build.ear === 'floppy' || build.ear === 'round' ? earsFor(build, coat, { front: true, scale: opts.earScale || 1 }) : ''}
  <!-- muzzle, with a bridge shadow and a soft chin -->
  <ellipse cx="0" cy="${muzzleY}" rx="${mx}" ry="${my}" fill="url(#${muzzleGrad})" opacity="0.98"/>
  <path d="M ${-mx * 0.55} ${muzzleY - my * 0.7} q ${mx * 0.55} ${-my * 0.42} ${mx * 1.1} 0"
    stroke="${darken(muzzleFill, 0.22)}" stroke-width="1.2" fill="none" opacity="0.32"/>
  <ellipse cx="0" cy="${muzzleY + my * 0.78}" rx="${mx * 0.42}" ry="${my * 0.2}" fill="${lighten(coat.belly, 0.3)}" opacity="0.55"/>
  <!-- cheeks -->
  <ellipse cx="-24" cy="10" rx="10" ry="7" fill="${lighten(coat.base, 0.16)}" opacity="0.4"/>
  <ellipse cx="24" cy="10" rx="10" ry="7" fill="${lighten(coat.base, 0.16)}" opacity="0.4"/>
  <ellipse cx="-25" cy="14" rx="6" ry="4" fill="#e8a0a0" opacity="0.22"/>
  <ellipse cx="25" cy="14" rx="6" ry="4" fill="#e8a0a0" opacity="0.22"/>
  ${fluffy ? `<path d="M -37 2 l -7 3 l 6 4 l -6 4" stroke="${lighten(coat.base, 0.24)}" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.45"/>
    <path d="M 37 2 l 7 3 l -6 4 l 6 4" stroke="${lighten(coat.base, 0.24)}" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.45"/>` : ''}
  <!-- eyes -->
  ${eyeShape(-eyeX, eyeY, eyeR, coat.eye, { style: eyeStyle, kind, gid: eyeGrad })}
  ${eyeShape(eyeX, eyeY, eyeR, coat.eye, { style: eyeStyle, kind, gid: eyeGrad })}
  ${eyeStyle === 'open' || eyeStyle === 'sad' ? `<path d="M ${-eyeX - 8.4} ${eyeY - 7.2} q 8.4 -3.4 16.8 0" stroke="${dark}" stroke-width="1.5" fill="none" opacity="0.16"/>
    <path d="M ${eyeX - 8.4} ${eyeY - 7.2} q 8.4 -3.4 16.8 0" stroke="${dark}" stroke-width="1.5" fill="none" opacity="0.16"/>` : ''}
  ${brows ? `<path d="M ${-eyeX - 7} ${eyeY - 15} Q ${-eyeX} ${eyeY - 19} ${-eyeX + 7} ${eyeY - 15}"
      stroke="${dark}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.45"/>
    <path d="M ${eyeX - 7} ${eyeY - 15} Q ${eyeX} ${eyeY - 19} ${eyeX + 7} ${eyeY - 15}"
      stroke="${dark}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.45"/>` : ''}
  <!-- nose + mouth -->
  ${noseShape(0, muzzleY - my * 0.34, isCat ? 4.4 : 5.4, coat.nose)}
  ${mouthShape(0, muzzleY + my * 0.1, Math.min(9, mx * 0.5), mouthStyle, dark)}
  ${isCat ? whiskers(mx, muzzleY, darken(coat.base, 0.45)) : ''}
  ${isMonkey ? `<path d="M ${-mx - 2} ${8 + my * 0.32} q ${mx + 2} ${-my * 0.5} ${(mx + 2) * 2} 0"
      stroke="${darken(coat.belly, 0.16)}" stroke-width="1.5" fill="none" opacity="0.35"/>` : ''}
  ${accessorySVG(opts.accessory === 'flower' ? 'flower' : null, coat, { cx: 0, neckY: 30 })}`;
}

function whiskers(mx, my, colour) {
  const s = `stroke="${colour}" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.5"`;
  return `
    <path d="M ${-mx * 0.7} ${my - 2} L ${-mx * 2.3} ${my - 8}" ${s}/>
    <path d="M ${-mx * 0.7} ${my + 2} L ${-mx * 2.4} ${my + 2}" ${s}/>
    <path d="M ${-mx * 0.7} ${my + 6} L ${-mx * 2.2} ${my + 11}" ${s}/>
    <path d="M ${mx * 0.7} ${my - 2} L ${mx * 2.3} ${my - 8}" ${s}/>
    <path d="M ${mx * 0.7} ${my + 2} L ${mx * 2.4} ${my + 2}" ${s}/>
    <path d="M ${mx * 0.7} ${my + 6} L ${mx * 2.2} ${my + 11}" ${s}/>`;
}

/* ---------------------------------------------------------------- tail */

function tailFor(build, coat) {
  const t = build.tail;
  const col = coat.mark ? darken(coat.mark, 0.08) : darken(coat.base, 0.12);
  const light = lighten(col, 0.2);
  const base = 'M 132 142';
  switch (t) {
    case 'fluff':
      return `<g class="tail-wag" style="transform-origin:132px 140px">
        <path d="${base} C 160 142 170 122 166 100 C 164 88 156 84 151 90 C 145 97 150 106 156 107"
          stroke="${col}" stroke-width="18" stroke-linecap="round" fill="none"/>
        <path d="${base} C 160 142 170 122 166 100 C 164 88 156 84 151 90"
          stroke="${light}" stroke-width="7" stroke-linecap="round" fill="none" opacity="0.5"/></g>`;
    case 'feather':
      return `<g class="tail-wag" style="transform-origin:132px 140px">
        <path d="${base} C 158 138 166 116 160 94" stroke="${col}" stroke-width="14" stroke-linecap="round" fill="none"/>
        <path d="M 152 104 q 14 -4 16 10 q -12 8 -18 -2 Z" fill="${light}" opacity="0.55"/></g>`;
    case 'ring':
      return `<g class="tail-wag" style="transform-origin:132px 140px">
        <path d="${base} C 164 146 176 120 168 98 C 162 82 144 82 142 96 C 140 108 154 112 160 104"
          stroke="${col}" stroke-width="9" stroke-linecap="round" fill="none"/>
        <path d="${base} C 164 146 176 120 168 98"
          stroke="${light}" stroke-width="3.2" stroke-linecap="round" fill="none" opacity="0.4"/></g>`;
    case 'whip':
      return `<g class="tail-wag" style="transform-origin:132px 142px">
        <path d="${base} C 154 142 160 126 158 110" stroke="${col}" stroke-width="9" stroke-linecap="round" fill="none"/>
        <circle cx="158" cy="109" r="4.6" fill="${col}"/></g>`;
    case 'curl':
      return `<g class="tail-wag" style="transform-origin:132px 142px">
        <path d="${base} C 150 142 154 126 150 114 C 144 104 138 106 136 116 C 134 126 146 130 150 120"
          stroke="${col}" stroke-width="10" stroke-linecap="round" fill="none"/></g>`;
    default: // wag
      return `<g class="tail-wag" style="transform-origin:132px 140px">
        <path d="${base} C 158 142 164 120 156 100" stroke="${col}" stroke-width="12" stroke-linecap="round" fill="none"/>
        <path d="${base} C 158 142 164 120 156 100" stroke="${light}" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.4"/></g>`;
  }
}

/* ---------------------------------------------------------------- full pet */

const GEO = { cx: 100, ground: 186, headY: 84, headR: 40 };

function escAttr(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function petSVG(breed, opts = {}) {
  const stageId = opts.stageId || 'adult';
  const st = stageShape(stageId);
  const mood = opts.mood || 'content';
  const coat = breed.coat;
  const build = breed.build;
  const marks = breed.marks || 'none';
  const scruffy = clamp01(opts.scruffy || 0);
  const dirt = clamp01(opts.dirt != null ? opts.dirt : 0);
  const SID = nid();
  const bodyClip = `${SID}b`;
  const acc = opts.accessory || null;
  const fluffy = build.tail === 'fluff' || build.ear === 'floppy' || build.ear === 'tufted';

  const cx = GEO.cx;
  const ground = GEO.ground;
  const halfW = 34;
  const top = 124;
  const bottom = 182;
  const headY = 86;
  const headScale = st.head;
  const dark = darken(coat.base, 0.2);

  const bodyPath = `M ${cx - halfW} ${top + 12}
    C ${cx - halfW - 3} ${top + 34}, ${cx - halfW - 5} ${bottom - 16}, ${cx - halfW - 2} ${bottom - 2}
    Q ${cx - halfW + 8} ${bottom + 2} ${cx - 12} ${bottom + 2}
    L ${cx + 12} ${bottom + 2}
    Q ${cx + halfW - 8} ${bottom + 2} ${cx + halfW + 2} ${bottom - 2}
    C ${cx + halfW + 5} ${bottom - 16}, ${cx + halfW + 3} ${top + 34}, ${cx + halfW} ${top + 12}
    C ${cx + 22} ${top - 4}, ${cx - 22} ${top - 4}, ${cx - halfW} ${top + 12} Z`;

  const geo = { cx, top, bottom, halfW, ground, neckY: top + 4 };

  const scruffTufts = scruffy > 0.32 ? `
    <path d="M ${cx - halfW + 2} ${top + 30} l -7 -4 l 3 7 l -6 2" stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.6"/>
    <path d="M ${cx + halfW - 2} ${top + 34} l 7 -4 l -3 7 l 6 2" stroke="${dark}" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.6"/>` : '';

  const dirtSpots = dirt > 0.14 ? `
    <ellipse cx="${cx - 12}" cy="${top + 38}" rx="${13 * dirt + 5}" ry="${7 * dirt + 3}" fill="#8a6a45" opacity="${0.16 + dirt * 0.26}"/>
    <ellipse cx="${cx + 14}" cy="${top + 22}" rx="${9 * dirt + 4}" ry="${6 * dirt + 3}" fill="#8a6a45" opacity="${0.13 + dirt * 0.22}"/>` : '';

  const bodyGrad = `${SID}bg`;
  const bellyGrad = `${SID}bl`;
  const shadowGrad = `${SID}sh`;
  const bodyOutline = (() => {
    const l = (0.299 * hexToRgb(coat.base)[0] + 0.587 * hexToRgb(coat.base)[1] + 0.114 * hexToRgb(coat.base)[2]) / 255;
    return l < 0.34 ? lighten(coat.base, 0.4) : l > 0.72 ? darken(coat.base, 0.42) : darken(coat.base, 0.2);
  })();

  return `<svg class="pet-svg" viewBox="0 0 200 200" role="img" aria-label="${escAttr(opts.label || breed.name || 'A pet')}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="${shadowGrad}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#4b3b28" stop-opacity="0.34"/>
      <stop offset="55%" stop-color="#4b3b28" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#4b3b28" stop-opacity="0"/>
    </radialGradient>
    ${linGrad(bodyGrad, [[0, lighten(coat.base, 0.24)], [0.5, coat.base], [1, darken(coat.base, 0.2)]], { x1: 0.2, y1: 0, x2: 0.8, y2: 1 })}
    ${linGrad(bellyGrad, [[0, lighten(coat.belly, 0.2)], [1, darken(coat.belly, 0.04)]], { x1: 0.3, y1: 0, x2: 0.7, y2: 1 })}
    ${linGrad(`${SID}lg`, [[0, lighten(coat.base, 0.14)], [1, darken(coat.base, 0.18)]], { x1: 0.1, y1: 0, x2: 0.9, y2: 1 })}
    <clipPath id="${bodyClip}"><path d="${bodyPath}"/></clipPath>
  </defs>
  <g transform="translate(${cx} ${ground}) scale(${st.s * (build.size || 1)}) translate(${-cx} ${-ground})">
    <ellipse cx="${cx}" cy="${ground + 3}" rx="${halfW * 1.5}" ry="10.5" fill="url(#${shadowGrad})"/>
    <ellipse cx="${cx}" cy="${ground}" rx="${halfW * 0.94}" ry="5.6" fill="#3a2a1a" opacity="0.22"/>
    ${tailFor(build, coat)}
    <g class="pet-body">
      <g class="breathe">
        <!-- rear haunches, set behind the body -->
        <ellipse cx="${cx + halfW * 0.66}" cy="${bottom - 14}" rx="18.5" ry="16" fill="${darken(coat.base, 0.08)}" stroke="${bodyOutline}" stroke-width="1"/>
        <ellipse cx="${cx - halfW * 0.66}" cy="${bottom - 14}" rx="18.5" ry="16" fill="${darken(coat.base, 0.08)}" stroke="${bodyOutline}" stroke-width="1"/>
        <ellipse cx="${cx + halfW * 0.6}" cy="${bottom - 20}" rx="10" ry="7" fill="${lighten(coat.base, 0.18)}" opacity="0.35"/>
        <ellipse cx="${cx - halfW * 0.6}" cy="${bottom - 20}" rx="10" ry="7" fill="${lighten(coat.base, 0.18)}" opacity="0.35"/>
        <!-- body -->
        <path d="${bodyPath}" fill="url(#${bodyGrad})" stroke="${bodyOutline}" stroke-width="1.4"/>
        ${bodyMarkings(marks, coat, bodyClip, geo)}
        <!-- modelling inside the silhouette: rim light, belly shade, fur grain -->
        <g clip-path="url(#${bodyClip})">
          <ellipse cx="${cx - halfW + 5}" cy="${top + 30}" rx="11" ry="32" fill="${lighten(coat.base, 0.4)}" opacity="0.2"/>
          <ellipse cx="${cx + halfW - 4}" cy="${top + 34}" rx="9" ry="30" fill="${darken(coat.base, 0.4)}" opacity="0.1"/>
          <ellipse cx="${cx}" cy="${bottom - 2}" rx="${halfW}" ry="15" fill="${darken(coat.base, 0.45)}" opacity="0.12"/>
          <g stroke="${darken(coat.base, 0.34)}" stroke-width="0.8" opacity="0.14" fill="none">
            <path d="M ${cx - 20} ${top + 40} q 4 8 2 16"/>
            <path d="M ${cx - 12} ${top + 44} q 3 9 1 14"/>
            <path d="M ${cx + 20} ${top + 42} q -4 8 -2 15"/>
          </g>
        </g>
        <!-- chest bib with a soft fur edge -->
        <ellipse cx="${cx}" cy="${top + 28}" rx="19.5" ry="24" fill="url(#${bellyGrad})" opacity="0.96"/>
        <ellipse cx="${cx}" cy="${top + 20}" rx="13" ry="13" fill="#ffffff" opacity="0.14"/>
        <path d="M ${cx - 16} ${top + 36} q 3 8 6 3 q 2 7 5 1 q 3 6 5 0 q 3 6 5 -1 q 2 5 5 -3"
          stroke="${lighten(coat.belly, 0.16)}" stroke-width="2" fill="none" opacity="0.45"/>
        <!-- front legs -->
        <rect x="${cx - 19}" y="${top + 34}" width="${13}" height="${bottom - top - 30}" rx="6.5" fill="url(#${SID}lg)" stroke="${darken(coat.base, 0.14)}" stroke-width="1"/>
        <rect x="${cx + 6}" y="${top + 34}" width="13" height="${bottom - top - 30}" rx="6.5" fill="url(#${SID}lg)" stroke="${darken(coat.base, 0.14)}" stroke-width="1"/>
        <path d="M ${cx - 16.5} ${top + 42} v ${bottom - top - 52} M ${cx + 8.5} ${top + 42} v ${bottom - top - 52}"
          stroke="${lighten(coat.base, 0.32)}" stroke-width="1.6" opacity="0.3"/>
        <!-- paws, with toes -->
        <ellipse cx="${cx - 12.5}" cy="${bottom - 2}" rx="9.4" ry="5.2" fill="${lighten(coat.belly, 0.14)}"/>
        <ellipse cx="${cx + 12.5}" cy="${bottom - 2}" rx="9.4" ry="5.2" fill="${lighten(coat.belly, 0.14)}"/>
        <path d="M ${cx - 16.4} ${bottom - 3} v 3.6 M ${cx - 12.5} ${bottom - 4.4} v 4.8 M ${cx - 8.8} ${bottom - 3} v 3.6
          M ${cx + 8.8} ${bottom - 3} v 3.6 M ${cx + 12.5} ${bottom - 4.4} v 4.8 M ${cx + 16.4} ${bottom - 3} v 3.6"
          stroke="${darken(coat.base, 0.24)}" stroke-width="0.9" opacity="0.28" stroke-linecap="round"/>
        ${fluffy ? `<path d="M ${cx - halfW - 1} ${top + 22} l -6 -3 l 3 7 l -7 3" stroke="${darken(coat.base, 0.3)}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.26"/>
        <path d="M ${cx + halfW + 1} ${top + 26} l 6 -3 l -3 7 l 7 3" stroke="${darken(coat.base, 0.3)}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.26"/>` : ''}
        <ellipse cx="${cx}" cy="${top + 4}" rx="24" ry="9" fill="${darken(coat.base, 0.4)}" opacity="0.18"/>
        ${scruffTufts}
        ${dirtSpots}
      </g>
      <g class="pet-head" transform="translate(${cx} ${headY}) scale(${headScale})">
        ${headGroup(breed, coat, {
          sid: SID, mood, sleeping: opts.sleeping, expression: opts.expression,
          accessory: acc, earScale: st.ear,
        })}
      </g>
    </g>
    ${accessorySVG(acc === 'flower' ? null : acc, coat, geo)}
  </g>
</svg>`;
}

/* ---------------------------------------------------------------- avatar */

export function petHeadSVG(breed, opts = {}) {
  const st = stageShape(opts.stageId || 'adult');
  const SID = nid();
  return `<svg viewBox="-62 -62 124 124" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g transform="scale(${1.02 * (breed.build.size || 1)}) translate(0 4)">
      ${headGroup(breed, breed.coat, {
        sid: SID,
        mood: opts.mood || 'content',
        sleeping: opts.sleeping,
        accessory: opts.accessory || null,
        earScale: st.ear * 0.94,
      })}
    </g>
  </svg>`;
}

export function breedPortrait(breed, opts = {}) {
  return petSVG(breed, { stageId: opts.stageId || 'adult', mood: opts.mood || 'happy', label: breed.name, ...opts });
}

export function petAppearance(pet) {
  return pet && pet.breed ? pet.breed : null;
}
