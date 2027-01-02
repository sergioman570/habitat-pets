/* Habitat Pets — scene backgrounds.
   Three places, each lit by the real clock (dawn / day / dusk / night).
   Everything is drawn in SVG: layered sky, light shafts, wood grain, woven
   rugs, plants and weather, so the room feels like somewhere rather than a
   backdrop behind a pet. */

import { FURNISHINGS, ROOM_SPOTS } from './roster.js';

const PHASE = {
  dawn: { label: 'Dawn', sky: ['#f6d3b4', '#fbe9d2'], sun: '#f3b06a', sunY: 0.62, light: 0.55, stars: 0, floorTint: 0.1, shaft: 0.16 },
  day: { label: 'Day', sky: null, sun: '#f7d98a', sunY: 0.24, light: 1, stars: 0, floorTint: 0, shaft: 0.2 },
  dusk: { label: 'Dusk', sky: ['#e8b7a0', '#e0c9b4'], sun: '#e08f5c', sunY: 0.58, light: 0.72, stars: 0.15, floorTint: 0.22, shaft: 0.1 },
  night: { label: 'Night', sky: ['#2c3c55', '#4a5a72'], sun: '#dfe7f2', sunY: 0.22, light: 0.34, stars: 1, floorTint: 0.24, shaft: 0.04 },
};

export function clockPhase(date = new Date(), demoMinuteOfDay) {
  const h = demoMinuteOfDay != null ? demoMinuteOfDay / 60 : date.getHours() + date.getMinutes() / 60;
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 20.5) return 'dusk';
  return 'night';
}

export function phaseMeta(phase) {
  return PHASE[phase] || PHASE.day;
}

function stars(count, w, h, ox = 0, oy = 0) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = ox + ((i * 71.3 + 13) % 100) / 100 * w;
    const y = oy + ((i * 37.7 + 7) % 40) / 100 * h;
    const r = 0.7 + ((i * 13) % 10) / 14;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fdf8e8" opacity="${(0.32 + ((i * 7) % 10) / 18).toFixed(2)}"/>`;
    if (i % 7 === 0) {
      s += `<path d="M${x.toFixed(1)} ${(y - r * 2.4).toFixed(1)} v${(r * 4.8).toFixed(1)} M${(x - r * 2.4).toFixed(1)} ${y.toFixed(1)} h${(r * 4.8).toFixed(1)}" stroke="#fdf8e8" stroke-width="0.7" opacity="0.4"/>`;
    }
  }
  return s;
}

function clouds(w, h, phase, tint = '#ffffff') {
  const op = phase === 'night' ? 0.1 : phase === 'dusk' ? 0.4 : 0.72;
  const shade = phase === 'night' ? '#8fa4c0' : '#cfd9df';
  const c = [
    [0.18, 0.16, 22], [0.62, 0.1, 18], [0.86, 0.22, 15],
  ];
  return c.map(([px, py, r]) => `
    <g opacity="${op}">
      <ellipse cx="${px * w}" cy="${(py * h) + r * 0.24}" rx="${r * 0.94}" ry="${r * 0.4}" fill="${shade}" opacity="0.5"/>
      <ellipse cx="${px * w}" cy="${py * h}" rx="${r}" ry="${r * 0.52}" fill="${tint}"/>
      <ellipse cx="${px * w + r * 0.6}" cy="${py * h + r * 0.12}" rx="${r * 0.7}" ry="${r * 0.4}" fill="${tint}"/>
      <ellipse cx="${px * w - r * 0.55}" cy="${py * h + r * 0.16}" rx="${r * 0.6}" ry="${r * 0.36}" fill="${tint}"/>
      <ellipse cx="${px * w - r * 0.2}" cy="${py * h - r * 0.2}" rx="${r * 0.42}" ry="${r * 0.3}" fill="#ffffff" opacity="0.7"/>
    </g>`).join('');
}

function butterflies(w, h, phase) {
  if (phase === 'night') return '';
  const items = [[0.2, 0.62, 1], [0.72, 0.5, -1], [0.56, 0.7, 1]];
  return items.map(([px, py, dir]) => `
    <g transform="translate(${px * w} ${py * h}) rotate(${dir * 18})" opacity="0.82">
      <ellipse cx="-3" cy="0" rx="3.4" ry="2.2" fill="#f6e6c8"/>
      <ellipse cx="3" cy="0" rx="3.4" ry="2.2" fill="#f0d8b4"/>
      <ellipse cx="-3" cy="-0.4" rx="1.8" ry="1.1" fill="#fffdf6" opacity="0.7"/>
      <rect x="-0.5" y="-3" width="1" height="6" rx="0.5" fill="#8a6a45"/>
      <path d="M0 -3 l-1.6 -2.6 M0 -3 l1.6 -2.6" stroke="#8a6a45" stroke-width="0.6" fill="none"/>
    </g>`).join('');
}

/* ---------------------------------------------------------------- seasons */
/* The year turns, and every room turns with it: new colours on the walls,
   the floor and the sky, and the weather of the season brought inside. */

const SEASON_SCENE = {
  spring: {
    home: { wall: '#f3e4d6', floor: '#d8b98f', accent: '#d98a92', detail: '#8fb46b', sky: ['#d3e9ef', '#f2f0df'] },
    garden: { sky: ['#c6e4f0', '#f1f3d7'], floor: '#b2c884', accent: '#d98a92', detail: '#e8b04b' },
    nook: { wall: '#d6d9da', floor: '#8f8272', accent: '#c48fb8', detail: '#d98a92', sky: ['#a8bfca', '#d3dbdd'] },
  },
  summer: {
    home: { wall: '#f6e7c6', floor: '#d8b27e', accent: '#d9723f', detail: '#7a9a5c', sky: ['#b6e1f2', '#f0f1d2'] },
    garden: { sky: ['#a9dcf1', '#eaf2c2'], floor: '#9fbd76', accent: '#e0902f', detail: '#f0c352' },
    nook: { wall: '#d4d5cd', floor: '#8e7e6c', accent: '#7fa9c4', detail: '#e8b04b', sky: ['#a8c2cc', '#e0e6da'] },
  },
  autumn: {
    home: { wall: '#eed9bd', floor: '#cba066', accent: '#c96b4a', detail: '#c98f3a', sky: ['#ecd2b0', '#f5e7ce'] },
    garden: { sky: ['#d8c8ae', '#f2e3c4'], floor: '#bda06a', accent: '#c96b4a', detail: '#d99a45' },
    nook: { wall: '#cdc6bc', floor: '#86705f', accent: '#c96b4a', detail: '#c98f3a', sky: ['#a8a59d', '#d6cdbd'] },
  },
  winter: {
    home: { wall: '#e7e4de', floor: '#cbb99f', accent: '#7fa9c4', detail: '#9a8f7a', sky: ['#c3d6e6', '#eef2f4'] },
    garden: { sky: ['#c9dbe8', '#eef3f5'], floor: '#dfe4e4', accent: '#7fa9c4', detail: '#c6d2da' },
    nook: { wall: '#d3d6db', floor: '#867d72', accent: '#7fa9c4', detail: '#9fb3c4', sky: ['#a9bccd', '#d9e2e9'] },
  },
};

function seasonOfDate(d) {
  const m = d.getMonth();
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

function scatter(count, fn) {
  const list = [];
  for (let i = 0; i < count; i++) list.push(fn(i));
  return list;
}

const LEAF_COLS = ['#c9752f', '#b8562c', '#d99a3a', '#8f5a2c'];

function leaf(x, y, size, colour, angle) {
  return `<g transform="translate(${x} ${y}) rotate(${angle})" opacity="0.88">
    <ellipse cx="0" cy="0" rx="${size}" ry="${size * 0.52}" fill="${colour}"/>
    <path d="M${-size * 0.82} 0 H ${size * 0.82}" stroke="#7a4a22" stroke-width="0.9" opacity="0.5"/>
  </g>`;
}

function butterfly(x, y, tilt, a = '#f7d98a', b = '#f2b95c') {
  return `<g transform="translate(${x} ${y}) rotate(${tilt})" opacity="0.88">
    <ellipse cx="-4" cy="0" rx="5" ry="3.2" fill="${a}"/><ellipse cx="4" cy="0" rx="5" ry="3.2" fill="${b}"/>
    <rect x="-0.6" y="-4" width="1.2" height="8" rx="0.6" fill="#7a5a3a"/>
  </g>`;
}

/* the decoration of the season, drawn on top of the room before the evening
   light settles over it */
function seasonDecor(where, season, phase) {
  const night = phase === 'night';
  if (where === 'home') {
    if (season === 'spring') {
      return `<g>
        <path d="M282 64 q -26 8 -44 28" stroke="#8a6a4a" stroke-width="3" fill="none" opacity="0.8"/>
        ${scatter(6, (i) => `<circle cx="${236 + (i % 3) * 9 + (i > 2 ? 6 : 0)}" cy="${86 + Math.floor(i / 3) * 10 - (i % 2) * 5}" r="${4.4 + (i % 3)}" fill="${i % 2 ? '#f4b6c2' : '#f8d3da'}" opacity="0.92"/>`).join('')}
        ${scatter(8, (i) => {
          const x = 46 + ((i * 53 + 17) % 300);
          const y = 44 + ((i * 37 + 11) % 150);
          return `<ellipse cx="${x}" cy="${y}" rx="4.2" ry="2.4" fill="${i % 2 ? '#f6bcc8' : '#fbdfe4'}" opacity="0.8" transform="rotate(${(i * 43) % 180} ${x} ${y})"/>`;
        }).join('')}
        <g>
          <rect x="292" y="196" width="20" height="20" rx="3" fill="#d98a92" opacity="0.9"/>
          <path d="M302 196 v-16 M302 186 q -8 -8 -11 -15 M302 188 q 8 -6 12 -13" stroke="#6f8c5c" stroke-width="2" fill="none"/>
          <circle cx="290" cy="170" r="5" fill="#f4b6c2"/><circle cx="314" cy="172" r="5" fill="#f8d3da"/><circle cx="302" cy="164" r="5.5" fill="#f0a3b4"/>
        </g>
      </g>`;
    }
    if (season === 'summer') {
      return `<g>
        <path d="M132 156 L282 156 L340 250 L74 250 Z" fill="#ffe9a8" opacity="0.16"/>
        <path d="M190 156 L282 156 L340 250 L242 250 Z" fill="#ffe9a8" opacity="0.14"/>
        ${butterfly(84, 76, -12)}${butterfly(160, 60, 14, '#fbe9b8', '#f5c16a')}${butterfly(320, 96, 18, '#f6dfa0', '#e8a45a')}
        <g>
          <path d="M36 214 h30 l-4 22 h-22 Z" fill="#d9723f" opacity="0.9"/>
          <path d="M51 214 v-24 M51 200 q -10 -6 -14 -14 M51 202 q 10 -6 14 -12 M51 194 v-12" stroke="#6f8c5c" stroke-width="2.6" fill="none"/>
          <ellipse cx="36" cy="184" rx="9" ry="5" fill="#7d9a6b" transform="rotate(-24 36 184)"/>
          <ellipse cx="66" cy="190" rx="9" ry="5" fill="#8aa877" transform="rotate(22 66 190)"/>
          <ellipse cx="51" cy="178" rx="8" ry="5" fill="#6f8c5c"/>
        </g>
      </g>`;
    }
    if (season === 'autumn') {
      return `<g>
        ${scatter(9, (i) => {
          const x = 40 + ((i * 61 + 23) % 320);
          const y = 178 + ((i * 29 + 7) % 66);
          return leaf(x, y, 5.4, LEAF_COLS[i % 4], (i * 37) % 180);
        }).join('')}
        ${scatter(5, (i) => leaf(150 + i * 28, 148 - (i % 2) * 8, 4.6, LEAF_COLS[(i + 1) % 4], i * 28)).join('')}
        <path d="M118 152 q 30 -9 66 -2 q 34 -8 70 4 v 3 h -136 Z" fill="#b8562c" opacity="0.4"/>
      </g>`;
    }
    if (season === 'winter') {
      return `<g>
        <path d="M118 140 q 36 -10 66 -2 q 30 -10 98 4 v 12 h -164 Z" fill="#f2f6f8" opacity="0.92"/>
        ${scatter(10, (i) => `<circle cx="${130 + ((i * 31) % 146)}" cy="${36 + ((i * 41) % 96)}" r="${1 + (i % 3) * 0.5}" fill="#ffffff" opacity="0.85"/>`).join('')}
        <path d="M118 26 h 28 v 24 q -20 2 -28 -14 Z" fill="#ffffff" opacity="0.42"/>
        <path d="M282 154 h -28 v -24 q 20 -2 28 14 Z" fill="#ffffff" opacity="0.42"/>
        ${scatter(4, (i) => `<path d="M${128 + i * 6} ${34 + i * 6} l 10 4 M${128 + i * 6} ${34 + i * 6} l 4 -9" stroke="#ffffff" stroke-width="1.2" opacity="0.55" fill="none"/>`).join('')}
        <g>
          <path d="M64 222 q 32 -18 64 0 q -8 12 -32 12 q -24 0 -32 -12 Z" fill="#c96b4a" opacity="0.9"/>
          <path d="M72 220 q 24 -12 48 0" stroke="#f7e7d4" stroke-width="3" fill="none" opacity="0.8"/>
          <path d="M80 217 q 16 -8 32 0" stroke="#f7e7d4" stroke-width="3" fill="none" opacity="0.6"/>
        </g>
      </g>`;
    }
    return '';
  }

  if (where === 'garden') {
    if (season === 'spring') {
      return `<g>
        ${scatter(10, (i) => {
          const cx = i < 6 ? 330 : 186;
          const cy = i < 6 ? 134 : 130;
          const ang = (i * 61) % 360;
          const rad = 14 + (i % 3) * 8;
          const x = cx + Math.cos(ang * Math.PI / 180) * rad;
          const y = cy + Math.sin(ang * Math.PI / 180) * rad * 0.8;
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(3.4 + (i % 3)).toFixed(1)}" fill="${i % 2 ? '#f6bcc8' : '#fbe1e7'}" opacity="0.92"/>`;
        }).join('')}
        ${scatter(8, (i) => {
          const x = 20 + ((i * 59 + 13) % 360);
          const y = 30 + ((i * 43 + 19) % 150);
          return `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.2" fill="#f8c9d3" opacity="0.85" transform="rotate(${(i * 33) % 180} ${x} ${y})"/>`;
        }).join('')}
        ${scatter(4, (i) => `<circle cx="${60 + i * 88}" cy="${210 + (i % 2) * 12}" r="4.4" fill="${['#f0a3b4', '#f7d98a', '#fbf1dd', '#dba6e0'][i % 4]}" opacity="0.9"/>`).join('')}
      </g>`;
    }
    if (season === 'summer') {
      return `<g>
        <circle cx="316" cy="60" r="26" fill="#ffe9a8" opacity="0.28"/>
        ${scatter(12, (i) => {
          const x = 14 + i * 32;
          const y = 196 + (i % 3) * 8;
          return `<path d="M${x} ${y} l-3 -12 M${x + 4} ${y} l1 -14 M${x + 8} ${y} l4 -10" stroke="#6f8c5c" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>`;
        }).join('')}
        ${scatter(5, (i) => butterfly(40 + i * 74, 54 + (i % 3) * 26, i % 2 ? 16 : -14)).join('')}
      </g>`;
    }
    if (season === 'autumn') {
      return `<g>
        <circle cx="330" cy="134" r="34" fill="#c9752f" opacity="0.95"/>
        <circle cx="308" cy="148" r="22" fill="#d99a3a" opacity="0.95"/>
        <circle cx="352" cy="148" r="20" fill="#b8562c" opacity="0.95"/>
        <circle cx="322" cy="116" r="16" fill="#dba14a" opacity="0.9"/>
        <circle cx="186" cy="130" r="15" fill="#c9752f" opacity="0.85"/>
        <circle cx="198" cy="136" r="10" fill="#b8562c" opacity="0.85"/>
        ${scatter(10, (i) => leaf(20 + ((i * 61 + 17) % 360), 40 + ((i * 43 + 9) % 170), 4.8, LEAF_COLS[i % 4], (i * 41) % 180)).join('')}
        <ellipse cx="70" cy="228" rx="46" ry="11" fill="#b8562c" opacity="0.6"/>
        <ellipse cx="330" cy="236" rx="50" ry="11" fill="#c9752f" opacity="0.55"/>
      </g>`;
    }
    if (season === 'winter') {
      return `<g>
        <path d="M0 172 q 60 -12 120 0 q 70 -14 140 0 q 70 -12 140 0 V 260 H 0 Z" fill="#eef3f6" opacity="0.94"/>
        <circle cx="330" cy="134" r="34" fill="#c8d6dc" opacity="0.95"/>
        <circle cx="308" cy="148" r="22" fill="#d7e3e8" opacity="0.95"/>
        <circle cx="352" cy="148" r="20" fill="#bfced5" opacity="0.95"/>
        <circle cx="322" cy="116" r="16" fill="#e4edf1" opacity="0.95"/>
        <circle cx="186" cy="130" r="15" fill="#cfdce2" opacity="0.9"/>
        <circle cx="198" cy="136" r="10" fill="#bfced5" opacity="0.9"/>
        <circle cx="330" cy="106" r="12" fill="#ffffff" opacity="0.8"/>
        <circle cx="186" cy="122" r="8" fill="#ffffff" opacity="0.75"/>
        ${scatter(18, (i) => `<circle cx="${(i * 67 + 17) % 400}" cy="${(i * 41 + 9) % 230}" r="${(1.2 + (i % 3) * 0.6).toFixed(1)}" fill="#ffffff" opacity="0.85"/>`).join('')}
        ${scatter(6, (i) => `<path d="M${40 + i * 62} 206 l -4 -10 M${44 + i * 62} 206 l 2 -12" stroke="#8fa07a" stroke-width="1.4" opacity="0.5"/>`).join('')}
      </g>`;
    }
    return '';
  }

  if (where === 'nook') {
    if (season === 'spring') {
      return `<g>
        <path d="M96 150 q 26 -14 52 -26" stroke="#8a6a4a" stroke-width="3" fill="none" opacity="0.75"/>
        ${scatter(7, (i) => `<circle cx="${118 + (i % 4) * 10}" cy="${116 + Math.floor(i / 4) * 10 - (i % 2) * 4}" r="${4 + (i % 3)}" fill="${i % 2 ? '#f4b6c2' : '#fbe1e7'}" opacity="0.92"/>`).join('')}
        ${scatter(5, (i) => `<ellipse cx="${120 + i * 46}" cy="${56 + (i % 3) * 32}" rx="4.4" ry="2.6" fill="#f8c9d3" opacity="0.8" transform="rotate(${i * 35} ${120 + i * 46} ${56 + (i % 3) * 32})"/>`).join('')}
        <g>
          <rect x="236" y="146" width="20" height="18" rx="3" fill="#d98a92" opacity="0.9"/>
          <path d="M246 146 v-12 M246 138 q -7 -6 -10 -12 M246 140 q 7 -5 10 -11" stroke="#6f8c5c" stroke-width="2" fill="none"/>
          <circle cx="236" cy="124" r="5" fill="#f4b6c2"/><circle cx="256" cy="126" r="5" fill="#f8d3da"/><circle cx="246" cy="118" r="5" fill="#f0a3b4"/>
        </g>
      </g>`;
    }
    if (season === 'summer') {
      return `<g>
        <circle cx="262" cy="62" r="24" fill="#ffe9a8" opacity="0.3"/>
        <path d="M96 72 L214 60 L214 112 L96 120 Z" fill="#ffe9a8" opacity="0.16"/>
        ${butterfly(150, 84, -12)}${butterfly(228, 110, 16, '#fbe9b8', '#f5c16a')}
        <g>
          <path d="M262 148 h 14 v 20 h -14 Z" fill="#e8f3f6" opacity="0.85"/>
          <path d="M266 146 l 5 -16" stroke="#d98a92" stroke-width="2" stroke-linecap="round"/>
          <ellipse cx="269" cy="148" rx="7" ry="2.4" fill="#bfe0ec" opacity="0.9"/>
        </g>
      </g>`;
    }
    if (season === 'autumn') {
      return `<g>
        ${scatter(6, (i) => leaf(110 + ((i * 53 + 11) % 190), 40 + ((i * 31 + 7) % 100), 5, LEAF_COLS[i % 4], (i * 37) % 180)).join('')}
        ${scatter(4, (i) => leaf(104 + i * 56, 214 + (i % 2) * 12, 5.2, LEAF_COLS[(i + 1) % 4], i * 30 + 20)).join('')}
        <g>
          <path d="M232 170 q 34 -8 62 0 v 16 q -30 8 -62 0 Z" fill="#c96b4a" opacity="0.85"/>
          <path d="M250 171 v 15 M272 171 v 15" stroke="#f7e7d4" stroke-width="2.4" opacity="0.65"/>
        </g>
      </g>`;
    }
    if (season === 'winter') {
      return `<g>
        <path d="M86 132 q 56 -18 112 -4 q 52 -16 116 6 v 32 H 86 Z" fill="#f2f6f8" opacity="0.92"/>
        ${scatter(10, (i) => `<circle cx="${100 + ((i * 37) % 198)}" cy="${30 + ((i * 43) % 116)}" r="${(1 + (i % 3) * 0.5).toFixed(1)}" fill="#ffffff" opacity="0.9"/>`).join('')}
        <path d="M86 20 h 34 v 28 q -24 2 -34 -16 Z" fill="#ffffff" opacity="0.42"/>
        <path d="M314 166 h -34 v -26 q 24 -2 34 16 Z" fill="#ffffff" opacity="0.42"/>
        ${scatter(4, (i) => `<path d="M${98 + i * 6} ${30 + i * 7} l 10 4 M${98 + i * 6} ${30 + i * 7} l 4 -9" stroke="#ffffff" stroke-width="1.2" opacity="0.55" fill="none"/>`).join('')}
        <g>
          <path d="M232 170 q 34 -8 62 0 v 16 q -30 8 -62 0 Z" fill="#c96b4a" opacity="0.85"/>
          <path d="M250 171 v 15 M272 171 v 15" stroke="#f7e7d4" stroke-width="2.4" opacity="0.65"/>
        </g>
      </g>`;
    }
    return '';
  }
  return '';
}

/* ---------------------------------------------------------------- colours */

function hexToRgb(h) {
  const s = String(h || '#000000').replace('#', '');
  const v = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [parseInt(v.slice(0, 2), 16) || 0, parseInt(v.slice(2, 4), 16) || 0, parseInt(v.slice(4, 6), 16) || 0];
}
function rgbToHex(r, g, b) {
  const f = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${f(r)}${f(g)}${f(b)}`;
}
function lightenHex(c, t) {
  const [r, g, b] = hexToRgb(c);
  return rgbToHex(r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t);
}
function darkenHex(c, t) {
  const [r, g, b] = hexToRgb(c);
  return rgbToHex(r * (1 - t), g * (1 - t), b * (1 - t));
}
function mixHex(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/* ---------------------------------------------------------------- room craft */

/* books standing on a shelf; deterministic, so the room never flickers */
function shelfBooks(x, y, w, colours, offset = 0) {
  let out = '';
  let cx = x + 1;
  let n = offset;
  while (cx < x + w - 7) {
    const bw = 4 + (n % 3) * 2;
    const bh = 13 + (n % 4) * 3;
    const c = colours[(n + offset) % colours.length];
    out += `<rect x="${cx}" y="${y - bh}" width="${bw}" height="${bh}" rx="1" fill="${c}" opacity="${(0.74 + (n % 2) * 0.14).toFixed(2)}"/>`;
    out += `<rect x="${cx}" y="${y - bh}" width="${bw}" height="1.6" rx="0.8" fill="#fffaf1" opacity="0.32"/>`;
    cx += bw + 1.8;
    n += 1;
  }
  return out;
}

/* a soft contact shadow, so furniture sits on the floor rather than floats */
function contactShadow(cx, cy, rx, ry, op = 0.18) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2a1c0e" opacity="${op}"/>`;
}

/* ---------------------------------------------------------------- home */
function homeScene(pal, phase, season, decor) {
  const ph = PHASE[phase];
  const W = 400, H = 260;
  const sky = ph.sky || pal.sky;
  const lit = ph.light;
  const night = phase === 'night';
  const dusk = phase === 'dusk';

  const wallHi = lightenHex(pal.wall, 0.24);
  const wallLo = darkenHex(pal.wall, 0.1);
  const trim = mixHex(pal.wall, '#fffaf1', 0.72);
  const trimShade = darkenHex(trim, 0.26);
  const floorHi = lightenHex(pal.floor, 0.22);
  const floorLo = darkenHex(pal.floor, 0.28);
  const seam = darkenHex(pal.floor, 0.34);
  const wood = mixHex(pal.floor, '#8a5a2e', 0.5);
  const woodHi = lightenHex(wood, 0.28);
  const woodLo = darkenHex(wood, 0.3);
  const accent = pal.accent;
  const detail = pal.detail;
  const rugLight = mixHex(accent, '#fff6e8', 0.7);
  const rugMid = mixHex(accent, '#fff6e8', 0.4);
  const rugEdge = darkenHex(accent, 0.12);
  const curtain = mixHex(detail, '#fffaf1', 0.42);
  const curtainShade = darkenHex(curtain, 0.26);
  const hillFar = night ? '#37465c' : mixHex(detail, '#93b67e', 0.55);
  const hillNear = night ? '#2e3b4d' : mixHex(detail, '#6f9a5c', 0.42);
  const sunY = 24 + ph.sunY * 92;
  const bookCols = [accent, detail, '#8b7bb8', '#e8b04b', '#7fa9c4', '#f0e6d2', '#b8562c'];
  const placements = homePlacements(decor);
  const hasDecor = placements.length > 0;

  return `
  <defs>
    <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${wallHi}"/>
      <stop offset="58%" stop-color="${pal.wall}"/>
      <stop offset="100%" stop-color="${wallLo}"/>
    </linearGradient>
    <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${floorHi}"/>
      <stop offset="55%" stop-color="${pal.floor}"/>
      <stop offset="100%" stop-color="${floorLo}"/>
    </linearGradient>
    <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${sky[0]}"/>
      <stop offset="100%" stop-color="${sky[1]}"/>
    </linearGradient>
    <radialGradient id="warmG" cx="50%" cy="26%" r="72%">
      <stop offset="0%" stop-color="#ffe8bd" stop-opacity="${(0.44 * lit).toFixed(2)}"/>
      <stop offset="100%" stop-color="#ffe8bd" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="shaftG" x1="0.22" y1="0" x2="0.68" y2="1">
      <stop offset="0%" stop-color="#fff4da" stop-opacity="${ph.shaft}"/>
      <stop offset="100%" stop-color="#fff4da" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="lampG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffd489" stop-opacity="${night ? 0.62 : dusk ? 0.4 : 0.2}"/>
      <stop offset="55%" stop-color="#ffd489" stop-opacity="${night ? 0.26 : dusk ? 0.15 : 0.07}"/>
      <stop offset="100%" stop-color="#ffd489" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="nightVig" cx="50%" cy="42%" r="74%">
      <stop offset="0%" stop-color="#1d2434" stop-opacity="0"/>
      <stop offset="100%" stop-color="#1d2434" stop-opacity="${(ph.floorTint * 1.25).toFixed(2)}"/>
    </radialGradient>
    <linearGradient id="topShadeG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2a1c0e" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#2a1c0e" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="winGlass"><rect x="104" y="24" width="172" height="108" rx="4"/></clipPath>
  </defs>

  <rect width="${W}" height="178" fill="url(#wallG)"/>
  <!-- wallpaper: fine stripes and dots -->
  <g opacity="0.05" fill="${darkenHex(pal.wall, 0.5)}">
    ${Array.from({ length: 14 }).map((_, i) => `<rect x="${i * 30 + 12}" y="0" width="10" height="152"/>`).join('')}
  </g>
  <g opacity="0.055" fill="${darkenHex(pal.wall, 0.55)}">
    ${Array.from({ length: 40 }).map((_, i) => `<circle cx="${21 + (i % 10) * 40}" cy="${18 + Math.floor(i / 10) * 34}" r="2.2"/>`).join('')}
  </g>
  <rect width="${W}" height="52" fill="url(#topShadeG)"/>

  <!-- wainscot, chair rail and skirting -->
  <rect x="0" y="156" width="${W}" height="22" fill="${mixHex(pal.wall, '#fffaf1', 0.46)}"/>
  <g stroke="${trimShade}" stroke-width="1.1" opacity="0.2">
    ${Array.from({ length: 17 }).map((_, i) => `<path d="M${i * 24 + 12} 158 v20"/>`).join('')}
  </g>
  <rect x="0" y="152" width="${W}" height="4" fill="${trim}"/>
  <path d="M0 156 h${W}" stroke="${trimShade}" stroke-width="1.2" opacity="0.45"/>
  <rect x="0" y="172" width="${W}" height="8" fill="${trim}"/>
  <path d="M0 172 h${W}" stroke="${trimShade}" stroke-width="1" opacity="0.35"/>

  <!-- window: a view of the hills, the weather, and the light coming in -->
  <g>
    <rect x="100" y="20" width="180" height="116" rx="7" fill="#f5ebd6"/>
    <rect x="103" y="23" width="174" height="110" rx="5" fill="#e8dcc4"/>
    <g clip-path="url(#winGlass)">
      <rect x="104" y="24" width="172" height="108" fill="url(#skyG)"/>
      ${ph.stars ? stars(Math.round(16 * ph.stars), 172, 104, 104, 24) : ''}
      <g transform="translate(104 24)">${clouds(172, 108, phase, '#ffffff')}</g>
      <circle cx="240" cy="${sunY.toFixed(1)}" r="${night ? 11 : 15}" fill="${ph.sun}" opacity="0.92"/>
      ${night
        ? `<circle cx="236" cy="${(sunY - 4).toFixed(1)}" r="11" fill="${sky[0]}" opacity="0.9"/>`
        : `<circle cx="240" cy="${sunY.toFixed(1)}" r="31" fill="${ph.sun}" opacity="0.16"/>`}
      ${phase === 'day' || phase === 'dusk' ? `<g stroke="${night ? '#8898ad' : '#3f4a52'}" stroke-width="1.2" fill="none" opacity="0.5">
        <path d="M196 52 q 4 -3 8 0 q 4 -3 8 0"/>
        <path d="M214 62 q 3 -2.4 6 0 q 3 -2.4 6 0"/>
      </g>` : ''}
      <path d="M104 122 q 24 -16 46 -2 q 22 -18 44 1 q 26 -14 52 2 q 12 -6 30 0 v 9 h-172 Z" fill="${hillFar}"/>
      <path d="M104 128 q 40 -10 76 1 q 34 -9 62 2 v 5 H104 Z" fill="${hillNear}"/>
      <path d="M150 124 v-9" stroke="${night ? '#28323f' : '#5f7a52'}" stroke-width="2.2"/>
      <circle cx="150" cy="111" r="7" fill="${hillFar}"/>
      <circle cx="145" cy="114" r="5" fill="${hillNear}"/>
      <circle cx="155" cy="114" r="5" fill="${hillNear}"/>
      <path d="M112 24 L154 24 L112 96 Z" fill="#ffffff" opacity="0.11"/>
      <path d="M160 24 L176 24 L128 132 L112 132 Z" fill="#ffffff" opacity="0.07"/>
    </g>
    <rect x="104" y="24" width="172" height="108" rx="4" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.35"/>
    <rect x="189" y="24" width="4.5" height="108" fill="#f5ebd6"/>
    <rect x="104" y="76" width="172" height="4" fill="#f5ebd6"/>
    <path d="M104 24 h172" stroke="#ffffff" stroke-width="2" opacity="0.28"/>
    <rect x="92" y="136" width="196" height="7" rx="3" fill="#f2e7d2"/>
    <rect x="92" y="142" width="196" height="3" fill="${trimShade}" opacity="0.42"/>
    <rect x="96" y="145" width="188" height="6" fill="#2a1c0e" opacity="0.1"/>
  </g>

  <!-- curtains, tied back on both sides -->
  <g>
    <path d="M84 14 L110 14 C 106 58 113 108 108 148 L86 148 C 80 106 87 56 84 14 Z" fill="${curtain}"/>
    <path d="M94 20 C 92 60 97 104 94 144" stroke="${curtainShade}" stroke-width="2.2" fill="none" opacity="0.32"/>
    <path d="M103 20 C 102 58 106 102 103 142" stroke="${curtainShade}" stroke-width="1.4" fill="none" opacity="0.22"/>
    <path d="M86 148 q 11 5 22 0" stroke="${curtainShade}" stroke-width="2" fill="none" opacity="0.4"/>
    <path d="M272 14 L298 14 C 296 58 302 106 298 148 L276 148 C 270 106 276 56 272 14 Z" fill="${curtain}"/>
    <path d="M282 20 C 280 60 285 104 282 144" stroke="${curtainShade}" stroke-width="2.2" fill="none" opacity="0.32"/>
    <path d="M289 20 C 290 58 294 102 291 142" stroke="${curtainShade}" stroke-width="1.4" fill="none" opacity="0.22"/>
    <path d="M276 148 q 11 5 22 0" stroke="${curtainShade}" stroke-width="2" fill="none" opacity="0.4"/>
    <path d="M84 14 L110 14" stroke="${lightenHex(curtain, 0.1)}" stroke-width="3"/>
    <path d="M272 14 L298 14" stroke="${lightenHex(curtain, 0.1)}" stroke-width="3"/>
  </g>

  <!-- bookcase -->
  <g>
    ${contactShadow(48, 179, 40, 5, 0.2)}
    <rect x="12" y="44" width="72" height="134" rx="4" fill="${woodLo}"/>
    <rect x="16" y="48" width="64" height="126" fill="${wood}"/>
    <rect x="16" y="48" width="8" height="126" fill="#2a1c0e" opacity="0.16"/>
    <rect x="16" y="48" width="64" height="126" fill="none" stroke="${woodHi}" stroke-width="1.2" opacity="0.45"/>
    ${[82, 114, 146].map((sy) => `<rect x="18" y="${sy}" width="60" height="4" rx="1" fill="${woodHi}"/><rect x="18" y="${sy + 3}" width="60" height="2" fill="${woodLo}" opacity="0.7"/>`).join('')}
    ${shelfBooks(20, 82, 56, bookCols, 0)}
    ${shelfBooks(20, 114, 56, bookCols, 3)}
    ${shelfBooks(20, 146, 56, bookCols, 6)}
    ${shelfBooks(20, 174, 56, bookCols, 2)}
    <!-- a jar and a small clock on the top shelf -->
    <rect x="52" y="66" width="9" height="16" rx="3" fill="#f0e6d2" opacity="0.8"/>
    <rect x="52" y="64" width="9" height="3" rx="1.5" fill="${woodHi}"/>
    <circle cx="34" cy="70" r="7" fill="${trim}"/>
    <circle cx="34" cy="70" r="5" fill="#fffaf1"/>
    <path d="M34 70 v-3.4 M34 70 l2.4 1.6" stroke="${inkLine(pal)}" stroke-width="1"/>
    <!-- plant on top of the case -->
    <path d="M44 44 h12 l-2 12 h-8 Z" fill="${accent}" opacity="0.9"/>
    <path d="M50 44 q -1 -10 -9 -14 M50 44 q 2 -9 10 -12 M50 40 q 0 -8 -3 -12" stroke="#6f8c5c" stroke-width="2" fill="none"/>
    <ellipse cx="40" cy="30" rx="7" ry="4" fill="#7d9a6b" transform="rotate(-28 40 30)"/>
    <ellipse cx="60" cy="32" rx="6.4" ry="3.8" fill="#8aa877" transform="rotate(26 60 32)"/>
    <ellipse cx="48" cy="26" rx="6" ry="3.6" fill="#6f8c5c"/>
  </g>

  <!-- framed pressed flower -->
  <g>
    <rect x="304" y="28" width="70" height="66" rx="3" fill="${woodHi}" stroke="${woodLo}" stroke-width="1.5"/>
    <rect x="309" y="33" width="60" height="56" rx="2" fill="#f8f1e3"/>
    <path d="M339 82 q -2 -20 5 -32" stroke="${detail}" stroke-width="1.6" fill="none"/>
    <ellipse cx="333" cy="58" rx="5.4" ry="3" fill="${mixHex(detail, '#7d9a6b', 0.5)}" transform="rotate(-30 333 58)"/>
    <ellipse cx="347" cy="63" rx="5.4" ry="3" fill="${mixHex(detail, '#7d9a6b', 0.5)}" transform="rotate(26 347 63)"/>
    <ellipse cx="332" cy="72" rx="5" ry="2.8" fill="${mixHex(detail, '#7d9a6b', 0.7)}" transform="rotate(24 332 72)"/>
    <circle cx="343" cy="45" r="6" fill="${accent}" opacity="0.85"/>
    <circle cx="343" cy="45" r="2.4" fill="#e8b04b"/>
    <path d="M313 86 h52" stroke="${accent}" stroke-width="1.2" opacity="0.25"/>
  </g>

  <!-- floorboards -->
  <g>
    <rect y="178" width="${W}" height="${H - 178}" fill="url(#floorG)"/>
    <path d="M0 206 h${W} M0 232 h${W}" stroke="${seam}" stroke-width="1.4" opacity="0.5"/>
    <g stroke="${seam}" stroke-width="1" opacity="0.36">
      <path d="M64 178 v28 M188 178 v28 M312 178 v28"/>
      <path d="M120 206 v26 M244 206 v26 M368 206 v26"/>
      <path d="M40 232 v28 M164 232 v28 M288 232 v28"/>
    </g>
    <g stroke="${darkenHex(pal.floor, 0.46)}" stroke-width="0.9" opacity="0.11" fill="none">
      ${[[18, 190], [96, 214], [186, 250], [268, 226], [340, 248], [52, 246], [210, 200]].map(([x, y]) => `<path d="M${x} ${y} q 18 -2 34 1"/>`).join('')}
    </g>
    <path d="M116 178 L286 178 L340 260 L58 260 Z" fill="#fff4da" opacity="${(0.09 * lit).toFixed(2)}"/>
    <path d="M0 178 h${W}" stroke="${trimShade}" stroke-width="2" opacity="0.5"/>
  </g>

  <!-- woven rug -->
  <g>
    ${contactShadow(200, 246, 152, 32, 0.2)}
    <ellipse cx="200" cy="242" rx="150" ry="33" fill="${rugMid}"/>
    <ellipse cx="200" cy="242" rx="150" ry="33" fill="none" stroke="${rugEdge}" stroke-width="2" opacity="0.5"/>
    <ellipse cx="200" cy="242" rx="138" ry="29" fill="${rugLight}"/>
    <ellipse cx="200" cy="242" rx="138" ry="29" fill="none" stroke="${accent}" stroke-width="2.4" stroke-dasharray="9 7" opacity="0.4"/>
    <ellipse cx="200" cy="242" rx="96" ry="20" fill="${rugMid}" opacity="0.9"/>
    <ellipse cx="200" cy="242" rx="58" ry="12" fill="${accent}" opacity="0.32"/>
    <ellipse cx="200" cy="242" rx="30" ry="6" fill="${rugLight}" opacity="0.9"/>
    <g fill="${accent}" opacity="0.28">
      ${Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const x = 200 + Math.cos(a) * 143;
        const y = 242 + Math.sin(a) * 31;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.9"/>`;
      }).join('')}
    </g>
  </g>

  <!-- floor lamp -->
  <g>
    ${contactShadow(352, 232, 18, 4.6, 0.22)}
    <path d="M352 190 v40" stroke="${woodLo}" stroke-width="3.4"/>
    <ellipse cx="352" cy="230" rx="15" ry="4.6" fill="${woodLo}"/>
    <path d="M334 190 h36 l-5 -22 h-26 Z" fill="${night || dusk ? '#ffe3a2' : '#f2e4c4'}"/>
    <path d="M334 190 h36" stroke="${woodLo}" stroke-width="2"/>
    <path d="M340 170 q 12 -5 24 0" stroke="#fff8e6" stroke-width="1.4" fill="none" opacity="0.55"/>
  </g>

  <!-- side table by the wall -->
  <g>
    ${contactShadow(298, 230, 26, 5, 0.18)}
    <rect x="280" y="199" width="5" height="31" rx="1.4" fill="${woodLo}"/>
    <rect x="311" y="199" width="5" height="31" rx="1.4" fill="${woodLo}"/>
    <rect x="276" y="194" width="44" height="7" rx="3" fill="${wood}"/>
    <rect x="276" y="194" width="44" height="2.8" rx="1.4" fill="${woodHi}"/>
    <rect x="291" y="201" width="14" height="2.4" rx="1.2" fill="${woodHi}" opacity="0.65"/>
  </g>

  ${hasDecor ? homeDecorMarkup(placements, pal) : `
  <!-- potted plant in the corner -->
  <g>
    ${contactShadow(386, 232, 16, 4, 0.2)}
    <path d="M374 206 h24 l-3 24 h-18 Z" fill="${accent}" opacity="0.92"/>
    <path d="M373 206 h26 v-3 h-26 Z" fill="${lightenHex(accent, 0.35)}"/>
    <path d="M386 204 q 0 -16 -10 -20 M386 204 q 4 -14 14 -18 M386 200 q -4 -10 -12 -12" stroke="#6f8c5c" stroke-width="2" fill="none"/>
    <ellipse cx="376" cy="184" rx="8" ry="4.6" fill="#7d9a6b" transform="rotate(-32 376 184)"/>
    <ellipse cx="398" cy="186" rx="7" ry="4.2" fill="#8aa877" transform="rotate(36 398 186)"/>
    <ellipse cx="386" cy="192" rx="7" ry="4" fill="#6f8c5c"/>
  </g>

  <!-- a cushion to flop on, and a toy ball -->
  <g>
    ${contactShadow(66, 236, 36, 7, 0.16)}
    <path d="M32 226 q 34 -22 68 0 q 4 14 -34 14 q -38 0 -34 -14 Z" fill="${mixHex(detail, '#fffaf1', 0.3)}"/>
    <path d="M32 226 q 34 -22 68 0" stroke="${detail}" stroke-width="2" fill="none" opacity="0.75"/>
    <ellipse cx="66" cy="222" rx="25" ry="6.5" fill="${lightenHex(detail, 0.5)}" opacity="0.7"/>
    <circle cx="66" cy="225" r="3" fill="${detail}" opacity="0.8"/>
  </g>
  <g>
    ${contactShadow(318, 252, 10, 3, 0.2)}
    <circle cx="318" cy="246" r="9" fill="${mixHex(accent, '#fffaf1', 0.35)}"/>
    <circle cx="318" cy="246" r="9" fill="none" stroke="${accent}" stroke-width="1.2" opacity="0.45"/>
    <path d="M310 244 q 8 -6 16 0" stroke="#fffaf1" stroke-width="2" fill="none" opacity="0.7"/>
    <circle cx="321" cy="242" r="2.4" fill="#fffaf1" opacity="0.55"/>
  </g>`}

  <!-- the light that comes in from the window -->
  <path d="M116 178 L286 178 L346 260 L58 260 Z" fill="url(#shaftG)" opacity="0.85"/>

  ${seasonDecor('home', season, phase)}

  <!-- floating dust in the light -->
  <g class="scene-motes">
    ${[[132, 172, 1.6], [168, 206, 2.1], [210, 188, 1.5], [246, 226, 1.9], [286, 200, 1.4], [120, 236, 2], [300, 240, 1.5], [186, 220, 1.3]].map(([x, y, r], i) => `<circle class="scene-mote" cx="${x}" cy="${y}" r="${r}" fill="#fff6df" opacity="${(0.28 + (i % 3) * 0.12).toFixed(2)}" style="animation-delay:${(i * 1.3).toFixed(1)}s;animation-duration:${(6.5 + (i % 4) * 1.2).toFixed(1)}s"/>`).join('')}
  </g>

  <rect width="${W}" height="${H}" fill="url(#warmG)"/>
  <rect width="${W}" height="${H}" fill="${night ? '#1b2436' : dusk ? '#3a2a1a' : '#000000'}" opacity="${night ? 0.18 : dusk ? 0.04 : 0}"/>
  <circle cx="352" cy="196" r="66" fill="url(#lampG)"/>
  <rect width="${W}" height="${H}" fill="url(#nightVig)"/>
  `;
}

function inkLine(pal) {
  return darkenHex(pal.wall, 0.55);
}

/* ---------------------------------------------------------------- garden */
function gardenScene(pal, phase, season) {
  const ph = PHASE[phase];
  const W = 400, H = 260;
  const sky = ph.sky || pal.sky;
  const night = phase === 'night';
  const grass = night ? '#3f5442' : pal.floor;
  const grassHi = lightenHex(grass, 0.18);
  const grassLo = darkenHex(grass, 0.24);
  const hillFar = night ? '#3d5a44' : mixHex(grass, '#d3e2b6', 0.42);
  const hillMid = night ? '#46684f' : mixHex(grass, '#a8c489', 0.2);
  const trunk = night ? '#40342a' : '#8a6a4a';
  const trunkLo = darkenHex(trunk, 0.2);
  const leafA = night ? '#2f4a38' : mixHex(pal.detail, '#6f9a5c', 0.4);
  const leafB = night ? '#365540' : mixHex(pal.detail, '#8cae66', 0.55);
  const leafC = night ? '#2c4634' : mixHex(pal.detail, '#5f8c4e', 0.3);
  const petalA = night ? '#8a6a7a' : '#e59aa4';
  const petalB = night ? '#7a6a5a' : '#e8c06a';
  const sunX = 316;
  const sunY = 26 + ph.sunY * 88;

  return `
  <defs>
    <linearGradient id="gskyG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${sky[0]}"/>
      <stop offset="100%" stop-color="${sky[1]}"/>
    </linearGradient>
    <linearGradient id="ggrassG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${grassHi}"/>
      <stop offset="62%" stop-color="${grass}"/>
      <stop offset="100%" stop-color="${grassLo}"/>
    </linearGradient>
    <radialGradient id="gsunG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${ph.sun}" stop-opacity="${night ? 0.3 : 0.42}"/>
      <stop offset="100%" stop-color="${ph.sun}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gwarmG" cx="50%" cy="16%" r="76%">
      <stop offset="0%" stop-color="#ffecc4" stop-opacity="${(0.44 * ph.light).toFixed(2)}"/>
      <stop offset="100%" stop-color="#ffecc4" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gnightVig" cx="50%" cy="46%" r="72%">
      <stop offset="0%" stop-color="#1d2434" stop-opacity="0"/>
      <stop offset="100%" stop-color="#1d2434" stop-opacity="${(ph.floorTint * 1.6).toFixed(2)}"/>
    </radialGradient>
    <linearGradient id="ghazeG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="${night ? 0.06 : 0.2}"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#gskyG)"/>
  ${ph.stars ? stars(Math.round(30 * ph.stars), W, 148) : ''}
  ${clouds(W, 148, phase, '#ffffff')}
  <circle cx="${sunX}" cy="${sunY.toFixed(1)}" r="${night ? 44 : 62}" fill="url(#gsunG)"/>
  <circle cx="${sunX}" cy="${sunY.toFixed(1)}" r="${night ? 12 : 17}" fill="${ph.sun}" opacity="${night ? 0.92 : 0.8}"/>
  ${night ? `<circle cx="${sunX - 5}" cy="${(sunY - 4).toFixed(1)}" r="12" fill="${sky[0]}" opacity="0.9"/>` : ''}
  ${phase === 'day' || phase === 'dusk' ? `<g stroke="${night ? '#8fa4c0' : '#4a5560'}" stroke-width="1.2" fill="none" opacity="0.45">
    <path d="M96 58 q 4 -3 8 0 q 4 -3 8 0"/>
    <path d="M120 70 q 3 -2.4 6 0 q 3 -2.4 6 0"/>
  </g>` : ''}

  <!-- far hills, three depths -->
  <path d="M0 142 q 70 -26 130 -2 q 76 -26 140 0 q 64 -18 130 2 v 18 H0 Z" fill="${hillFar}"/>
  <path d="M0 154 q 80 -16 150 2 q 90 -18 250 0 v 12 H0 Z" fill="${hillMid}"/>
  <path d="M0 162 q 100 -10 190 2 q 110 -12 210 0 v 110 H0 Z" fill="url(#ggrassG)"/>

  <!-- fence, warm wood with caps and a shadow line -->
  <g>
    ${contactShadow(56, 176, 52, 6, 0.18)}
    <g fill="${trunk}" opacity="0.9">
      <rect x="16" y="128" width="7" height="48" rx="2"/>
      <rect x="54" y="122" width="7" height="54" rx="2"/>
      <rect x="92" y="130" width="7" height="46" rx="2"/>
      <path d="M14 128 l 5.5 -7 l 5.5 7 Z"/>
      <path d="M52 122 l 5.5 -7 l 5.5 7 Z"/>
      <path d="M90 130 l 5.5 -7 l 5.5 7 Z"/>
    </g>
    <path d="M8 142 h100 M8 156 h100" stroke="${trunk}" stroke-width="4" opacity="0.88"/>
    <path d="M8 146 h100 M8 160 h100" stroke="${trunkLo}" stroke-width="1.2" opacity="0.5"/>
  </g>

  <!-- distant second tree -->
  <g opacity="0.85">
    <path d="M186 154 v-16" stroke="${night ? '#3d4a3a' : '#9a8262'}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="186" cy="130" r="15" fill="${leafC}"/>
    <circle cx="198" cy="136" r="10" fill="${leafA}"/>
    <circle cx="177" cy="136" r="9" fill="${leafB}" opacity="0.85"/>
  </g>

  <!-- the big tree -->
  <g>
    ${contactShadow(330, 180, 40, 8, 0.22)}
    <path d="M330 180 v-30" stroke="${trunk}" stroke-width="10" stroke-linecap="round"/>
    <path d="M330 168 q -12 -8 -22 -12 M330 162 q 12 -8 22 -14 M330 172 q -4 -10 -8 -20" stroke="${trunkLo}" stroke-width="3.4" fill="none"/>
    <circle cx="330" cy="134" r="34" fill="${leafA}"/>
    <circle cx="308" cy="148" r="22" fill="${leafB}"/>
    <circle cx="352" cy="148" r="20" fill="${leafC}"/>
    <circle cx="322" cy="116" r="16" fill="${leafB}" opacity="0.85"/>
    <g fill="${lightenHex(leafB, 0.22)}" opacity="0.5">
      <circle cx="312" cy="120" r="6"/>
      <circle cx="342" cy="128" r="5"/>
      <circle cx="300" cy="140" r="4.6"/>
      <circle cx="360" cy="140" r="4"/>
    </g>
    <g fill="${night ? '#25382c' : darkenHex(leafA, 0.18)}" opacity="0.35">
      <circle cx="338" cy="152" r="7"/>
      <circle cx="316" cy="160" r="5"/>
    </g>
  </g>

  <!-- stone path -->
  <g>
    <ellipse cx="200" cy="236" rx="128" ry="25" fill="${night ? '#5c5f63' : '#d3cbb8'}" opacity="0.9"/>
    <ellipse cx="200" cy="233" rx="116" ry="21" fill="${night ? '#6b6e72' : '#e0d9c8'}"/>
    <g stroke="${night ? '#4a4d50' : '#bfb6a1'}" stroke-width="1.2" fill="none" opacity="0.45">
      <path d="M120 233 h160M144 223 h112M164 243 h76"/>
      <path d="M170 216 q 30 6 60 0"/>
    </g>
    <ellipse cx="200" cy="233" rx="116" ry="21" fill="none" stroke="${night ? '#454a4e' : '#c7bda6'}" stroke-width="1" opacity="0.5"/>
  </g>

  <!-- flowers and grass -->
  <g>
    ${[[66, 196, petalA], [78, 204, petalB], [52, 208, night ? '#a8a08c' : '#f0e6c8'], [336, 200, petalA], [348, 208, petalB], [24, 190, petalB]]
      .map(([x, y, c]) => `<g>
        <path d="M${x} ${y + 4} v14 q -3 3 -6 2" stroke="${night ? '#3f5a44' : '#6f8c5c'}" stroke-width="1.6" fill="none"/>
        <path d="M${x - 5} ${y + 3} q -4 -6 -8 -8 M${x + 5} ${y + 5} q 5 -5 9 -7" stroke="${night ? '#3f5a44' : '#6f8c5c'}" stroke-width="1.2" fill="none"/>
        <circle cx="${x}" cy="${y}" r="4.6" fill="${c}"/>
        <circle cx="${x}" cy="${y}" r="1.6" fill="${night ? '#6a5a6a' : '#fff3c8'}"/>
      </g>`).join('')}
  </g>
  <g stroke="${night ? '#324a38' : '#8fae74'}" stroke-width="1.6" stroke-linecap="round" opacity="0.7">
    ${Array.from({ length: 16 }).map((_, i) => {
      const x = 14 + i * 24;
      const y = 184 + (i % 3) * 7;
      return `<path d="M${x} ${y} l-2 -8 M${x + 3} ${y} l1 -9 M${x + 6} ${y} l3 -6"/>`;
    }).join('')}
  </g>
  ${butterflies(W, H, phase)}
  ${seasonDecor('garden', season, phase)}
  <rect width="${W}" height="${H}" fill="url(#ghazeG)"/>
  <rect width="${W}" height="${H}" fill="url(#gwarmG)"/>
  <rect width="${W}" height="${H}" fill="url(#gnightVig)"/>
  `;
}

/* ---------------------------------------------------------------- nook */
function nookScene(pal, phase, season) {
  const ph = PHASE[phase];
  const W = 400, H = 260;
  const sky = ph.sky || pal.sky;
  const night = phase === 'night';
  const dusk = phase === 'dusk';
  const lampOn = night || dusk;
  const floorHi = lightenHex(pal.floor, 0.12);
  const floorLo = darkenHex(pal.floor, 0.22);
  const seam = darkenHex(pal.floor, 0.32);
  const seat = mixHex(pal.wall, '#fffaf1', 0.3);
  const seatLo = darkenHex(seat, 0.18);
  const cushionA = night ? '#8a6b76' : '#e2b3b8';
  const cushionB = night ? '#96727f' : '#f0cdd0';
  const cushionC = night ? '#a07c88' : '#f8dfe1';

  return `
  <defs>
    <linearGradient id="nskyG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${sky[0]}"/>
      <stop offset="100%" stop-color="${sky[1]}"/>
    </linearGradient>
    <linearGradient id="nwallG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lightenHex(pal.wall, 0.1)}"/>
      <stop offset="100%" stop-color="${darkenHex(pal.wall, 0.16)}"/>
    </linearGradient>
    <linearGradient id="nfloorG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${floorHi}"/>
      <stop offset="100%" stop-color="${floorLo}"/>
    </linearGradient>
    <radialGradient id="nlampG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffd489" stop-opacity="${lampOn ? 0.6 : 0.28}"/>
      <stop offset="100%" stop-color="#ffd489" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="nmoonG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#cfe0f2" stop-opacity="${night ? 0.26 : 0}"/>
      <stop offset="100%" stop-color="#cfe0f2" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="nnightVig" cx="50%" cy="40%" r="72%">
      <stop offset="0%" stop-color="#1d2434" stop-opacity="0"/>
      <stop offset="100%" stop-color="#1d2434" stop-opacity="${(ph.floorTint * 1.3).toFixed(2)}"/>
    </radialGradient>
    <linearGradient id="ncushG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lightenHex(cushionB, 0.16)}"/>
      <stop offset="100%" stop-color="${darkenHex(cushionA, 0.12)}"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#nwallG)"/>
  <g opacity="0.05" fill="${darkenHex(pal.wall, 0.5)}">
    ${Array.from({ length: 18 }).map((_, i) => `<rect x="${i * 23 + 6}" y="0" width="8" height="204"/>`).join('')}
  </g>

  <!-- a deep window with rain on it -->
  <g>
    <rect x="86" y="20" width="228" height="146" rx="10" fill="url(#nskyG)"/>
    ${ph.stars ? stars(Math.round(10 * ph.stars), 228, 146, 86, 20) : ''}
    <g transform="translate(86 20)">${clouds(228, 146, phase, '#e8eef2')}</g>
    <circle cx="248" cy="${(20 + ph.sunY * 110).toFixed(1)}" r="${night ? 13 : 16}" fill="${ph.sun}" opacity="0.9"/>
    ${night ? `<circle cx="243" cy="${(16 + ph.sunY * 110).toFixed(1)}" r="13" fill="${sky[0]}" opacity="0.9"/>` : ''}
    <path d="M86 128 q 56 -22 108 -4 q 52 -20 120 6 v 36 H86 Z" fill="${phase === 'night' ? '#39485c' : '#95ae8b'}" opacity="0.8"/>
    <path d="M86 140 q 60 -12 116 -2 q 58 -12 112 2 v 26 H86 Z" fill="${phase === 'night' ? '#2f3c4d' : '#7f9c74'}" opacity="0.75"/>
    <g stroke="#c9d6de" stroke-width="1.4" stroke-linecap="round" opacity="0.45">
      ${Array.from({ length: 30 }).map((_, i) => {
        const x = 92 + ((i * 37) % 214);
        const y = 24 + ((i * 53) % 130);
        return `<path d="M${x} ${y} l -3 12"/>`;
      }).join('')}
    </g>
    <g fill="#dfeaf2" opacity="0.5">
      ${Array.from({ length: 12 }).map((_, i) => `<ellipse cx="${98 + ((i * 47) % 204)}" cy="${30 + ((i * 59) % 126)}" rx="${1.6 + (i % 3)}" ry="${2.4 + (i % 2) * 1.6}"/>`).join('')}
    </g>
    <rect x="86" y="20" width="228" height="146" rx="10" fill="none" stroke="${lightenHex(pal.wall, 0.42)}" stroke-width="8"/>
    <rect x="92" y="26" width="216" height="134" rx="6" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.3"/>
    <path d="M200 20 v146 M86 93 h228" stroke="${lightenHex(pal.wall, 0.42)}" stroke-width="5"/>
  </g>

  <!-- curtains -->
  <g>
    <path d="M74 18 q 16 60 4 148 h -22 q 14 -74 0 -148 Z" fill="${phase === 'night' ? '#4a4f5c' : pal.detail}" opacity="0.9"/>
    <path d="M88 22 q 8 58 2 140" stroke="#000000" stroke-width="2" opacity="0.12" fill="none"/>
    <path d="M326 18 q -16 60 -4 148 h 22 q -14 -74 0 -148 Z" fill="${phase === 'night' ? '#4a4f5c' : pal.detail}" opacity="0.9"/>
    <path d="M312 22 q -8 58 -2 140" stroke="#000000" stroke-width="2" opacity="0.12" fill="none"/>
  </g>

  <!-- window seat with a sunk cushion -->
  <g>
    <rect x="70" y="166" width="260" height="10" rx="4" fill="${seatLo}"/>
    <rect x="82" y="176" width="236" height="28" fill="${seat}" opacity="0.85"/>
    <rect x="82" y="176" width="236" height="4" fill="#ffffff" opacity="0.3"/>
    <ellipse cx="200" cy="166" rx="58" ry="13" fill="url(#ncushG)"/>
    <ellipse cx="200" cy="162" rx="58" ry="12" fill="${cushionC}"/>
    <ellipse cx="200" cy="159" rx="36" ry="7" fill="#ffffff" opacity="0.35"/>
    <path d="M150 164 q 50 10 100 0" stroke="${darkenHex(cushionA, 0.2)}" stroke-width="1.4" fill="none" opacity="0.6"/>
    <path d="M164 170 q 36 6 72 0" stroke="${darkenHex(cushionA, 0.24)}" stroke-width="1" fill="none" opacity="0.4"/>
  </g>

  <!-- floorboards -->
  <g>
    <rect y="204" width="${W}" height="${H - 204}" fill="url(#nfloorG)"/>
    <path d="M0 226 h${W} M0 246 h${W}" stroke="${seam}" stroke-width="1.4" opacity="0.45"/>
    <g stroke="${seam}" stroke-width="1" opacity="0.34">
      <path d="M76 204 v22 M196 204 v22 M316 204 v22"/>
      <path d="M132 226 v20 M252 226 v20 M372 226 v20"/>
      <path d="M54 246 v14 M174 246 v14 M294 246 v14"/>
    </g>
    <path d="M0 204 h${W}" stroke="${darkenHex(pal.floor, 0.4)}" stroke-width="2" opacity="0.55"/>
  </g>

  <!-- rug -->
  <g>
    ${contactShadow(180, 246, 92, 18, 0.18)}
    <ellipse cx="180" cy="242" rx="90" ry="18" fill="${pal.accent}" opacity="0.3"/>
    <ellipse cx="180" cy="242" rx="90" ry="18" fill="none" stroke="${pal.accent}" stroke-width="2.4" opacity="0.4" stroke-dasharray="6 6"/>
    <ellipse cx="180" cy="242" rx="64" ry="12" fill="${lightenHex(pal.accent, 0.5)}" opacity="0.24"/>
  </g>

  <!-- lamp -->
  <g>
    ${contactShadow(348, 218, 18, 4.5, 0.22)}
    <path d="M348 150 v66" stroke="${darkenHex(pal.floor, 0.3)}" stroke-width="4"/>
    <ellipse cx="348" cy="216" rx="18" ry="5" fill="${darkenHex(pal.floor, 0.3)}"/>
    <path d="M330 150 h36 l-5 -26 h-26 Z" fill="${lampOn ? '#ffe6a8' : '#f5e7c4'}" opacity="0.95"/>
    <path d="M330 150 h36" stroke="${darkenHex(pal.floor, 0.2)}" stroke-width="2"/>
    <path d="M335 131 q 13 -4 26 0" stroke="#fff8e6" stroke-width="1.2" fill="none" opacity="0.5"/>
  </g>

  <!-- books and a mug -->
  <g>
    <rect x="34" y="228" width="30" height="7" rx="2" fill="${pal.accent}" opacity="0.9"/>
    <rect x="37" y="221" width="26" height="7" rx="2" fill="#8b7bb8" opacity="0.9"/>
    <rect x="40" y="214" width="22" height="7" rx="2" fill="${pal.detail}" opacity="0.9"/>
    <rect x="34" y="228" width="30" height="2" rx="1" fill="#ffffff" opacity="0.25"/>
  </g>
  <g>
    <rect x="290" y="150" width="18" height="16" rx="4" fill="#f2ead8"/>
    <path d="M308 154 q 8 2 0 9" stroke="#f2ead8" stroke-width="3" fill="none"/>
    <ellipse cx="299" cy="150" rx="9" ry="2.6" fill="#c9a88a"/>
    <path d="M296 145 q -4 -7 2 -11 M302 145 q 4 -8 -1 -12" stroke="#ffffff" stroke-width="1.4" fill="none" opacity="${lampOn ? 0.3 : 0.18}"/>
  </g>
  ${seasonDecor('nook', season, phase)}
  <rect width="${W}" height="${H}" fill="url(#nmoonG)"/>
  <circle cx="348" cy="176" r="72" fill="url(#nlampG)"/>
  <rect width="${W}" height="${H}" fill="url(#nnightVig)"/>
  `;
}

/* ---------------------------------------------------------------- furnishings */
/* Pieces the pet can have around the home room. Everything is drawn in local
   coordinates with its base at 0,0, so a placement is just a translate. */

function homePlacements(decor) {
  if (!Array.isArray(decor)) return [];
  const out = [];
  const items = new Set();
  const spots = new Set();
  for (const d of decor) {
    if (!d || typeof d !== 'object') continue;
    const item = FURNISHINGS.find((f) => f.id === d.item);
    const spot = ROOM_SPOTS.find((s) => s.id === d.spot);
    if (!item || !spot || !item.kinds.includes(spot.kind)) continue;
    if (items.has(item.id) || spots.has(spot.id)) continue;
    items.add(item.id);
    spots.add(spot.id);
    out.push({ item: item.id, spot });
  }
  return out;
}

function homeDecorMarkup(placements, pal) {
  return placements.map(({ item, spot }) => {
    const scale = spot.kind === 'table' ? 0.78 : 1;
    return `<g transform="translate(${spot.x} ${spot.y}) scale(${scale})">${furnishingArt(item, pal)}</g>`;
  }).join('');
}

export function furnishingArt(itemId, pal) {
  const p = pal || {};
  const accent = p.accent || '#c96b4a';
  const detail = p.detail || '#7d9a6b';
  const wood = mixHex(p.floor || '#d9b98c', '#8a5a2e', 0.52);
  const woodHi = lightenHex(wood, 0.3);
  const woodLo = darkenHex(wood, 0.32);

  if (itemId === 'bed') {
    const rim = mixHex(accent, '#fffaf1', 0.34);
    const rimShade = darkenHex(rim, 0.22);
    const inner = mixHex(accent, '#fff6e8', 0.8);
    return `<g>
      <ellipse cx="0" cy="-2" rx="50" ry="9" fill="#2a1c0e" opacity="0.18"/>
      <ellipse cx="0" cy="-13" rx="46" ry="16" fill="${rim}"/>
      <ellipse cx="0" cy="-13" rx="46" ry="16" fill="none" stroke="${rimShade}" stroke-width="1.6" opacity="0.45"/>
      <ellipse cx="0" cy="-17" rx="38" ry="12" fill="${inner}"/>
      <ellipse cx="0" cy="-19" rx="28" ry="8" fill="#fffaf1" opacity="0.72"/>
      <path d="M-34 -17 q 6 6 12 2 q 6 6 12 1 q 6 5 12 0 q 6 5 12 -1 q 6 4 12 -2" stroke="${rimShade}" stroke-width="1.3" fill="none" opacity="0.45"/>
      <g fill="${accent}" opacity="0.35"><circle cx="-43" cy="-12" r="1.5"/><circle cx="43" cy="-12" r="1.5"/></g>
    </g>`;
  }
  if (itemId === 'bowl') {
    const bowlCol = mixHex(accent, '#fffaf1', 0.2);
    const bowlHi = lightenHex(bowlCol, 0.42);
    const bowlLo = darkenHex(bowlCol, 0.28);
    return `<g>
      <ellipse cx="0" cy="0" rx="19" ry="5" fill="#2a1c0e" opacity="0.18"/>
      <path d="M-17 -14 h34 q -2 15 -17 15 q -15 0 -17 -15 Z" fill="${bowlCol}"/>
      <path d="M-15 -10 q 2 9 10 10" stroke="${bowlHi}" stroke-width="2" fill="none" opacity="0.45"/>
      <ellipse cx="0" cy="-14" rx="17" ry="4.6" fill="${bowlHi}"/>
      <ellipse cx="0" cy="-14" rx="13" ry="3.1" fill="#6b4a30" opacity="0.5"/>
      <g fill="#b07a3c"><circle cx="-6" cy="-14.4" r="2"/><circle cx="0" cy="-15.2" r="1.8"/><circle cx="6" cy="-14.2" r="1.9"/></g>
      <path d="M-17 -14 h34" stroke="${bowlLo}" stroke-width="1.4" opacity="0.5"/>
      <circle cx="0" cy="-4.6" r="1.6" fill="#fffaf1" opacity="0.55"/>
    </g>`;
  }
  if (itemId === 'toy-basket') {
    const ballCol = mixHex(accent, '#fffaf1', 0.3);
    const ropeCol = mixHex(detail, '#fffaf1', 0.2);
    return `<g>
      <ellipse cx="0" cy="0" rx="25" ry="6" fill="#2a1c0e" opacity="0.18"/>
      <circle cx="-8" cy="-24" r="8" fill="${ballCol}"/>
      <path d="M-14 -26 q 6 -4 12 0" stroke="#fffaf1" stroke-width="2" fill="none" opacity="0.6"/>
      <path d="M3 -25 q 9 -6 15 3" stroke="${ropeCol}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
      <path d="M-23 -22 h46 l-5 22 h-36 Z" fill="${wood}"/>
      <g stroke="${woodLo}" stroke-width="1.3" opacity="0.55" fill="none">
        <path d="M-19 -15 h38"/><path d="M-18 -9 h36"/><path d="M-17 -3 h34"/>
        <path d="M-12 -22 l3 22 M-4 -22 l2 22 M5 -22 l-1 22 M13 -22 l-3 22"/>
      </g>
      <rect x="-25" y="-26" width="50" height="5.4" rx="2.7" fill="${woodHi}"/>
      <rect x="-25" y="-26" width="50" height="2" rx="1" fill="#fffaf1" opacity="0.35"/>
    </g>`;
  }
  if (itemId === 'plant') {
    const pot = mixHex(accent, '#fffaf1', 0.12);
    const potHi = lightenHex(pot, 0.38);
    const leafA = mixHex(detail, '#6f8c5c', 0.5);
    const leafB = lightenHex(leafA, 0.22);
    return `<g>
      <ellipse cx="0" cy="0" rx="17" ry="4.4" fill="#2a1c0e" opacity="0.18"/>
      <path d="M0 -21 q -2 -12 -11 -18 M0 -21 q 2 -12 11 -17 M0 -21 q -1 -10 -3 -18" stroke="#6f8c5c" stroke-width="2" fill="none"/>
      <ellipse cx="-12" cy="-38" rx="8" ry="4.6" fill="${leafA}" transform="rotate(-30 -12 -38)"/>
      <ellipse cx="12" cy="-37" rx="8" ry="4.4" fill="${leafB}" transform="rotate(28 12 -37)"/>
      <ellipse cx="-2" cy="-41" rx="7" ry="4.2" fill="${leafA}" transform="rotate(-4 -2 -41)"/>
      <ellipse cx="-15" cy="-27" rx="6.4" ry="3.8" fill="${leafB}" transform="rotate(-46 -15 -27)"/>
      <ellipse cx="15" cy="-28" rx="6.4" ry="3.8" fill="${leafA}" transform="rotate(44 15 -28)"/>
      <path d="M-13 -21 h26 l-4 21 h-18 Z" fill="${pot}"/>
      <path d="M-12 -18 q 1 10 5 16" stroke="${potHi}" stroke-width="2" fill="none" opacity="0.4"/>
      <rect x="-14.5" y="-24" width="29" height="4.4" rx="2.2" fill="${potHi}"/>
    </g>`;
  }
  if (itemId === 'window-seat') {
    const cushion = mixHex(detail, '#fffaf1', 0.38);
    const cushionHi = lightenHex(cushion, 0.36);
    const cushionLo = darkenHex(cushion, 0.26);
    return `<g>
      <ellipse cx="0" cy="0" rx="46" ry="7" fill="#2a1c0e" opacity="0.16"/>
      <rect x="-34" y="-10" width="8" height="10" rx="2" fill="${wood}"/>
      <rect x="26" y="-10" width="8" height="10" rx="2" fill="${wood}"/>
      <rect x="-42" y="-20" width="84" height="12" rx="4" fill="${wood}"/>
      <rect x="-42" y="-20" width="84" height="3" rx="1.5" fill="${woodHi}" opacity="0.8"/>
      <rect x="-36" y="-23" width="72" height="9" rx="4" fill="${cushion}"/>
      <rect x="-36" y="-23" width="72" height="3" rx="1.5" fill="${cushionHi}" opacity="0.7"/>
      <rect x="-38" y="-45" width="76" height="24" rx="8" fill="${cushion}"/>
      <rect x="-38" y="-45" width="76" height="24" rx="8" fill="none" stroke="${cushionLo}" stroke-width="1.4" opacity="0.55"/>
      <path d="M-22 -38 h44 M-22 -30 h44" stroke="${cushionLo}" stroke-width="1.2" opacity="0.4"/>
      <g fill="${cushionHi}" opacity="0.7">
        <circle cx="-14" cy="-38" r="1.8"/><circle cx="0" cy="-38" r="1.8"/><circle cx="14" cy="-38" r="1.8"/>
        <circle cx="-14" cy="-30" r="1.8"/><circle cx="0" cy="-30" r="1.8"/><circle cx="14" cy="-30" r="1.8"/>
      </g>
      <rect x="14" y="-36" width="22" height="16" rx="6" fill="${mixHex(accent, '#fffaf1', 0.48)}" transform="rotate(8 25 -28)"/>
      <path d="M17 -32 l16 2" stroke="${accent}" stroke-width="1.2" opacity="0.45"/>
    </g>`;
  }
  return '';
}

export function furnishingCardSVG(itemId) {
  const pal = { accent: '#c96b4a', detail: '#7d9a6b', floor: '#d9b98c' };
  const scales = { bed: 0.68, bowl: 1.35, 'toy-basket': 1.08, plant: 1.08, 'window-seat': 0.78 };
  const scale = scales[itemId] || 1;
  return `<svg viewBox="0 0 96 72" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="1.5" y="1.5" width="93" height="69" rx="14" fill="#fff6e8"/>
    <rect x="5" y="5" width="86" height="62" rx="11" fill="none" stroke="#f0e2c9" stroke-width="1.2"/>
    <ellipse cx="48" cy="61" rx="30" ry="5" fill="#2a1c0e" opacity="0.07"/>
    <g transform="translate(48 59) scale(${scale})">${furnishingArt(itemId, pal)}</g>
  </svg>`;
}

/* ---------------------------------------------------------------- api */
export function sceneSVG(sceneId, phase, season, decor) {
  const basePalettes = {
    home: { sky: ['#cfe3ec', '#e9eddb'], floor: '#d9b98c', wall: '#ece0c8', accent: '#c96b4a', detail: '#7d9a6b' },
    garden: { sky: ['#b8dced', '#eef2cf'], floor: '#b7c48a', wall: '#dfecc4', accent: '#7d9a6b', detail: '#e8b04b' },
    nook: { sky: ['#8fa4b3', '#c3ccd2'], floor: '#8a7d6d', wall: '#cdd3d6', accent: '#7fa9c4', detail: '#d98a92' },
  };
  const seasonId = season === undefined || season === null ? seasonOfDate(new Date()) : season;
  const base = basePalettes[sceneId] || basePalettes.home;
  const seasonal = (SEASON_SCENE[seasonId] && SEASON_SCENE[seasonId][sceneId]) || null;
  const pal = seasonal ? { ...base, ...seasonal } : base;
  const body = sceneId === 'garden' ? gardenScene(pal, phase, seasonId)
    : sceneId === 'nook' ? nookScene(pal, phase, seasonId)
    : homeScene(pal, phase, seasonId, decor);
  return `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}

/* ---------------------------------------------------------------- playdate garden */
/* The garden two pets share for an afternoon. What they choose to do shapes
   it: leaves come down for a chase, a picnic goes out for a snack, and the
   light turns gold for sitting together. */
function playdateDecor(act) {
  if (act === 'leaf') {
    const leaves = [[62, 52, 7, 18], [118, 76, 5.4, 52], [176, 46, 6.2, -20], [232, 92, 5, 36], [290, 58, 6.8, 70], [338, 104, 5.2, -12], [150, 118, 4.4, 44]];
    return `<g>
      ${leaves.map(([x, y, s, a], i) => `<g transform="translate(${x} ${y}) rotate(${a})" opacity="${(0.86 - (i % 3) * 0.12).toFixed(2)}">
        <path d="M${-s} 0 q ${s * 0.5} ${-s * 0.9} ${s * 2} 0 q ${-s * 1.5} ${s * 0.9} ${-s * 2} 0 Z" fill="${LEAF_COLS[i % 4]}"/>
        <path d="M${-s} 0 H ${s}" stroke="#7a4a22" stroke-width="0.9" opacity="0.5"/>
      </g>`).join('')}
      <path d="M34 94 q 26 -18 56 -6 q 20 8 40 -2" stroke="#fff6e0" stroke-width="2" fill="none" opacity="0.34" stroke-linecap="round"/>
      <path d="M246 128 q 28 -14 54 -2 q 16 6 30 -2" stroke="#fff6e0" stroke-width="2" fill="none" opacity="0.28" stroke-linecap="round"/>
      <path d="M96 140 q 22 -10 44 0" stroke="#fff6e0" stroke-width="1.6" fill="none" opacity="0.24" stroke-linecap="round"/>
    </g>`;
  }
  if (act === 'snack') {
    return `<g>
      <ellipse cx="200" cy="166" rx="92" ry="20" fill="#2a1c0e" opacity="0.16"/>
      <path d="M120 152 h160 l-13 32 h-134 Z" fill="#f6ecd8"/>
      <path d="M120 152 h160 l-3 7 h-154 Z" fill="#fffaf1" opacity="0.7"/>
      <g stroke="#d98a92" stroke-width="3" opacity="0.5">
        <path d="M130 166 h140 M138 178 h124"/>
      </g>
      <g stroke="#7fa9c4" stroke-width="2" opacity="0.42">
        <path d="M156 156 v26 M200 156 v26 M244 156 v26"/>
      </g>
      <ellipse cx="168" cy="154" rx="25" ry="8.6" fill="#fffaf1"/>
      <ellipse cx="168" cy="152" rx="19" ry="6" fill="#f0e6d2"/>
      <circle cx="160" cy="148" r="6.8" fill="#c96b4a"/>
      <path d="M160 141 q 2 -4 5 -5" stroke="#6f8c5c" stroke-width="1.6" fill="none"/>
      <circle cx="178" cy="146" r="5.2" fill="#e8b04b"/>
      <ellipse cx="238" cy="156" rx="21" ry="7.6" fill="#fffaf1"/>
      <ellipse cx="238" cy="154" rx="16" ry="5.2" fill="#c9dcf0" opacity="0.92"/>
      <ellipse cx="238" cy="152" rx="11" ry="3.2" fill="#e4f0fb" opacity="0.8"/>
    </g>`;
  }
  if (act === 'sit') {
    return `<g>
      <ellipse cx="200" cy="110" rx="160" ry="74" fill="#ffd9a0" opacity="0.18"/>
      <ellipse cx="120" cy="168" rx="36" ry="10" fill="#2a1c0e" opacity="0.18"/>
      <path d="M84 156 q 36 -24 72 0 q 4 14 -36 14 q -40 0 -36 -14 Z" fill="#8b7bb8" opacity="0.8"/>
      <ellipse cx="120" cy="152" rx="26" ry="6.4" fill="#a596c9" opacity="0.6"/>
      <ellipse cx="280" cy="170" rx="36" ry="10" fill="#2a1c0e" opacity="0.18"/>
      <path d="M244 158 q 36 -24 72 0 q 4 14 -36 14 q -40 0 -36 -14 Z" fill="#7fa9c4" opacity="0.78"/>
      <ellipse cx="280" cy="154" rx="26" ry="6.4" fill="#a3c6dc" opacity="0.55"/>
      <g fill="#fff3c8">
        <circle cx="206" cy="72" r="2.2" opacity="0.6"/>
        <circle cx="244" cy="56" r="1.8" opacity="0.5"/>
        <circle cx="172" cy="60" r="1.6" opacity="0.5"/>
        <circle cx="130" cy="88" r="1.4" opacity="0.4"/>
      </g>
    </g>`;
  }
  return `<g><ellipse cx="200" cy="116" rx="150" ry="70" fill="#fff0c8" opacity="0.14"/></g>`;
}

export function playdateSceneSVG(actId, season) {
  const base = { sky: ['#b8dced', '#eef2cf'], floor: '#b7c48a', wall: '#dfecc4', accent: '#7d9a6b', detail: '#e8b04b' };
  const seasonId = season === undefined || season === null ? seasonOfDate(new Date()) : season;
  const seasonal = (SEASON_SCENE[seasonId] && SEASON_SCENE[seasonId].garden) || null;
  const pal = seasonal ? { ...base, ...seasonal } : base;
  const act = actId === 'leaf' || actId === 'snack' || actId === 'sit' ? actId : null;
  const phase = act === 'sit' ? 'dusk' : 'day';
  const body = gardenScene(pal, phase, seasonId) + playdateDecor(act);
  return `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}

/* small adventure spot illustrations */
export function spotArt(spotId, phase = 'day') {
  const night = phase === 'night';
  const dusk = phase === 'dusk' || phase === 'dawn';
  const tint = {
    meadow: night ? '#3f5a44' : '#a9c47a',
    creekside: night ? '#3f5a6a' : '#8fc0d4',
    oldorchard: night ? '#4a3d2a' : '#d9a85c',
    hilltop: night ? '#3a4458' : '#b9c9d9',
  }[spotId] || '#a9c47a';
  const skyTop = night ? '#2c3c55' : dusk ? lightenHex(tint, 0.32) : lightenHex(tint, 0.55);
  const skyBot = night ? '#4a5a72' : dusk ? mixHex(tint, '#f3cfae', 0.6) : lightenHex(tint, 0.78);
  let detail = '';
  if (spotId === 'meadow') {
    detail = `<ellipse cx="150" cy="88" rx="46" ry="16" fill="${darkenHex(tint, 0.12)}" opacity="0.75"/>
      <path d="M0 74 q 40 -16 88 -2 q 44 -18 96 4 v 22 H0 Z" fill="${darkenHex(tint, 0.16)}"/>
      <g stroke="${darkenHex(tint, 0.34)}" stroke-width="1.4" opacity="0.65"><path d="M20 96v-10M24 96v-7M44 98v-14M48 98v-9M70 96v-8M140 96v-12M144 96v-8M164 98v-9"/></g>
      <g fill="${night ? '#8a6a7a' : '#f7d98a'}"><circle cx="34" cy="88" r="2.4"/><circle cx="120" cy="90" r="2.2"/><circle cx="176" cy="86" r="2.6"/></g>
      <circle cx="150" cy="42" r="16" fill="${night ? '#dfe7f2' : '#f7d98a'}" opacity="0.18"/>
      <circle cx="150" cy="42" r="7" fill="${night ? '#dfe7f2' : '#f7d98a'}" opacity="0.9"/>`;
  } else if (spotId === 'creekside') {
    detail = `<path d="M0 62 q 50 10 100 0 q 50 -10 100 0 v 34 H0 Z" fill="${darkenHex(tint, 0.24)}"/>
      <path d="M0 78 q 40 8 96 0 q 56 -8 104 2" stroke="${night ? '#7f95a8' : '#e8f4fa'}" stroke-width="5" fill="none" opacity="0.7"/>
      <path d="M8 74 q 30 5 62 1 M120 82 q 26 4 52 0" stroke="${night ? '#6a8094' : '#ffffff'}" stroke-width="1.6" fill="none" opacity="0.5"/>
      <ellipse cx="40" cy="70" rx="9" ry="4" fill="${night ? '#4a5a6a' : '#cfd8dd'}"/>
      <ellipse cx="120" cy="74" rx="7" ry="3.4" fill="${night ? '#4a5a6a' : '#cfd8dd'}"/>
      <path d="M164 46 q 0 -10 -6 -14 M164 48 q 5 -9 10 -12" stroke="${darkenHex(tint, 0.36)}" stroke-width="2" fill="none"/>
      <ellipse cx="176" cy="40" rx="7" ry="3.6" fill="${darkenHex(tint, 0.2)}" transform="rotate(22 176 40)"/>`;
  } else if (spotId === 'oldorchard') {
    detail = `<path d="M26 80v-26" stroke="${darkenHex(tint, 0.42)}" stroke-width="6" stroke-linecap="round"/>
      <path d="M26 60 q -10 -8 -16 -16 M26 64 q 10 -6 16 -14" stroke="${darkenHex(tint, 0.42)}" stroke-width="2.6" fill="none"/>
      <circle cx="26" cy="46" r="20" fill="${darkenHex(tint, 0.18)}"/>
      <circle cx="46" cy="54" r="14" fill="${darkenHex(tint, 0.1)}"/>
      <circle cx="10" cy="54" r="12" fill="${darkenHex(tint, 0.24)}"/>
      <circle cx="32" cy="36" r="8" fill="${lightenHex(tint, 0.12)}" opacity="0.6"/>
      <circle cx="34" cy="88" r="4.4" fill="#c96b4a" opacity="0.85"/>
      <circle cx="52" cy="92" r="3.6" fill="#c96b4a" opacity="0.7"/>
      <circle cx="16" cy="90" r="3" fill="#d99a3a" opacity="0.7"/>
      <ellipse cx="34" cy="96" rx="34" ry="6" fill="${darkenHex(tint, 0.3)}" opacity="0.4"/>`;
  } else if (spotId === 'hilltop') {
    detail = `<path d="M0 70 q 30 -24 62 -10 q 26 -20 54 2 q 30 -14 84 8 v 26 H0 Z" fill="${darkenHex(tint, 0.2)}"/>
      <path d="M0 82 q 44 -10 88 2 q 54 -10 112 4 v 14 H0 Z" fill="${darkenHex(tint, 0.3)}" opacity="0.7"/>
      <rect x="112" y="58" width="52" height="4" rx="2" fill="${darkenHex(tint, 0.42)}"/>
      <path d="M120 62v14M156 62v14" stroke="${darkenHex(tint, 0.42)}" stroke-width="3"/>
      <path d="M118 54 q 20 -6 40 0" stroke="${darkenHex(tint, 0.42)}" stroke-width="1.6" fill="none"/>
      <circle cx="42" cy="34" r="16" fill="${night ? '#dfe7f2' : '#f7d98a'}" opacity="0.16"/>
      <circle cx="42" cy="34" r="9" fill="${night ? '#dfe7f2' : '#f7d98a'}"/>`;
  } else {
    detail = `<path d="M0 74 q 60 -14 110 0 q 50 -10 90 4 v 22 H0 Z" fill="${darkenHex(tint, 0.18)}"/>`;
  }
  return `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><linearGradient id="sa${spotId}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skyTop}"/><stop offset="100%" stop-color="${skyBot}"/>
    </linearGradient></defs>
    <rect width="200" height="100" fill="url(#sa${spotId})"/>
    ${night ? `<circle cx="42" cy="26" r="9" fill="#f2ecd8" opacity="0.9"/><circle cx="38" cy="23" r="9" fill="${skyTop}"/>` : ''}
    ${detail}
    <rect width="200" height="100" fill="${night ? '#1d2434' : '#000000'}" opacity="${night ? 0.12 : 0}"/>
  </svg>`;
}

