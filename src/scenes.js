/* Habitat Pets — scene backgrounds.
   Three scenes, each lit by the real clock (dawn / day / dusk / night). */

const PHASE = {
  dawn: { label: 'Dawn', sky: ['#f6d9c0', '#f7ecd9'], sun: '#f3b06a', sunY: 0.62, light: 0.55, stars: 0, floorTint: 0.1 },
  day: { label: 'Day', sky: null, sun: '#f7d98a', sunY: 0.24, light: 1, stars: 0, floorTint: 0 },
  dusk: { label: 'Dusk', sky: ['#e8b7a0', '#d9c3b4'], sun: '#e08f5c', sunY: 0.58, light: 0.72, stars: 0.15, floorTint: 0.22 },
  night: { label: 'Night', sky: ['#2c3c55', '#4a5a72'], sun: '#dfe7f2', sunY: 0.22, light: 0.34, stars: 1, floorTint: 0.42 },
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

function stars(count, w, h) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = ((i * 71.3 + 13) % 100) / 100 * w;
    const y = ((i * 37.7 + 7) % 40) / 100 * h;
    const r = 0.7 + ((i * 13) % 10) / 14;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fdf8e8" opacity="${0.35 + ((i * 7) % 10) / 18}"/>`;
  }
  return s;
}

/* ---------------------------------------------------------------- home */
function homeScene(pal, phase) {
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
      <stop offset="100%" stop-color="${lightenHex(pal.wall, 0.16)}"/>
    </linearGradient>
    <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lightenHex(pal.floor, 0.1)}"/>
      <stop offset="100%" stop-color="${darkenHex(pal.floor, 0.12)}"/>
    </linearGradient>
    <radialGradient id="warmG" cx="52%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#ffe7b8" stop-opacity="${0.5 * lit}"/>
      <stop offset="100%" stop-color="#ffe7b8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="nightVig" cx="50%" cy="40%" r="72%">
      <stop offset="0%" stop-color="#1d2434" stop-opacity="0"/>
      <stop offset="100%" stop-color="#1d2434" stop-opacity="${ph.floorTint * 1.5}"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#wallG)"/>
  <!-- window -->
  <g>
    <rect x="118" y="26" width="164" height="128" rx="6" fill="url(#skyG)"/>
    ${ph.stars ? stars(Math.round(14 * ph.stars), 164, 128).replace(/cx="([\d.]+)"/g, (m, v) => `cx="${(+v + 118).toFixed(1)}"`).replace(/cy="([\d.]+)"/g, (m, v) => `cy="${(+v + 26).toFixed(1)}"`) : ''}
    <circle cx="248" cy="${28 + ph.sunY * 96}" r="${phase === 'night' ? 11 : 15}" fill="${ph.sun}" opacity="${phase === 'night' ? 0.9 : 0.82}"/>
    ${phase === 'night' ? `<circle cx="244" cy="${24 + ph.sunY * 96}" r="11" fill="${sky[0]}" opacity="0.85"/>` : ''}
    <!-- distant hills -->
    <path d="M118 132 q 34 -26 62 -6 q 22 -22 44 2 q 28 -18 58 4 v 22 h -164 Z" fill="${phase === 'night' ? '#39485c' : '#9fb98a'}" opacity="0.85"/>
    <path d="M118 140 q 40 -14 78 2 q 34 -14 86 4 v 8 h -164 Z" fill="${phase === 'night' ? '#2f3c4d' : '#7f9a6b'}" opacity="0.9"/>
    <rect x="118" y="26" width="164" height="128" rx="6" fill="none" stroke="#f6ecd8" stroke-width="5"/>
    <path d="M200 26v128M118 90h164" stroke="#f6ecd8" stroke-width="4"/>
  </g>
  <!-- shelf -->
  <g>
    <rect x="34" y="52" width="62" height="6" rx="2" fill="#b98a5c"/>
    <rect x="42" y="36" width="10" height="16" rx="2" fill="${pal.detail}" opacity="0.85"/>
    <rect x="55" y="40" width="9" height="12" rx="2" fill="${pal.accent}" opacity="0.8"/>
    <rect x="67" y="33" width="11" height="19" rx="2" fill="#8b7bb8" opacity="0.75"/>
    <!-- plant -->
    <path d="M78 52c0-9 4-14 6-18M82 52c0-7-3-12-6-15" stroke="#6f8c5c" stroke-width="2.2" fill="none"/>
    <ellipse cx="79" cy="34" rx="5" ry="4" fill="#7d9a6b"/>
    <ellipse cx="75" cy="39" rx="4" ry="3.4" fill="#8aa877"/>
  </g>
  <g>
    <rect x="312" y="56" width="58" height="6" rx="2" fill="#b98a5c"/>
    <rect x="318" y="40" width="9" height="16" rx="2" fill="#8b7bb8" opacity="0.8"/>
    <rect x="329" y="44" width="8" height="12" rx="2" fill="${pal.detail}" opacity="0.85"/>
    <path d="M354 56c0-8 4-13 7-16M358 56c0-6-3-11-6-13" stroke="#6f8c5c" stroke-width="2.2" fill="none"/>
    <ellipse cx="357" cy="38" rx="5" ry="4" fill="#7d9a6b"/>
  </g>
  <!-- floor -->
  <rect y="182" width="${W}" height="${H - 182}" fill="url(#floorG)"/>
  <path d="M0 182h400" stroke="${darkenHex(pal.floor, 0.2)}" stroke-width="2.5"/>
  <g opacity="0.22" stroke="${darkenHex(pal.floor, 0.3)}" stroke-width="1">
    <path d="M0 200h400M0 220h400M0 240h400"/>
    <path d="M60 182v78M180 182v78M300 182v78"/>
  </g>
  <!-- rug -->
  <ellipse cx="200" cy="238" rx="132" ry="26" fill="${pal.accent}" opacity="0.32"/>
  <ellipse cx="200" cy="238" rx="132" ry="26" fill="none" stroke="${pal.accent}" stroke-width="3" opacity="0.45" stroke-dasharray="7 6"/>
  <ellipse cx="200" cy="238" rx="96" ry="17" fill="${lightenHex(pal.accent, 0.35)}" opacity="0.28"/>
  <!-- small side table + bowl -->
  <g>
    <rect x="332" y="196" width="34" height="5" rx="2" fill="#b98a5c"/>
    <rect x="340" y="201" width="4" height="30" fill="#a3764a"/>
    <rect x="354" y="201" width="4" height="30" fill="#a3764a"/>
    <ellipse cx="349" cy="196" rx="11" ry="4.6" fill="${pal.detail}" opacity="0.9"/>
    <ellipse cx="349" cy="195" rx="8" ry="3" fill="${lightenHex(pal.detail, 0.4)}" opacity="0.8"/>
  </g>
  <!-- cushion -->
  <ellipse cx="62" cy="222" rx="30" ry="15" fill="${pal.detail}" opacity="0.32"/>
  <ellipse cx="62" cy="219" rx="30" ry="14" fill="${lightenHex(pal.detail, 0.45)}" opacity="0.55"/>
  <rect width="${W}" height="${H}" fill="url(#warmG)"/>
  <rect width="${W}" height="${H}" fill="url(#nightVig)"/>
  `;
}

/* ---------------------------------------------------------------- garden */
function gardenScene(pal, phase) {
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
      <stop offset="0%" stop-color="${lightenHex(grass, 0.14)}"/>
      <stop offset="100%" stop-color="${darkenHex(grass, 0.14)}"/>
    </linearGradient>
    <radialGradient id="gwarmG" cx="50%" cy="18%" r="76%">
      <stop offset="0%" stop-color="#ffecc4" stop-opacity="${0.44 * ph.light}"/>
      <stop offset="100%" stop-color="#ffecc4" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gnightVig" cx="50%" cy="46%" r="72%">
      <stop offset="0%" stop-color="#1d2434" stop-opacity="0"/>
      <stop offset="100%" stop-color="#1d2434" stop-opacity="${ph.floorTint * 1.6}"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#gskyG)"/>
  ${ph.stars ? stars(Math.round(26 * ph.stars), W, 150) : ''}
  <circle cx="316" cy="${26 + ph.sunY * 88}" r="${phase === 'night' ? 13 : 18}" fill="${ph.sun}" opacity="${phase === 'night' ? 0.9 : 0.7}"/>
  <g opacity="0.9">
    <ellipse cx="66" cy="${phase === 'night' ? '#33503c' : '#8fae74'}" rx="0"/>
    <path d="M0 150 q 60 -22 118 0 q 70 -30 132 2 q 60 -20 150 2 v 12 H0 Z" fill="${phase === 'night' ? '#3d5a44' : '#93b27a'}"/>
    <path d="M0 162 q 80 -14 150 4 q 90 -20 250 2 v 12 H0 Z" fill="url(#ggrassG)"/>
  </g>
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
  </g>
  <!-- hills far -->
  <path d="M0 118 q 90 -34 178 -6 q 84 -24 222 8 v 16 H0 Z" fill="${phase === 'night' ? '#2b3f36' : '#a9c48a'}" opacity="0.75"/>
  <!-- flagstone -->
  <ellipse cx="200" cy="234" rx="124" ry="24" fill="${phase === 'night' ? '#5c5f63' : '#cfc7b4'}" opacity="0.92"/>
  <ellipse cx="200" cy="232" rx="112" ry="20" fill="${phase === 'night' ? '#6b6e72' : '#ded7c6'}"/>
  <!-- flowers -->
  <g>
    <circle cx="66" cy="196" r="4" fill="${phase === 'night' ? '#8a5a6a' : '#e59aa4'}"/>
    <circle cx="78" cy="204" r="3.4" fill="${phase === 'night' ? '#8a7a4a' : '#e8c06a'}"/>
    <circle cx="52" cy="208" r="3.2" fill="${phase === 'night' ? '#7a8a5a' : '#f0e6c8'}"/>
    <circle cx="336" cy="200" r="3.4" fill="${phase === 'night' ? '#8a5a6a' : '#e59aa4'}"/>
    <circle cx="348" cy="208" r="3" fill="${phase === 'night' ? '#8a7a4a' : '#e8c06a'}"/>
    <path d="M66 200v14M78 207v10M52 211v9M336 203v12M348 211v8" stroke="${phase === 'night' ? '#3f5a44' : '#6f8c5c'}" stroke-width="1.6"/>
  </g>
  <rect width="${W}" height="${H}" fill="url(#gwarmG)"/>
  <rect width="${W}" height="${H}" fill="url(#gnightVig)"/>
  `;
}

/* ---------------------------------------------------------------- nook */
function nookScene(pal, phase) {
  const ph = PHASE[phase];
  const W = 400, H = 260;
  const sky = ph.sky || pal.sky;
  return `
  <defs>
    <linearGradient id="nskyG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${sky[0]}"/>
      <stop offset="100%" stop-color="${sky[1]}"/>
    </linearGradient>
    <linearGradient id="nwallG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${pal.wall}"/>
      <stop offset="100%" stop-color="${darkenHex(pal.wall, 0.12)}"/>
    </linearGradient>
    <linearGradient id="nfloorG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lightenHex(pal.floor, 0.08)}"/>
      <stop offset="100%" stop-color="${darkenHex(pal.floor, 0.16)}"/>
    </linearGradient>
    <radialGradient id="nlampG" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffd489" stop-opacity="${0.42 + ph.floorTint * 0.3}"/>
      <stop offset="100%" stop-color="#ffd489" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="nnightVig" cx="50%" cy="40%" r="72%">
      <stop offset="0%" stop-color="#1d2434" stop-opacity="0"/>
      <stop offset="100%" stop-color="#1d2434" stop-opacity="${ph.floorTint * 1.3}"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#nwallG)"/>
  <!-- big window with rain -->
  <rect x="86" y="20" width="228" height="146" rx="8" fill="url(#nskyG)"/>
  ${ph.stars ? stars(Math.round(8 * ph.stars), 228, 146).replace(/cx="([\d.]+)"/g, (m, v) => `cx="${(+v + 86).toFixed(1)}"`).replace(/cy="([\d.]+)"/g, (m, v) => `cy="${(+v + 20).toFixed(1)}"`) : ''}
  <g stroke="#c9d6de" stroke-width="1.4" stroke-linecap="round" opacity="0.55">
    ${Array.from({ length: 26 }).map((_, i) => {
      const x = 92 + ((i * 37) % 214);
      const y = 24 + ((i * 53) % 132);
      return `<path d="M${x} ${y} l -3 11"/>`;
    }).join('')}
  </g>
  <path d="M86 128 q 56 -22 108 -4 q 52 -20 120 6 v 36 H86 Z" fill="${phase === 'night' ? '#39485c' : '#95ae8b'}" opacity="0.8"/>
  <rect x="86" y="20" width="228" height="146" rx="8" fill="none" stroke="${lightenHex(pal.wall, 0.35)}" stroke-width="7"/>
  <path d="M200 20v146M86 93h228" stroke="${lightenHex(pal.wall, 0.35)}" stroke-width="5"/>
  <!-- curtains -->
  <path d="M78 20 q 16 60 4 150 h -20 q 14 -74 0 -150 Z" fill="${phase === 'night' ? '#4a4f5c' : pal.detail}" opacity="0.85"/>
  <path d="M322 20 q -16 60 -4 150 h 20 q -14 -74 0 -150 Z" fill="${phase === 'night' ? '#4a4f5c' : pal.detail}" opacity="0.85"/>
  <!-- window seat -->
  <rect x="70" y="166" width="260" height="12" rx="4" fill="${darkenHex(pal.floor, 0.1)}"/>
  <rect x="82" y="178" width="236" height="26" fill="${lightenHex(pal.floor, 0.12)}" opacity="0.8"/>
  <!-- cushion on sill -->
  <ellipse cx="200" cy="164" rx="52" ry="12" fill="${phase === 'night' ? '#7a5f6a' : '#e2b3b8'}"/>
  <ellipse cx="200" cy="160" rx="52" ry="11" fill="${phase === 'night' ? '#8a6b76' : '#f0cdd0'}"/>
  <!-- floor -->
  <rect y="204" width="${W}" height="${H - 204}" fill="url(#nfloorG)"/>
  <path d="M0 204h400" stroke="${darkenHex(pal.floor, 0.24)}" stroke-width="2.5"/>
  <g opacity="0.2" stroke="${darkenHex(pal.floor, 0.35)}" stroke-width="1">
    <path d="M0 222h400M0 242h400"/><path d="M90 204v56M220 204v56M330 204v56"/>
  </g>
  <!-- lamp -->
  <g>
    <circle cx="348" cy="150" r="46" fill="url(#nlampG)"/>
    <path d="M348 150v66" stroke="${darkenHex(pal.floor, 0.3)}" stroke-width="4"/>
    <path d="M334 126h28l-6 -14h-16 Z" fill="#f2d79b"/>
    <ellipse cx="348" cy="216" rx="18" ry="5" fill="${darkenHex(pal.floor, 0.3)}"/>
    <path d="M332 150h32l-4 -24h-24 Z" fill="${phase === 'night' || phase === 'dusk' ? '#ffe6a8' : '#f5e7c4'}" opacity="0.95"/>
  </g>
  <!-- books on floor -->
  <g>
    <rect x="34" y="228" width="30" height="7" rx="2" fill="${pal.accent}" opacity="0.8"/>
    <rect x="37" y="221" width="26" height="7" rx="2" fill="#8b7bb8" opacity="0.8"/>
    <rect x="40" y="214" width="22" height="7" rx="2" fill="${pal.detail}" opacity="0.8"/>
  </g>
  <rect width="${W}" height="${H}" fill="url(#nnightVig)"/>
  `;
}

/* ---------------------------------------------------------------- api */
export function sceneSVG(sceneId, phase) {
  const palettes = {
    home: { sky: ['#cfe3ec', '#e9eddb'], floor: '#d9b98c', wall: '#ece0c8', accent: '#c96b4a', detail: '#7d9a6b' },
    garden: { sky: ['#b8dced', '#eef2cf'], floor: '#b7c48a', wall: '#dfecc4', accent: '#7d9a6b', detail: '#e8b04b' },
    nook: { sky: ['#8fa4b3', '#c3ccd2'], floor: '#8a7d6d', wall: '#cdd3d6', accent: '#7fa9c4', detail: '#d98a92' },
  };
  const pal = palettes[sceneId] || palettes.home;
  const body = sceneId === 'garden' ? gardenScene(pal, phase)
    : sceneId === 'nook' ? nookScene(pal, phase)
    : homeScene(pal, phase);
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
