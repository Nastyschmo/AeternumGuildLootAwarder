// Characters: Armory lookups, character chips (Manage access,
// Bewerbungen), the User Settings nickname and the item quality colors.
//
// Classic (non-module) script — shares the global scope with the other
// js/*.js files; load order is set in index.html. Code that runs at load
// time may only use files loaded before this one.

// ---------------------------------------------------------------------
// Armory lookups — fetches one character's live
// class/level/item level from the Worker's /armory-character endpoint
// (see ARMORY_CHARACTER_URL / discord-auth-worker.js). Session-only
// cache (armoryCache) so switching pages or re-rendering a member list
// doesn't re-hit the Worker/Blizzard for characters already fetched
// recently. Never throws — callers always get back either a result or
// a debug-carrying failure object, mirroring the Discord role-sync
// pattern, and every failure is also logged to the console so a
// misconfigured namespace/realm-slug is easy to spot.
async function fetchArmoryCharacter(realmSlug, name, opts){
  const force = !!(opts && opts.force);
  const key = characterProfileCacheKey(realmSlug, name);
  // Testmodus: made-up characters, don't ask the Worker.
  if (RUDE_TESTMODE){ armoryCache[key] = { fetchedAt: Date.now(), result: { found: false, debug: { detail: 'Testmodus' } } }; return armoryCache[key].result; }
  const cached = armoryCache[key];
  if (!force && cached && (Date.now() - cached.fetchedAt) < ARMORY_CACHE_MS){
    return cached.result;
  }
  if (!isWorkerConfigured()){
    const result = { found: false, debug: { reason: 'worker_not_configured', detail: 'WORKER_URL is not set up yet — see the README.' } };
    armoryCache[key] = { fetchedAt: Date.now(), result };
    return result;
  }
  let result;
  try{
    const res = await fetch(ARMORY_CHARACTER_URL + '?realm=' + encodeURIComponent(realmSlug) + '&name=' + encodeURIComponent(name));
    if (!res.ok){
      result = { found: false, debug: { reason: 'http_error', status: res.status, detail: 'The Worker itself returned HTTP ' + res.status + ' for /armory-character.' } };
    } else {
      result = await res.json();
    }
  }catch(e){
    result = { found: false, debug: { reason: 'fetch_failed', detail: 'Could not reach the Worker at all: ' + e.message } };
  }
  if (!result || !result.found){
    console.warn('[Armory] "' + name + '" @ "' + realmSlug + '" — could not load live character data:', result && result.debug);
  }
  armoryCache[key] = { fetchedAt: Date.now(), result };
  return result;
}

// ---------------------------------------------------------------------
// Character chip rendering — shared between Manage access and the
// Bewerbungen review view, so a member's characters look/behave the
// same in both places. Shows cached live Armory data (class/level/item
// level) when available; otherwise just the name/realm the member typed
// in themselves.
// ---------------------------------------------------------------------
function characterChipHtml(char){
  const cached = armoryCache[characterProfileCacheKey(char.realmSlug, char.name)];
  let meta = '';
  if (cached && cached.result){
    if (cached.result.found){
      const c = cached.result.character;
      const cls = c.classKey ? CLASS_MAP[c.classKey] : null;
      const bits = [c.className || (cls ? cls.label : null), (c.level != null ? 'Lvl ' + c.level : null), (c.itemLevel ? c.itemLevel + ' ilvl' : null)].filter(Boolean);
      meta = ` <span class="character-chip-meta"${cls ? ` style="color:${cls.color}"` : ''}>· ${escapeHtml(bits.join(' · '))}</span>`;
    } else {
      meta = ` <span class="character-chip-meta character-chip-meta-error">· Armory: nicht geladen</span>`;
    }
  }
  return `<span class="character-chip${char.isMain ? ' character-chip-main' : ''}">${char.isMain ? '★ ' : ''}${escapeHtml(char.name)} <span class="character-chip-realm">(${escapeHtml(char.realmSlug)})</span>${meta}</span>`;
}

function characterBlockHtml(uid){
  const profile = (state.characterProfiles || {})[uid];
  if (!profile || !profile.characters || !profile.characters.length){
    return { chipsHtml: '<span class="access-member-characters-empty">Keine Charaktere hinterlegt</span>', hasCharacters: false };
  }
  return { chipsHtml: profile.characters.map(characterChipHtml).join(''), hasCharacters: true };
}

async function refreshMemberArmoryData(uid){
  const profile = (state.characterProfiles || {})[uid];
  if (!profile || !profile.characters || !profile.characters.length) return;
  await Promise.all(profile.characters.map(c => fetchArmoryCharacter(c.realmSlug, c.name, { force: true })));
}

// ---------------------------------------------------------------------
// "User Settings" — only the nickname now; characters are added and
// edited on the Meine Charaktere page (js/mychar-page.js).
// ---------------------------------------------------------------------
function openCharacterModal(){
  if (!discordIdentity) return;
  const existing = (state.characterProfiles || {})[discordIdentity.id];
  els.characterNicknameInput.value = (existing && existing.nickname) || '';
  els.characterSaveStatus.textContent = '';
  els.characterSaveStatus.className = 'armory-status';
  els.accessPopover.classList.add('hidden');
  els.characterModal.classList.remove('hidden');
}

async function saveCharacterProfile(){
  if (!discordIdentity) return;
  const previous = state.characterProfiles[discordIdentity.id];
  state.characterProfiles[discordIdentity.id] = normalizeCharacterProfile({
    nickname: els.characterNicknameInput.value,
    characters: previous ? previous.characters : []
  });
  els.characterSaveStatus.textContent = 'Saving…';
  els.characterSaveStatus.className = 'armory-status';
  const ok = await saveData('characterProfiles/' + discordIdentity.id);
  if (ok){
    els.characterSaveStatus.textContent = 'Gespeichert!';
    els.characterSaveStatus.className = 'armory-status armory-status-ok';
    applyAccessControl();
    setTimeout(() => {
      if (els.characterSaveStatus.textContent === 'Gespeichert!'){
        els.characterSaveStatus.textContent = '';
        els.characterModal.classList.add('hidden');
      }
    }, 900);
  } else {
    if (previous) state.characterProfiles[discordIdentity.id] = previous;
    else delete state.characterProfiles[discordIdentity.id];
    els.characterSaveStatus.textContent = 'Konnte nicht speichern — Firebase-Regeln prüfen (siehe README)';
    els.characterSaveStatus.className = 'armory-status armory-status-error';
  }
}

els.accessCharactersBtn.addEventListener('click', () => openCharacterModal());
const settingsTestStartBtn = document.getElementById('settingsTestStartBtn');
if (settingsTestStartBtn) settingsTestStartBtn.addEventListener('click', testModeStart);
els.characterSaveBtn.addEventListener('click', () => saveCharacterProfile());
els.characterModalCloseBtn.addEventListener('click', () => els.characterModal.classList.add('hidden'));
els.characterModal.addEventListener('click', (e) => {
  if (e.target === els.characterModal) els.characterModal.classList.add('hidden');
});

// Standard WoW item-quality colors — must stay in sync with
// ITEM_QUALITY_COLORS in discord-auth-worker.js (the Worker only sends
// the quality *keyword*, e.g. "EPIC"; the actual color is applied here).
const ITEM_QUALITY_COLORS = {
  POOR: '#9d9d9d', COMMON: '#ffffff', UNCOMMON: '#1eff00', RARE: '#0070dd',
  EPIC: '#a335ee', LEGENDARY: '#ff8000', ARTIFACT: '#e6cc80', HEIRLOOM: '#00ccff'
};
