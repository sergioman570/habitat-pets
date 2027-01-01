/* Habitat Pets — the camera.
   A photograph is a keepsake card: the real room in the light it has right
   now, the pet in the pose it is holding, and a label with its name and the
   day. The card is drawn as one self-contained SVG so it can be rendered to
   a picture, kept in the album on the record and shared as an image. */

import { petSVG } from './art.js';
import { sceneSVG } from './scenes.js';

export const PHOTO_CARD = {
  width: 400, height: 500,          // card units (the drawing's own viewBox)
  pixelWidth: 480, pixelHeight: 600, // the picture that gets kept
};

function innerMarkup(svg) {
  return String(svg).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
}

function xmlText(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  }[c]));
}

/* the keepsake card: scene + pet + label (name and day) */
export function photoCardSVG(breed, pet, opts = {}) {
  if (!breed || !pet) return '';
  const sceneId = opts.sceneId || (pet.home && pet.home.scene) || 'home';
  const phase = opts.phase || 'day';
  const dayPart = opts.dayPart || 'day';
  const dateLabel = opts.dateLabel || '';
  const sceneName = opts.sceneName || 'the room';

  const sceneInner = innerMarkup(sceneSVG(sceneId, phase, opts.season, opts.decor));
  const petInner = innerMarkup(petSVG(breed, {
    stageId: pet.stage,
    mood: opts.mood || 'content',
    sleeping: !!opts.sleeping,
    accessory: opts.accessory || null,
    scruffy: opts.scruffy || 0,
    dirt: opts.dirt || 0,
    label: pet.name,
  }));

  /* the room covers the 400 x 340 window, cropped evenly left and right */
  const scale = Math.max(400 / 400, 340 / 260);
  const tx = (400 - 400 * scale) / 2;
  const ty = (340 - 260 * scale) / 2;

  /* the pet stands in its own spot in the room, facing its own way */
  const petScale = 1.15;
  const offset = Math.max(-1, Math.min(1, Number(opts.petX) || 0)) * 62;
  const cx = 200 + offset;
  const groundY = 332;
  const px = cx - 100 * petScale;
  const py = groundY - 186 * petScale;
  const petTransform = opts.facing === 'left'
    ? `translate(${(2 * cx).toFixed(2)} 0) scale(-1 1) translate(${px.toFixed(2)} ${py.toFixed(2)}) scale(${petScale})`
    : `translate(${px.toFixed(2)} ${py.toFixed(2)}) scale(${petScale})`;

  const name = String(pet.name || 'Unnamed');
  const nameSize = name.length > 14 ? 24 : name.length > 10 ? 28 : 34;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="${PHOTO_CARD.pixelWidth}" height="${PHOTO_CARD.pixelHeight}">
  <defs>
    <clipPath id="photoWindow"><rect x="0" y="0" width="400" height="340"/></clipPath>
  </defs>
  <rect width="400" height="500" fill="#fffaf1"/>
  <g clip-path="url(#photoWindow)">
    <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">${sceneInner}</g>
    <g transform="${petTransform}">${petInner}</g>
  </g>
  <rect x="0" y="340" width="400" height="160" fill="#fffaf1"/>
  <line x1="26" y1="342" x2="374" y2="342" stroke="#efe6d5" stroke-width="2"/>
  <text x="26" y="388" font-family="Georgia, 'Times New Roman', serif" font-size="${nameSize}" font-weight="700" fill="#3a3228">${xmlText(name)}</text>
  <text x="26" y="416" font-family="-apple-system, Helvetica, Arial, sans-serif" font-size="14" fill="#6b5f4f">${xmlText(sceneName)} \u00b7 ${xmlText(dayPart)}</text>
  <text x="374" y="416" text-anchor="end" font-family="-apple-system, Helvetica, Arial, sans-serif" font-size="13" fill="#9a8d7a">${xmlText(dateLabel)}</text>
  <line x1="26" y1="440" x2="374" y2="440" stroke="#efe6d5" stroke-width="1.5"/>
  <text x="26" y="464" font-family="-apple-system, Helvetica, Arial, sans-serif" font-size="11" fill="#b3a48f">Habitat Pets \u00b7 a kept moment</text>
  <g fill="#d2c2a6" transform="translate(348 452)">
    <circle cx="7" cy="2" r="2.2"/><circle cx="12" cy="4.4" r="1.8"/><circle cx="7" cy="8" r="2.6"/><circle cx="2" cy="4.4" r="1.8"/>
  </g>
</svg>`;
}
