// Campfire scene for the application intro (js/campfire-apply.js): a night
// camp of the Horde — the classes stand in a half circle around a fire, each
// as the race that plays it best, genders mixed. Everything here is drawing:
// the figures (original vector silhouettes, lit by the fire with a rim in the
// class color), the sky / mountains / logs, the fire and embers (canvas) and
// the optional fire sound (Web Audio, synthesized — no audio files).
//
// Own artwork can replace a silhouette: put a transparent PNG/WebP under
// assets/campfire/ and set its path as `art` in CAMPFIRE_CAST below (shown
// instead of the silhouette, same place and size: feet at the bottom edge,
// roughly 3:5 width to height).
//
// Classic (non-module) script — shares the global scope with the other
// js/*.js files; load order is set in index.html. Code that runs at load
// time may only use files loaded before this one.

/**
 * @typedef {{ classId: string, race: string, gender: 'm' | 'f', art: string }} CampfireCastMember
 */

/** Left to right around the fire (the middle one stands furthest back). */
/** @type {CampfireCastMember[]} */
const CAMPFIRE_CAST = [
  { classId: 'warrior', race: 'Orc', gender: 'm', art: '' },
  { classId: 'rogue', race: 'Untote', gender: 'f', art: '' },
  { classId: 'hunter', race: 'Troll', gender: 'm', art: '' },
  { classId: 'mage', race: 'Troll', gender: 'f', art: '' },
  { classId: 'druid', race: 'Tauren', gender: 'f', art: '' },
  { classId: 'priest', race: 'Untoter', gender: 'm', art: '' },
  { classId: 'shaman', race: 'Orc', gender: 'f', art: '' },
  { classId: 'warlock', race: 'Orc', gender: 'm', art: '' },
  { classId: 'paladin', race: 'Tauren', gender: 'm', art: '' }
];

// ---- Figures -------------------------------------------------------------
// viewBox 0 0 240 400, feet on y≈392. Each figure is a set of shapes without
// colors ("body"), drawn twice: once in the rim color, once in the dark body
// gradient shifted away from the fire — the sliver left over is the fire's
// rim light. Limbs are stroked paths (class "l", the stroke width inline).
// "glow" parts (eyes, orbs, runes) are drawn on top in their own colors.

/** A shape and its mirror image (left ↔ right). */
function cfSym(markup){
  return markup + `<g transform="matrix(-1 0 0 1 240 0)">${markup}</g>`;
}
/** A stroked limb. */
function cfLimb(d, w){
  return `<path class="l" d="${d}" style="stroke-width:${w}"/>`;
}
/** A glowing spot (class color or the given CSS color). */
function cfGlow(x, y, r, color){
  return `<g class="cf-glow" style="--glow:${color}"><circle cx="${x}" cy="${y}" r="${r * 2.6}" class="cf-glow-halo"/><circle cx="${x}" cy="${y}" r="${r}" class="cf-glow-core"/></g>`;
}
/** Two glowing eyes (Forsaken). */
function cfEyes(x1, x2, y){
  return `<circle cx="${x1}" cy="${y}" r="2" class="cf-eye"/><circle cx="${x2}" cy="${y}" r="2" class="cf-eye"/>`;
}

// Shared bodies.
const CF_ORC_M_HEAD = `
  <ellipse cx="120" cy="110" rx="25" ry="26"/>
  <path d="M98,114 L142,114 L138,142 L102,142 Z"/>
  ${cfSym('<path d="M101,130 L93,112 L105,120 Z"/>')}
  <path d="M113,88 Q118,66 132,76 Q124,80 126,90 Z"/>`;
const CF_ORC_M_TORSO = `
  <path d="M64,140 Q120,118 176,140 L170,196 Q162,236 156,256 L84,256 Q78,236 70,196 Z"/>`;
const CF_ORC_M_LEGS = `
  ${cfLimb('M101,296 L96,344 L99,380', 30)}
  ${cfLimb('M139,296 L144,344 L141,380', 30)}
  ${cfSym('<path d="M78,392 Q80,372 98,372 L114,377 L115,392 Z"/>')}`;
const CF_ORC_M_ARMS = `
  ${cfLimb('M52,160 L40,212 L44,262', 25)}
  ${cfLimb('M188,160 L200,212 L196,258', 25)}
  <circle cx="44" cy="268" r="13"/><circle cx="196" cy="263" r="13"/>`;

/** @type {Record<string, { body: string, glow: string }>} */
const CF_FIGURES = {
  // Orc warrior: spiked pauldrons, two-handed axe.
  warrior: {
    body: `${CF_ORC_M_HEAD}${CF_ORC_M_TORSO}
      <path d="M84,250 L156,250 L164,302 L134,296 L120,308 L106,296 L76,302 Z"/>
      ${CF_ORC_M_LEGS}${CF_ORC_M_ARMS}
      ${cfSym('<path d="M30,158 Q36,120 86,126 L86,160 Q58,172 30,158 Z"/><path d="M40,136 L28,104 L56,128 Z"/><path d="M58,128 L54,96 L72,126 Z"/>')}
      ${cfLimb('M205,352 L193,40', 7)}
      <path d="M193,46 L196,24 L200,46 Z"/>
      <path d="M194,62 Q166,52 156,76 Q153,94 160,112 Q176,98 196,100 Z"/>
      <path d="M197,62 Q224,54 234,78 Q236,96 230,112 Q214,98 198,100 Z"/>`,
    glow: ''
  },
  // Forsaken rogue: hood, ragged cloak, two daggers.
  rogue: {
    body: `
      <path d="M88,136 L152,136 L174,298 L162,286 L152,302 L141,287 L130,300 L120,288 L110,300 L99,287 L88,302 L78,286 L66,298 Z"/>
      <path d="M100,104 Q100,74 120,56 Q141,74 141,104 Q137,126 120,130 Q104,126 100,104 Z"/>
      <path d="M98,140 Q120,132 142,140 L138,190 L132,224 L108,224 L102,190 Z"/>
      <path d="M106,220 L134,220 L140,262 L100,262 Z"/>
      ${cfSym('<path d="M84,152 Q88,136 106,138 L104,156 Z"/>')}
      ${cfLimb('M90,148 L74,192 L66,228', 11)}
      ${cfLimb('M150,148 L166,188 L174,224', 11)}
      <circle cx="65" cy="231" r="6"/><circle cx="175" cy="227" r="6"/>
      <path d="M60,238 L42,292 L68,240 Z"/>${cfLimb('M54,238 L76,232', 4)}
      <path d="M178,232 L198,284 L186,232 Z"/>${cfLimb('M172,230 L194,234', 4)}
      ${cfLimb('M112,258 L102,320 L98,382', 11)}
      ${cfLimb('M128,258 L140,320 L146,382', 11)}
      <path d="M82,392 L96,376 L106,380 L106,392 Z"/><path d="M162,392 L148,376 L138,380 L138,392 Z"/>`,
    glow: cfEyes(113, 128, 103)
  },
  // Troll hunter: mohawk, long ears and tusks, bow and quiver.
  hunter: {
    body: `
      <path d="M150,122 L166,116 L180,172 L164,176 Z"/>
      ${cfLimb('M154,120 L148,96', 3)}${cfLimb('M160,118 L161,92', 3)}${cfLimb('M166,116 L172,94', 3)}
      <path d="M108,78 Q120,62 134,78 L138,100 Q132,122 120,126 Q108,122 102,100 Z"/>
      ${cfSym('<path d="M104,88 L56,72 L102,102 Z"/>')}
      <path d="M110,74 L104,30 L117,62 L121,20 L127,62 L138,32 L132,76 Z"/>
      ${cfSym('<path d="M108,116 Q86,112 90,88 Q96,106 110,108 Z"/>')}
      <path d="M90,140 Q120,130 150,140 L146,196 Q140,226 136,240 L104,240 Q100,226 94,196 Z"/>
      ${cfSym('<path d="M70,150 Q76,130 100,134 L100,154 Z"/>')}
      <path d="M100,236 L140,236 L150,284 L132,278 L120,290 L108,278 L90,284 Z"/>
      ${cfLimb('M78,150 L60,214 L48,282', 14)}
      ${cfLimb('M162,150 L178,210 L184,276', 14)}
      <circle cx="47" cy="288" r="8"/><circle cx="184" cy="282" r="8"/>
      <path class="l" style="stroke-width:7" d="M68,186 Q22,288 68,390"/>
      <path class="l" style="stroke-width:1.5" d="M68,186 L68,390"/>
      ${cfLimb('M108,280 L101,332 L106,382', 15)}
      ${cfLimb('M132,280 L139,332 L134,382', 15)}
      ${cfSym('<path d="M84,392 Q86,376 104,376 L118,382 L118,392 Z"/>')}`,
    glow: ''
  },
  // Troll mage: robe, staff with an orb, a frost spell in the raised hand.
  mage: {
    body: `
      <path d="M114,84 Q124,56 142,68 Q166,98 154,176 Q148,122 128,88 Z"/>
      <path d="M110,92 Q120,78 130,92 L133,110 Q128,128 120,130 Q112,128 107,110 Z"/>
      ${cfSym('<path d="M108,100 L68,88 L107,111 Z"/>')}
      ${cfSym('<path d="M110,120 Q98,118 99,104 Q104,115 112,116 Z"/>')}
      <path d="M96,146 Q120,136 144,146 L142,196 Q140,214 140,226 L166,392 Q152,384 142,392 Q131,384 120,392 Q109,384 98,392 Q88,384 74,392 L100,226 Q100,214 98,196 Z"/>
      ${cfSym('<path d="M78,156 Q84,138 106,142 L104,160 Z"/>')}
      ${cfLimb('M86,154 L70,206 L64,252', 12)}
      ${cfLimb('M154,154 L176,182 L192,150', 12)}
      <circle cx="64" cy="257" r="7"/><circle cx="194" cy="145" r="7"/>
      ${cfLimb('M58,392 L70,128', 6)}
      <path d="M70,130 Q54,120 64,98 Q62,118 76,122 Z"/>`,
    glow: cfGlow(71, 114, 7, 'var(--cf-class)') + cfGlow(196, 132, 9, 'var(--cf-class)')
  },
  // Tauren druid: braids, gnarled staff with a glowing tip.
  druid: {
    body: `
      <ellipse cx="120" cy="92" rx="20" ry="18"/>
      <path d="M107,96 L133,96 Q134,118 127,125 L113,125 Q106,118 107,96 Z"/>
      ${cfSym('<path d="M104,82 Q80,78 82,52 Q92,72 107,74 Z"/>')}
      ${cfSym('<path d="M102,96 L84,103 L102,106 Z"/>')}
      ${cfSym('<path d="M104,102 Q95,140 100,174 L105,174 Q102,140 109,106 Z"/>')}
      <path d="M78,134 Q120,118 162,134 L158,196 Q152,226 150,240 L90,240 Q88,226 82,196 Z"/>
      ${cfSym('<path d="M50,150 Q54,126 86,130 L88,154 Z"/>')}
      <path d="M84,236 L156,236 L172,320 L148,312 L136,326 L120,314 L104,326 L92,312 L68,320 Z"/>
      ${cfLimb('M64,148 L50,204 L56,252', 21)}
      ${cfLimb('M176,148 L194,196 L198,232', 21)}
      <circle cx="56" cy="258" r="11"/><circle cx="199" cy="237" r="11"/>
      <path class="l" style="stroke-width:7" d="M203,392 L200,322 Q207,262 198,202 Q193,152 202,108"/>
      <path class="l" style="stroke-width:4" d="M202,110 Q188,92 191,70 M202,110 Q217,92 212,70 M202,112 L203,80"/>
      ${cfLimb('M106,316 L104,380', 24)}
      ${cfLimb('M134,316 L136,380', 24)}
      ${cfSym('<path d="M88,392 L92,376 L114,376 L115,392 Z"/>')}`,
    glow: cfGlow(202, 90, 7, 'var(--cf-class)')
  },
  // Forsaken priest: high collar, ragged robe, staff with a light.
  priest: {
    body: `
      <ellipse cx="120" cy="102" rx="16" ry="19"/>
      <path d="M110,110 L130,110 L126,130 L114,130 Z"/>
      ${cfSym('<path d="M98,130 L84,98 L108,124 Z"/>')}
      <path d="M92,134 Q120,126 148,134 L148,190 L168,392 L156,380 L150,392 L138,378 L128,392 L118,380 L108,392 L98,378 L88,392 L80,380 L72,392 L92,190 Z"/>
      ${cfSym('<path d="M80,146 Q84,130 102,132 L100,150 Z"/>')}
      ${cfLimb('M86,144 L72,198 L80,236', 12)}
      ${cfLimb('M154,144 L168,196 L174,226', 12)}
      <circle cx="81" cy="240" r="7"/><circle cx="175" cy="230" r="7"/>
      ${cfLimb('M178,392 L178,94', 5)}
      <path class="l" style="stroke-width:4" d="M178,96 Q164,90 168,72 M178,96 Q192,90 188,72"/>`,
    glow: cfEyes(113, 127, 100) + cfGlow(178, 80, 7, 'var(--cf-holy)')
  },
  // Orc shaman: braid, mail kilt, mace and shield, a totem beside her.
  shaman: {
    body: `
      <path d="M18,392 L20,296 L40,296 L38,392 Z"/>
      <path d="M20,312 L10,306 L20,322 Z"/><path d="M38,312 L48,306 L38,322 Z"/>
      <ellipse cx="120" cy="108" rx="18" ry="21"/>
      <path d="M104,112 L136,112 L133,132 L107,132 Z"/>
      ${cfSym('<path d="M107,126 L101,114 L110,120 Z"/>')}
      <path d="M112,90 Q120,70 133,84 Q152,100 148,156 Q141,118 128,98 Z"/>
      <path d="M86,138 Q120,126 154,138 L150,180 Q146,200 144,222 L96,222 Q94,200 90,180 Z"/>
      ${cfSym('<path d="M60,150 Q64,126 94,130 L96,152 Q78,160 60,150 Z"/>')}
      <path d="M92,218 L148,218 L160,300 L80,300 Z"/>
      ${cfLimb('M72,148 L60,198 L64,250', 17)}
      ${cfLimb('M168,148 L180,198 L178,248', 17)}
      <circle cx="64" cy="255" r="9"/><circle cx="178" cy="252" r="9"/>
      <circle cx="56" cy="222" r="29"/>
      ${cfLimb('M176,262 L196,190', 7)}
      <circle cx="198" cy="182" r="12"/>
      <path d="M186,176 L178,170 L188,186 Z"/><path d="M210,176 L218,170 L208,186 Z"/>
      ${cfLimb('M106,296 L104,380', 20)}
      ${cfLimb('M134,296 L136,380', 20)}
      ${cfSym('<path d="M88,392 Q90,376 104,376 L116,380 L116,392 Z"/>')}`,
    glow: cfGlow(29, 286, 7, 'var(--cf-class)') + cfGlow(56, 222, 4, 'var(--cf-class)')
  },
  // Orc warlock: horned pauldrons, robe, fel fire in the hand, an imp at the feet.
  warlock: {
    body: `${CF_ORC_M_HEAD}${CF_ORC_M_TORSO}
      <path d="M80,250 L160,250 L178,392 L164,380 L152,392 L140,378 L128,392 L116,380 L104,392 L92,378 L80,392 L70,380 L62,392 Z"/>
      ${cfSym('<path d="M34,158 Q40,122 86,126 L86,160 Q58,170 34,158 Z"/><path d="M48,138 Q20,112 30,78 Q40,112 66,128 Z"/>')}
      ${cfLimb('M52,160 L34,200 L46,232', 23)}
      ${cfLimb('M188,160 L200,212 L196,258', 23)}
      <circle cx="47" cy="238" r="12"/><circle cx="196" cy="263" r="12"/>
      <ellipse cx="216" cy="374" rx="11" ry="14"/>
      <circle cx="216" cy="352" r="9"/>
      <path d="M210,346 L202,330 L214,344 Z"/><path d="M222,346 L230,330 L218,344 Z"/>
      ${cfLimb('M208,384 Q190,392 194,376', 3)}
      ${cfLimb('M208,364 L198,356', 4)}${cfLimb('M224,364 L232,352', 4)}`,
    glow: cfGlow(46, 214, 10, 'var(--cf-fel)') + cfGlow(233, 348, 4, 'var(--cf-fel)')
  },
  // Tauren paladin: heavy plate, kite shield, a big hammer resting on the ground.
  paladin: {
    body: `
      <ellipse cx="120" cy="86" rx="26" ry="22"/>
      <path d="M104,90 L136,90 Q138,120 128,128 L112,128 Q102,120 104,90 Z"/>
      ${cfSym('<path d="M98,76 Q58,72 50,36 Q72,60 101,65 Z"/>')}
      ${cfSym('<path d="M96,90 L78,97 L96,99 Z"/>')}
      <path d="M56,130 Q120,104 184,130 L178,200 Q170,240 162,260 L78,260 Q70,240 62,200 Z"/>
      ${cfSym('<path d="M20,150 Q22,108 72,112 L74,152 Q48,164 20,150 Z"/>')}
      <path d="M76,256 L164,256 L170,306 L70,306 Z"/>
      ${cfLimb('M40,152 L30,210 L38,262', 28)}
      ${cfLimb('M200,152 L210,210 L204,262', 28)}
      <circle cx="38" cy="268" r="14"/><circle cx="204" cy="268" r="14"/>
      ${cfLimb('M212,346 L203,236', 9)}
      <path d="M186,342 L238,342 L238,386 L186,386 Z"/>
      <path d="M8,208 L66,208 L64,260 Q52,294 37,304 Q22,294 10,260 Z"/>
      ${cfLimb('M101,300 L92,346 L100,380', 30)}
      ${cfLimb('M139,300 L148,346 L140,380', 30)}
      <path d="M82,392 L87,374 L111,374 L113,392 Z"/><path d="M129,392 L131,374 L155,374 L160,392 Z"/>`,
    glow: cfGlow(37, 244, 6, 'var(--cf-holy)')
  }
};

let cfFigureSeq = 0;
/** The figure of a cast member (silhouette, or its own artwork). side: -1 left of the fire, 1 right, 0 behind it. */
function campfireFigureHtml(member, side){
  if (member.art) return `<img class="cf-art" src="${escapeHtml(member.art)}" alt="" draggable="false">`;
  const fig = CF_FIGURES[member.classId];
  if (!fig) return '';
  const id = 'cfb' + (++cfFigureSeq);
  // Lit on the side that faces the fire; the dark copy shifts away from it.
  const dx = side < 0 ? -3.5 : side > 0 ? 3.5 : 0;
  const litLeft = side > 0;
  return `<svg viewBox="0 0 240 400" class="cf-svg" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${litLeft ? 0 : 240}" y1="0" x2="${litLeft ? 240 : 0}" y2="0">
        <stop offset="0" style="stop-color:var(--cf-lit)"/><stop offset=".55" style="stop-color:var(--cf-body)"/><stop offset="1" style="stop-color:var(--cf-shadow)"/>
      </linearGradient>
      <linearGradient id="${id}v" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="400">
        <stop offset="0" style="stop-color:var(--cf-shadow);stop-opacity:.55"/><stop offset=".6" style="stop-color:var(--cf-shadow);stop-opacity:0"/><stop offset="1" style="stop-color:var(--cf-fire-low);stop-opacity:.22"/>
      </linearGradient>
      <g id="${id}">${fig.body}</g>
    </defs>
    <ellipse cx="120" cy="394" rx="78" ry="9" class="cf-shadow-ellipse"/>
    <use href="#${id}" class="cf-rim"/>
    <use href="#${id}" transform="translate(${dx},${side === 0 ? 2.5 : 1.5})" style="fill:url(#${id}g);stroke:url(#${id}g)"/>
    <use href="#${id}" transform="translate(${dx},${side === 0 ? 2.5 : 1.5})" style="fill:url(#${id}v);stroke:url(#${id}v)"/>
    ${fig.glow}
  </svg>`;
}

// ---- Backdrop --------------------------------------------------------------

/** Stars, a moon and two mountain ranges (one SVG, stretched over the stage). */
function campfireBackdropHtml(){
  let stars = '';
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 140; i++){
    const x = (rnd() * 1600).toFixed(0), y = (rnd() * 420).toFixed(0), r = (0.4 + rnd() * 1.3).toFixed(2);
    stars += `<circle cx="${x}" cy="${y}" r="${r}" class="cf-star" style="animation-delay:${(rnd() * 6).toFixed(2)}s"/>`;
  }
  return `<svg class="cf-backdrop" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${stars}
    <defs><mask id="cfMoonMask"><rect width="1600" height="900" fill="white"/><circle cx="1280" cy="138" r="44" fill="black"/></mask></defs>
    <circle cx="1260" cy="150" r="70" class="cf-moon-halo"/>
    <circle cx="1260" cy="150" r="46" class="cf-moon" mask="url(#cfMoonMask)"/>
    <path class="cf-mountain-far" d="M0,520 L120,430 L210,480 L330,380 L440,470 L560,410 L640,450 L760,350 L880,450 L980,400 L1090,470 L1200,390 L1320,460 L1440,400 L1600,470 L1600,900 L0,900 Z"/>
    <path class="cf-mountain" d="M0,600 L90,540 L170,570 L260,500 L360,580 L470,530 L560,590 L700,520 L800,580 L900,540 L1020,600 L1130,530 L1240,590 L1350,540 L1470,600 L1600,550 L1600,900 L0,900 Z"/>
    <path class="cf-tent" d="M170,612 L236,520 L302,612 Z M232,612 L236,560 L242,612 Z"/>
    <path class="cf-tent" d="M1330,616 L1384,540 L1440,616 Z"/>
    <path class="cf-mountain" d="M1384,540 L1380,520 L1392,524 Z M236,520 L230,496 L244,502 Z"/>
  </svg>`;
}

/** Logs and the stone ring of the fire. */
function campfireLogsHtml(){
  return `<svg class="cf-logs" viewBox="0 0 300 120" aria-hidden="true">
    <ellipse cx="150" cy="92" rx="140" ry="22" class="cf-ash"/>
    <path class="cf-log" d="M40,96 L250,60 L258,74 L48,112 Z"/>
    <path class="cf-log" d="M60,62 L262,104 L254,118 L52,78 Z"/>
    <path class="cf-log cf-log-lit" d="M110,92 L190,80 L192,86 L112,98 Z"/>
    ${[18, 52, 90, 132, 172, 212, 250, 282].map((x, i) => `<ellipse cx="${x}" cy="${100 + (i % 2 ? 6 : 0) + (i === 0 || i === 7 ? -8 : 0)}" rx="16" ry="10" class="cf-stone"/>`).join('')}
  </svg>`;
}

// ---- Fire and embers (canvas) ------------------------------------------------

/**
 * @typedef {{ x: number, y: number, vx: number, vy: number, life: number, max: number, size: number, ember: boolean }} CfParticle
 */

/** Runs the fire on a canvas; the fire's base at (fx, fy) in fractions of the canvas. Returns stop(). */
function campfireStartFire(canvas, fx, fy){
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(document.documentElement);
  const rgb = (name, fallback) => (css.getPropertyValue(name).trim() || fallback);
  const hot = rgb('--cf-fire-hot-rgb', '255,236,180');
  const mid = rgb('--cf-fire-mid-rgb', '255,150,40');
  const low = rgb('--cf-fire-low-rgb', '200,50,20');
  /** @type {CfParticle[]} */
  let parts = [];
  let w = 0, h = 0, dpr = 1, raf = 0, last = 0, running = true;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  };
  resize();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(canvas);
  const spawn = (ember) => {
    const scale = h / 900;
    const spread = (ember ? 60 : 70) * scale;
    parts.push({
      x: fx * w + (Math.random() - 0.5) * spread * (ember ? 1 : Math.random() + 0.4),
      y: fy * h - Math.random() * 8 * scale,
      vx: (Math.random() - 0.5) * (ember ? 30 : 14) * scale,
      vy: -(ember ? 70 + Math.random() * 110 : 95 + Math.random() * 90) * scale,
      life: 0,
      max: ember ? 2.5 + Math.random() * 3 : 0.6 + Math.random() * 0.6,
      size: (ember ? 1 + Math.random() * 1.8 : 20 + Math.random() * 22) * scale,
      ember
    });
  };
  const frame = (t) => {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
    last = t;
    if (document.hidden) return;
    const flames = reduced ? 3 : 7, embers = reduced ? 0.06 : 0.45;
    for (let i = 0; i < flames; i++) spawn(false);
    if (Math.random() < embers) spawn(true);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const sway = Math.sin(t / 900) * 10 * (h / 900);
    parts = parts.filter(p => {
      p.life += dt;
      if (p.life >= p.max) return false;
      const k = p.life / p.max;
      p.x += (p.vx + (p.ember ? Math.sin((t / 400) + p.y / 40) * 20 * (h / 900) : sway * k)) * dt;
      p.y += p.vy * dt;
      if (!p.ember){
        // Flames pull together as they rise, shrink and cool from white-yellow to red.
        p.x += (fx * w - p.x) * dt * 1.6;
        const r = p.size * (1 - k * 0.75);
        const color = k < 0.18 ? hot : k < 0.55 ? mid : low;
        const a = (1 - k) * (k < 0.18 ? 0.22 : 0.4);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, `rgba(${color},${a})`);
        g.addColorStop(1, `rgba(${color},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      } else {
        const a = (1 - k) * (0.6 + Math.random() * 0.4);
        ctx.fillStyle = `rgba(${k < 0.4 ? hot : mid},${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      return true;
    });
    ctx.globalCompositeOperation = 'source-over';
  };
  raf = requestAnimationFrame(frame);
  return () => { running = false; cancelAnimationFrame(raf); if (ro) ro.disconnect(); };
}

// ---- Sound (optional, off by default) ------------------------------------------

/** Crackling fire and a low wind, synthesized. Returns stop(). */
function campfireStartSound(){
  const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
  if (!AC) return () => {};
  const ac = new AC();
  const master = ac.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(0.5, ac.currentTime + 1.5);
  master.connect(ac.destination);
  // Brown noise: the fire's roar and the wind.
  const len = ac.sampleRate * 4;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < len; i++){ const white = Math.random() * 2 - 1; lastOut = (lastOut + 0.02 * white) / 1.02; data[i] = lastOut * 3.5; }
  const roar = ac.createBufferSource(); roar.buffer = buf; roar.loop = true;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
  const roarGain = ac.createGain(); roarGain.gain.value = 0.35;
  roar.connect(lp).connect(roarGain).connect(master);
  roar.start();
  // Crackles: short bursts of filtered noise at random moments.
  const crackBuf = ac.createBuffer(1, Math.round(ac.sampleRate * 0.03), ac.sampleRate);
  const cd = crackBuf.getChannelData(0);
  for (let i = 0; i < cd.length; i++) cd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / cd.length, 3);
  let timer = 0;
  const crackle = () => {
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++){
      const src = ac.createBufferSource(); src.buffer = crackBuf;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500 + Math.random() * 3500; bp.Q.value = 0.8;
      const g = ac.createGain(); g.gain.value = 0.15 + Math.random() * 0.45;
      src.connect(bp).connect(g).connect(master);
      src.start(ac.currentTime + i * (0.02 + Math.random() * 0.05));
    }
    timer = window.setTimeout(crackle, 60 + Math.random() * (Math.random() < 0.2 ? 900 : 260));
  };
  crackle();
  return () => {
    clearTimeout(timer);
    try{ master.gain.linearRampToValueAtTime(0, ac.currentTime + 0.4); }catch(e){}
    setTimeout(() => { try{ ac.close(); }catch(e){} }, 500);
  };
}
