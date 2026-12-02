// "Raid-Tool" page: the raid tool of nasty-gaming.com, embedded for the guild rude only (an iframe of
// https://nasty-gaming.com/raid?embed=rude — the nasty-gaming side: apps/community/src/raid/embed.ts in the
// nasty-gaming repository). Raids, sign-ups, soft reserve, loot council, BiS sets, roster and professions
// live there (Supabase), not in this page's Firebase. Only members with a Battle.net character in the
// in-game guild get in (the guild setting "Nur Mitglieder mit Charakter in der Ingame-Gilde").
//
// Logins (Discord, Battle.net) can't happen inside the frame: the whole window goes to nasty-gaming.com and
// comes back here with the result after # (#ng_at / #ng_rt / #ng_bnet — never sent to a server). That part
// is taken at load time, before app.js reads the # as the page id, and handed to the frame's address.
// The frame reports its height ({ type: 'ng-embed-height' }) so the page grows instead of scrolling inside.
//
// Classic (non-module) script — shares the global scope with the other js/*.js files; load order is set in
// index.html (before app.js, which opens the page). Code that runs at load time may only use files loaded
// before this one.

/** nasty-gaming.com — the preview of this page embeds nasty-gaming's preview (both test together), a local
 *  copy (localhost:8080) a local nasty-gaming (vite preview, localhost:4173). */
const RAIDTOOL_ORIGIN = location.hostname === 'localhost' ? 'http://localhost:4173'
  : /^preview\./.test(location.hostname) ? 'https://preview.nasty-gaming.pages.dev' : 'https://nasty-gaming.com';
const RAIDTOOL_GUILD = 'rude';

/** Back from a login: what nasty-gaming.com handed over (after #), for the frame; the page opens the raid tool. */
let raidToolHandover = '';
if (location.hash.startsWith('#ng_')) {
  raidToolHandover = location.hash;
  try { history.replaceState(null, '', location.pathname + location.search + '#raidtool'); } catch (e) { location.hash = 'raidtool'; }
}

/** @type {HTMLIFrameElement | null} */
let raidToolFrame = null;

function renderRaidToolPage(){
  const root = document.getElementById('raidToolRoot');
  if (!root || raidToolFrame) return; // (built once: switching pages keeps the frame and its state)
  const host = location.origin + location.pathname;
  const src = RAIDTOOL_ORIGIN + '/raid?embed=' + encodeURIComponent(RAIDTOOL_GUILD) + '&lang=de&host=' + encodeURIComponent(host) + raidToolHandover;
  raidToolHandover = '';
  raidToolFrame = document.createElement('iframe');
  raidToolFrame.className = 'raidtool-frame';
  raidToolFrame.title = 'Raid-Tool (nasty-gaming.com)';
  raidToolFrame.src = src;
  raidToolFrame.setAttribute('allow', 'clipboard-write');
  root.innerHTML = '';
  root.appendChild(raidToolFrame);
}

// The frame's height (only from nasty-gaming.com).
window.addEventListener('message', e => {
  if (e.origin !== RAIDTOOL_ORIGIN || !raidToolFrame || e.source !== raidToolFrame.contentWindow) return;
  const d = e.data;
  if (d && d.type === 'ng-embed-height' && typeof d.height === 'number' && d.height > 0) {
    raidToolFrame.style.height = Math.min(Math.max(d.height, 400), 20000) + 'px';
  }
});
