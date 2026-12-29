/* Habitat Pets — scene backgrounds.
   Three scenes, each lit by the real clock (dawn / day / dusk / night).
   Everything is drawn in SVG: layered sky, light shafts, wood, rugs, plants
   and weather, so the room feels like somewhere rather than a backdrop. */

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
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fdf8e8" opacity="${(0.35 + ((i * 7) % 10) / 18).toFixed(2)}"/>`;
  }
  return s;
}

function clouds(w, h, phase, tint = '#ffffff') {
  const op = phase === 'night' ? 0.1 : phase === 'dusk' ? 0.4 : 0.72;
  const c = [
    [0.18, 0.16, 22], [0.62, 0.1, 18], [0.86, 0.22, 15],
  ];
  return c.map(([px, py, r], i) => `
    <g opacity="${op}">
      <ellipse cx="${px * w}" cy="${py * h}" rx="${r}" ry="${r * 0.52}" fill="${tint}"/>
      <ellipse cx="${px * w + r * 0.6}" cy="${py * h + r * 0.12}" rx="${r * 0.7}" ry="${r * 0.4}" fill="${tint}"/>
      <ellipse cx="${px * w - r * 0.55}" cy="${py * h + r * 0.16}" rx="${r * 0.6}" ry="${r * 0.36}" fill="${tint}"/>
    </g>`).join('');
}

function butterflies(w, h, phase) {
  if (phase === 'night') return '';
  const items = [[0.2, 0.62, 1], [0.72, 0.5, -1], [0.56, 0.7, 1]];
  return items.map(([px, py, dir]) => `
    <g transform="translate(${px * w} ${py * h}) rotate(${dir * 18})" opacity="0.75">
      <ellipse cx="-3" cy="0" rx="3.4" ry="2.2" fill="#f6e6c8"/>
      <ellipse cx="3" cy="0" rx="3.4" ry="2.2" fill="#f0d8b4"/>
      <rect x="-0.5" y="-3" width="1" height="6" rx="0.5" fill="#8a6a45"/>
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

/* ---------------------------------------------------------------- home */
function homeScene(pal, phase, season) {
  const ph = PHASE[phase];
  const W = 400, H = 260;
  const sky = ph.sky || pal.sky;
  const lit = ph.light;
  return `
  <defs>
    <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${sky[0]}"/>
      <stop offset="100%" stop-color="${sky[1]}"/>
    </linearGradient>
    <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${pal.wall}"/>
      <stop offset="100%" stop-color="${lightenHex(pal.wall, 0.18)}"/>
    </linearGradient>
    <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lightenHex(pal.floor, 0.12)}"/>
      <stop offset="100%" stop-color="${darkenHex(pal.floor, 0.14)}"/>
    </linearGradient>
    <radialGradient id="warmG" cx="52%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#ffe7b8" stop-opacity="${(0.5 * lit).toFixed(2)}"/>
      <stop offset="100%" stop-color="#ffe7b8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="shaftG" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#fff3d6" stop-opacity="${ph.shaft}"/>
      <stop offset="100%" stop-color="#fff3d6" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="nightVig" cx="50%" cy="40%" r="72%">
      <stop offset="0%" stop-color="#1d2434" stop-opacity="0"/>
      <stop offset="100%" stop-color="#1d2434" stop-opacity="${(ph.floorTint * 1.2).toFixed(2)}"/>
    </radialGradient>
    <radialGradient id="lampG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffd489" stop-opacity="${phase === 'night' ? 0.55 : phase === 'dusk' ? 0.32 : 0.16}"/>
      <stop offset="100%" stop-color="#ffd489" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#wallG)"/>
  <!-- subtle wallpaper stripes -->
  <g opacity="0.05">
    ${Array.from({ length: 20 }).map((_, i) => `<rect x="${i * 21}" y="0" width="9" height="184" fill="#7a5a3a"/>`).join('')}
  </g>
  <!-- window -->
  <g>
    <rect x="118" y="26" width="164" height="128" rx="8" fill="url(#skyG)"/>
    ${ph.stars ? stars(Math.round(14 * ph.stars), 164, 128, 118, 26) : ''}
    ${clouds(164, 128, phase, '#ffffff').replace(/cx="([\d.]+)"/g, (m, v) => `cx="${(+v + 118).toFixed(1)}"`).replace(/cy="([\d.]+)"/g, (m, v) => `cy="${(+v + 26).toFixed(1)}"`)}
    <circle cx="248" cy="${28 + ph.sunY * 96}" r="${phase === 'night' ? 11 : 15}" fill="${ph.sun}" opacity="${phase === 'night' ? 0.9 : 0.82}"/>
    ${phase === 'night' ? `<circle cx="244" cy="${24 + ph.sunY * 96}" r="11" fill="${sky[0]}" opacity="0.85"/>` : ''}
    <!-- distant hills -->
    <path d="M118 132 q 34 -26 62 -6 q 22 -22 44 2 q 28 -18 58 4 v 22 h -164 Z" fill="${phase === 'night' ? '#39485c' : '#9fb98a'}" opacity="0.85"/>
    <path d="M118 140 q 40 -14 78 2 q 34 -14 86 4 v 8 h -164 Z" fill="${phase === 'night' ? '#2f3c4d' : '#7f9a6b'}" opacity="0.9"/>
    <rect x="118" y="26" width="164" height="128" rx="8" fill="none" stroke="#f6ecd8" stroke-width="6"/>
    <path d="M200 26v128M118 90h164" stroke="#f6ecd8" stroke-width="4"/>
    <rect x="112" y="152" width="176" height="7" rx="3" fill="#e8d6ba"/>
  </g>
  <!-- light shaft -->
  <path d="M132 154 L282 154 L340 250 L74 250 Z" fill="url(#shaftG)" opacity="0.9"/>
  <!-- shelf left -->
  <g>
    <rect x="34" y="52" width="62" height="6" rx="2" fill="#b98a5c"/>
    <rect x="42" y="36" width="10" height="16" rx="2" fill="${pal.detail}" opacity="0.85"/>
    <rect x="55" y="40" width="9" height="12" rx="2" fill="${pal.accent}" opacity="0.8"/>
    <rect x="67" y="33" width="11" height="19" rx="2" fill="#8b7bb8" opacity="0.75"/>
    <path d="M78 52c0-9 4-14 6-18M82 52c0-7-3-12-6-15" stroke="#6f8c5c" stroke-width="2.2" fill="none"/>
    <ellipse cx="79" cy="34" rx="5" ry="4" fill="#7d9a6b"/>
    <ellipse cx="75" cy="39" rx="4" ry="3.4" fill="#8aa877"/>
  </g>
  <!-- shelf right -->
  <g>
    <rect x="312" y="56" width="58" height="6" rx="2" fill="#b98a5c"/>
    <rect x="318" y="40" width="9" height="16" rx="2" fill="#8b7bb8" opacity="0.8"/>
    <rect x="329" y="44" width="8" height="12" rx="2" fill="${pal.detail}" opacity="0.85"/>
    <path d="M354 56c0-8 4-13 7-16M358 56c0-6-3-11-6-13" stroke="#6f8c5c" stroke-width="2.2" fill="none"/>
    <ellipse cx="357" cy="38" rx="5" ry="4" fill="#7d9a6b"/>
  </g>
  <!-- picture frame -->
  <g>
    <rect x="30" y="96" width="46" height="38" rx="3" fill="#b98a5c"/>
    <rect x="34" y="100" width="38" height="30" rx="2" fill="${phase === 'night' ? '#3c4a5e' : '#cfe2ea'}"/>
    <circle cx="53" cy="112" r="6" fill="${phase === 'night' ? '#c9d3e2' : '#f7d98a'}" opacity="0.9"/>
    <path d="M34 124 q 12 -10 22 -3 q 8 -6 16 2 v 7 h -38 Z" fill="${phase === 'night' ? '#2f3c4d' : '#8aa877'}"/>
  </g>
  <!-- floor -->
  <rect y="182" width="${W}" height="${H - 182}" fill="url(#floorG)"/>
  <path d="M0 182h400" stroke="${darkenHex(pal.floor, 0.2)}" stroke-width="2.5"/>
  <g opacity="0.2" stroke="${darkenHex(pal.floor, 0.3)}" stroke-width="1">
    <path d="M0 202h400M0 222h400M0 242h400"/>
    <path d="M60 182v78M180 182v78M300 182v78"/>
  </g>
  <!-- rug -->
  <ellipse cx="200" cy="238" rx="136" ry="27" fill="${pal.accent}" opacity="0.3"/>
  <ellipse cx="200" cy="238" rx="136" ry="27" fill="none" stroke="${pal.accent}" stroke-width="3.5" opacity="0.5" stroke-dasharray="8 7"/>
  <ellipse cx="200" cy="238" rx="104" ry="19" fill="${lightenHex(pal.accent, 0.4)}" opacity="0.3"/>
  <ellipse cx="200" cy="238" rx="72" ry="12" fill="${pal.accent}" opacity="0.18"/>
  <!-- side table + bowl -->
  <g>
    <rect x="332" y="196" width="34" height="5" rx="2" fill="#b98a5c"/>
    <rect x="340" y="201" width="4" height="30" fill="#a3764a"/>
    <rect x="354" y="201" width="4" height="30" fill="#a3764a"/>
    <ellipse cx="349" cy="196" rx="11" ry="4.6" fill="${pal.detail}" opacity="0.9"/>
    <ellipse cx="349" cy="195" rx="8" ry="3" fill="${lightenHex(pal.detail, 0.4)}" opacity="0.8"/>
  </g>
  <!-- plant in a pot -->
  <g>
    <path d="M36 214 h30 l-4 22 h-22 Z" fill="${pal.accent}" opacity="0.9"/>
    <path d="M51 214 v-20" stroke="#6f8c5c" stroke-width="2.4" fill="none"/>
    <ellipse cx="44" cy="196" rx="9" ry="5" fill="#7d9a6b" transform="rotate(-24 44 196)"/>
    <ellipse cx="59" cy="192" rx="9" ry="5" fill="#8aa877" transform="rotate(22 59 192)"/>
    <ellipse cx="51" cy="188" rx="8" ry="5" fill="#6f8c5c"/>
  </g>
  <!-- cushion -->
  <ellipse cx="96" cy="224" rx="30" ry="15" fill="${pal.detail}" opacity="0.32"/>
  <ellipse cx="96" cy="221" rx="30" ry="14" fill="${lightenHex(pal.detail, 0.45)}" opacity="0.55"/>
  <!-- floor lamp, glowing in the evening -->
  <g>
    <circle cx="352" cy="150" r="58" fill="url(#lampG)"/>
    <path d="M352 160v56" stroke="#8a6a45" stroke-width="4"/>
    <ellipse cx="352" cy="218" rx="17" ry="5" fill="#8a6a45"/>
    <path d="M336 160h32l-5 -22h-22 Z" fill="${phase === 'night' || phase === 'dusk' ? '#ffe6a8' : '#f0e0bc'}" opacity="0.95"/>
  </g>
  ${seasonDecor('home', season, phase)}
  <rect width="${W}" height="${H}" fill="url(#warmG)"/>
  <rect width="${W}" height="${H}" fill="url(#nightVig)"/>
  `;
}

/* ---------------------------------------------------------------- garden */
function gardenScene(pal, phase, season) {
  const ph = PHASE[phase];
  const W = 400, H = 260;
  const sky = ph.sky || pal.sky;
  const grass = phase === 'night' ? '#3f5442' : pal.floor;
  return `
  <defs>
    <linearGradient id="gskyG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${sky[0]}"/>
      <stop offset="100%" stop-color="${sky[1]}"/>
    </linearGradient>
    <linearGradient id="ggrassG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lightenHex(grass, 0.16)}"/>
      <stop offset="100%" stop-color="${darkenHex(grass, 0.16)}"/>
    </linearGradient>
    <radialGradient id="gwarmG" cx="50%" cy="18%" r="76%">
      <stop offset="0%" stop-color="#ffecc4" stop-opacity="${(0.44 * ph.light).toFixed(2)}"/>
      <stop offset="100%" stop-color="#ffecc4" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gnightVig" cx="50%" cy="46%" r="72%">
      <stop offset="0%" stop-color="#1d2434" stop-opacity="0"/>
      <stop offset="100%" stop-color="#1d2434" stop-opacity="${(ph.floorTint * 1.6).toFixed(2)}"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#gskyG)"/>
  ${ph.stars ? stars(Math.round(26 * ph.stars), W, 150) : ''}
  ${clouds(W, 150, phase, '#ffffff')}
  <circle cx="316" cy="${26 + ph.sunY * 88}" r="${phase === 'night' ? 13 : 18}" fill="${ph.sun}" opacity="${phase === 'night' ? 0.9 : 0.7}"/>
  <!-- far hills -->
  <path d="M0 150 q 60 -22 118 0 q 70 -30 132 2 q 60 -20 150 2 v 12 H0 Z" fill="${phase === 'night' ? '#3d5a44' : '#93b27a'}"/>
  <path d="M0 162 q 80 -14 150 4 q 90 -20 250 2 v 12 H0 Z" fill="url(#ggrassG)"/>
  <!-- fence -->
  <g stroke="${phase === 'night' ? '#5a4a3a' : '#c2a071'}" stroke-width="5" stroke-linecap="round">
    <path d="M18 128v46M56 122v48M94 130v44"/>
    <path d="M10 142h94M10 156h94" stroke-width="3.5"/>
  </g>
  <!-- tree -->
  <g>
    <path d="M330 178v-26" stroke="${phase === 'night' ? '#4a3b2e' : '#8a6a4a'}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="330" cy="134" r="34" fill="${phase === 'night' ? '#2f4a38' : '#7ea063'}"/>
    <circle cx="308" cy="148" r="22" fill="${phase === 'night' ? '#365540' : '#8cad6d'}"/>
    <circle cx="352" cy="148" r="20" fill="${phase === 'night' ? '#2c4634' : '#71945a'}"/>
    <circle cx="322" cy="116" r="16" fill="${phase === 'night' ? '#3a5a42' : '#95b878'}" opacity="0.8"/>
  </g>
  <!-- second tree, distant -->
  <g opacity="0.7">
    <path d="M186 152v-14" stroke="${phase === 'night' ? '#3d4a3a' : '#9a8262'}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="186" cy="130" r="15" fill="${phase === 'night' ? '#2f4a38' : '#88a86c'}"/>
    <circle cx="198" cy="136" r="10" fill="${phase === 'night' ? '#365540' : '#7ea063'}"/>
  </g>
  <!-- flagstone path -->
  <ellipse cx="200" cy="234" rx="126" ry="24" fill="${phase === 'night' ? '#5c5f63' : '#cfc7b4'}" opacity="0.92"/>
  <ellipse cx="200" cy="232" rx="114" ry="20" fill="${phase === 'night' ? '#6b6e72' : '#ded7c6'}"/>
  <g opacity="0.5" stroke="${phase === 'night' ? '#4a4d50' : '#bdb49f'}" stroke-width="1.2" fill="none">
    <path d="M120 232 h160M140 222 h120M160 242 h80"/>
  </g>
  <!-- flowers -->
  <g>
    ${[[66, 196, '#e59aa4'], [78, 204, '#e8c06a'], [52, 208, '#f0e6c8'], [336, 200, '#e59aa4'], [348, 208, '#e8c06a']]
      .map(([x, y, c]) => `<g><path d="M${x} ${y + 4}v12" stroke="${phase === 'night' ? '#3f5a44' : '#6f8c5c'}" stroke-width="1.6"/>
        <circle cx="${x}" cy="${y}" r="4" fill="${phase === 'night' ? '#8a6a7a' : c}"/>
        <circle cx="${x}" cy="${y}" r="1.4" fill="${phase === 'night' ? '#6a5a6a' : '#fff3c8'}"/></g>`).join('')}
  </g>
  <!-- grass tufts -->
  <g stroke="${phase === 'night' ? '#324a38' : '#8fae74'}" stroke-width="1.6" stroke-linecap="round" opacity="0.7">
    ${Array.from({ length: 14 }).map((_, i) => {
      const x = 20 + i * 27;
      const y = 186 + (i % 3) * 6;
      return `<path d="M${x} ${y} l-2 -7 M${x + 3} ${y} l1 -8"/>`;
    }).join('')}
  </g>
  ${butterflies(W, H, phase)}
  ${seasonDecor('garden', season, phase)}
  <rect width="${W}" height="${H}" fill="url(#gwarmG)"/>
  <rect width="${W}" height="${H}" fill="url(#gnightVig)"/>
  `;
}

/* ---------------------------------------------------------------- nook */
function nookScene(pal, phase, season) {
  const ph = PHASE[phase];
  const W = 400, H = 260;
  const sky = ph.sky || pal.sky;
  const night = phase === 'night' || phase === 'dusk';
  return `
  <defs>
    <linearGradient id="nskyG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${sky[0]}"/>
      <stop offset="100%" stop-color="${sky[1]}"/>
    </linearGradient>
    <linearGradient id="nwallG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${pal.wall}"/>
      <stop offset="100%" stop-color="${darkenHex(pal.wall, 0.14)}"/>
    </linearGradient>
    <linearGradient id="nfloorG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lightenHex(pal.floor, 0.1)}"/>
      <stop offset="100%" stop-color="${darkenHex(pal.floor, 0.18)}"/>
    </linearGradient>
    <radialGradient id="nlampG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffd489" stop-opacity="${(0.46 + ph.floorTint * 0.3).toFixed(2)}"/>
      <stop offset="100%" stop-color="#ffd489" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="nnightVig" cx="50%" cy="40%" r="72%">
      <stop offset="0%" stop-color="#1d2434" stop-opacity="0"/>
      <stop offset="100%" stop-color="#1d2434" stop-opacity="${(ph.floorTint * 1.3).toFixed(2)}"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#nwallG)"/>
  <!-- big window with rain -->
  <rect x="86" y="20" width="228" height="146" rx="10" fill="url(#nskyG)"/>
  ${ph.stars ? stars(Math.round(8 * ph.stars), 228, 146, 86, 20) : ''}
  ${clouds(228, 146, phase, '#e8eef2').replace(/cx="([\d.]+)"/g, (m, v) => `cx="${(+v + 86).toFixed(1)}"`).replace(/cy="([\d.]+)"/g, (m, v) => `cy="${(+v + 20).toFixed(1)}"`)}
  <g stroke="#c9d6de" stroke-width="1.4" stroke-linecap="round" opacity="0.5">
    ${Array.from({ length: 26 }).map((_, i) => {
      const x = 92 + ((i * 37) % 214);
      const y = 24 + ((i * 53) % 132);
      return `<path d="M${x} ${y} l -3 11"/>`;
    }).join('')}
  </g>
  <path d="M86 128 q 56 -22 108 -4 q 52 -20 120 6 v 36 H86 Z" fill="${phase === 'night' ? '#39485c' : '#95ae8b'}" opacity="0.8"/>
  <rect x="86" y="20" width="228" height="146" rx="10" fill="none" stroke="${lightenHex(pal.wall, 0.4)}" stroke-width="8"/>
  <path d="M200 20v146M86 93h228" stroke="${lightenHex(pal.wall, 0.4)}" stroke-width="5"/>
  <!-- curtains -->
  <path d="M78 20 q 16 60 4 150 h -22 q 14 -74 0 -150 Z" fill="${phase === 'night' ? '#4a4f5c' : pal.detail}" opacity="0.85"/>
  <path d="M322 20 q -16 60 -4 150 h 22 q -14 -74 0 -150 Z" fill="${phase === 'night' ? '#4a4f5c' : pal.detail}" opacity="0.85"/>
  <!-- window seat -->
  <rect x="70" y="166" width="260" height="12" rx="5" fill="${darkenHex(pal.floor, 0.1)}"/>
  <rect x="82" y="178" width="236" height="26" fill="${lightenHex(pal.floor, 0.12)}" opacity="0.8"/>
  <!-- cushion on sill -->
  <ellipse cx="200" cy="164" rx="54" ry="12" fill="${phase === 'night' ? '#7a5f6a' : '#e2b3b8'}"/>
  <ellipse cx="200" cy="160" rx="54" ry="11" fill="${phase === 'night' ? '#8a6b76' : '#f0cdd0'}"/>
  <ellipse cx="200" cy="158" rx="34" ry="7" fill="${phase === 'night' ? '#96727f' : '#f8dfe1'}" opacity="0.7"/>
  <!-- floor -->
  <rect y="204" width="${W}" height="${H - 204}" fill="url(#nfloorG)"/>
  <path d="M0 204h400" stroke="${darkenHex(pal.floor, 0.24)}" stroke-width="2.5"/>
  <g opacity="0.2" stroke="${darkenHex(pal.floor, 0.35)}" stroke-width="1">
    <path d="M0 222h400M0 242h400"/><path d="M90 204v56M220 204v56M330 204v56"/>
  </g>
  <!-- rug -->
  <ellipse cx="180" cy="240" rx="90" ry="18" fill="${pal.accent}" opacity="0.22"/>
  <ellipse cx="180" cy="240" rx="90" ry="18" fill="none" stroke="${pal.accent}" stroke-width="2.4" opacity="0.34" stroke-dasharray="6 6"/>
  <!-- lamp -->
  <g>
    <circle cx="348" cy="150" r="50" fill="url(#nlampG)"/>
    <path d="M348 150v66" stroke="${darkenHex(pal.floor, 0.3)}" stroke-width="4"/>
    <ellipse cx="348" cy="216" rx="18" ry="5" fill="${darkenHex(pal.floor, 0.3)}"/>
    <path d="M330 150h36l-5 -26h-26 Z" fill="${night ? '#ffe6a8' : '#f5e7c4'}" opacity="0.95"/>
    <path d="M330 150h36" stroke="${darkenHex(pal.floor, 0.2)}" stroke-width="2"/>
  </g>
  <!-- books -->
  <g>
    <rect x="34" y="228" width="30" height="7" rx="2" fill="${pal.accent}" opacity="0.85"/>
    <rect x="37" y="221" width="26" height="7" rx="2" fill="#8b7bb8" opacity="0.85"/>
    <rect x="40" y="214" width="22" height="7" rx="2" fill="${pal.detail}" opacity="0.85"/>
  </g>
  <!-- mug on the sill -->
  <g>
    <rect x="290" y="150" width="18" height="16" rx="4" fill="#f2ead8"/>
    <path d="M308 154 q 8 2 0 9" stroke="#f2ead8" stroke-width="3" fill="none"/>
    <ellipse cx="299" cy="150" rx="9" ry="2.6" fill="#c9a88a"/>
  </g>
  ${seasonDecor('nook', season, phase)}
  <rect width="${W}" height="${H}" fill="url(#nnightVig)"/>
  `;
}

/* ---------------------------------------------------------------- api */
export function sceneSVG(sceneId, phase, season) {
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
    : homeScene(pal, phase, seasonId);
  return `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}

function hexToRgb(h) {
  const s = h.replace('#', '');
  const v = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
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
    detail = `<path d="M0 74 q 40 -16 88 -2 q 44 -18 96 4 v 22 H0 Z" fill="${darkenHex(tint, 0.16)}"/>
      <g stroke="${darkenHex(tint, 0.3)}" stroke-width="1.4" opacity="0.6"><path d="M20 96v-10M44 98v-14M70 96v-8M140 96v-12M164 98v-9"/></g>
      <circle cx="150" cy="46" r="7" fill="${night ? '#dfe7f2' : '#f7d98a'}" opacity="0.9"/>`;
  } else if (spotId === 'creekside') {
    detail = `<path d="M0 62 q 50 10 100 0 q 50 -10 100 0 v 34 H0 Z" fill="${darkenHex(tint, 0.24)}"/>
      <path d="M0 78 q 40 8 96 0 q 56 -8 104 2" stroke="${night ? '#7f95a8' : '#e8f4fa'}" stroke-width="5" fill="none" opacity="0.7"/>
      <ellipse cx="40" cy="70" rx="9" ry="4" fill="${night ? '#4a5a6a' : '#cfd8dd'}"/>
      <ellipse cx="120" cy="74" rx="7" ry="3.4" fill="${night ? '#4a5a6a' : '#cfd8dd'}"/>`;
  } else if (spotId === 'oldorchard') {
    detail = `<path d="M26 78v-24" stroke="${darkenHex(tint, 0.42)}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="26" cy="46" r="20" fill="${darkenHex(tint, 0.18)}"/>
      <circle cx="46" cy="54" r="14" fill="${darkenHex(tint, 0.1)}"/>
      <circle cx="34" cy="88" r="4.4" fill="#c96b4a" opacity="0.85"/>
      <circle cx="52" cy="92" r="3.6" fill="#c96b4a" opacity="0.7"/>`;
  } else if (spotId === 'hilltop') {
    detail = `<path d="M0 70 q 30 -24 62 -10 q 26 -20 54 2 q 30 -14 84 8 v 26 H0 Z" fill="${darkenHex(tint, 0.2)}"/>
      <rect x="112" y="58" width="52" height="4" rx="2" fill="${darkenHex(tint, 0.42)}"/>
      <path d="M120 62v14M156 62v14" stroke="${darkenHex(tint, 0.42)}" stroke-width="3"/>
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
  </svg>`;
}
