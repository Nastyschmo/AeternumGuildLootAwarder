// Kader-Übersicht (Bewerbung page, guild members and up): the guild's
// characters at the level cap — per class and spec, by role, mains vs
// twinks, who is close to the cap, next to the recruiting needs — as a
// basis for recruiting. Built from characterProfiles of current guild
// members (isGuildMemberUid); the level is Character.level from
// "Meine Charaktere" (the Armory lookup doesn't cover the Forever realms
// yet). Read-only, no new Firebase paths.
//
// Classic (non-module) script — shares the global scope with the other
// js/*.js files; load order is set in index.html. Code that runs at load
// time may only use files loaded before this one.

/** Characters from this level on count as "kurz davor". */
const ROSTER_NEAR_LEVEL = 55;
/** 'all' = every character, 'raider' = only Main (Raider) characters. */
let rosterFilter = 'all';

/**
 * @typedef {{ uid: string, player: string, char: Character }} RosterEntry
 */

/** Characters of current guild members (filter applied). @returns {RosterEntry[]} */
function rosterEntries(){
  /** @type {RosterEntry[]} */
  const out = [];
  for (const [uid, profile] of Object.entries(state.characterProfiles || {})){
    if (!isGuildMemberUid(uid)) continue;
    const roleEntry = (state.discordRoles || {})[uid];
    const player = profile.nickname || (roleEntry && roleEntry.username) || 'Unbekannt';
    for (const char of profile.characters){
      if (rosterFilter === 'raider' && !characterIsRaider(char)) continue;
      out.push({ uid, player, char });
    }
  }
  return out;
}

/** Name chip in the class color, spec icon in front. @param {RosterEntry} e */
function rosterChipHtml(e){
  const c = e.char;
  const cls = CLASS_MAP[c.classId];
  const twink = !characterIsRaider(c);
  const specLabel = c.specId ? foreverSpecLabel(c.classId, c.specId) : 'Spec offen';
  const icon = c.specId ? foreverSpecIconUrl(c.classId, c.specId) : null;
  const title = [e.player, specLabel, c.level ? `Stufe ${c.level}` : '', twink ? 'Twink' : 'Main (Raider)'].filter(Boolean).join(' — ');
  return `<span class="raid-chip${twink ? ' raid-chip-twink' : ''}${icon ? ' raid-chip-wide' : ''}" style="--class-color:${cls.color}" title="${escapeHtml(title)}">${icon ? `<img class="raid-chip-spec" src="${escapeHtml(icon)}" alt="${escapeHtml(specLabel)}" width="16" height="16" loading="lazy" onerror="this.remove()">` : ''}<span class="raid-chip-name">${escapeHtml(c.name)}</span>${twink ? ' <small>T</small>' : ''}${c.level && c.level < CHARACTER_MAX_LEVEL ? ` <small>${c.level}</small>` : ''}</span>`;
}

function renderRosterOverview(){
  const root = els.rosterOverviewBody;
  const entries = rosterEntries();
  const withClass = entries.filter(e => CLASS_MAP[e.char.classId]);
  const capped = withClass.filter(e => e.char.level === CHARACTER_MAX_LEVEL);
  const near = withClass.filter(e => e.char.level && e.char.level >= ROSTER_NEAR_LEVEL && e.char.level < CHARACTER_MAX_LEVEL);
  const noLevel = entries.filter(e => !e.char.level);
  const noClass = entries.filter(e => !CLASS_MAP[e.char.classId]);
  const playersCapped = new Set(capped.map(e => e.uid)).size;
  // Guild members without any character on file aren't in the numbers at all.
  const membersWithoutChars = Object.keys(state.discordRoles || {})
    .filter(uid => isGuildMemberUid(uid) && !((state.characterProfiles || {})[uid] || { characters: [] }).characters.length).length;

  const roleCount = { tank: 0, healer: 0, damage: 0 };
  let noSpec = 0;
  capped.forEach(e => {
    if (e.char.specId) roleCount[foreverSpecRole(e.char.classId, e.char.specId)]++;
    else noSpec++;
  });

  const filterBtn = (id, label) => `<button type="button" class="btn btn-sm ${rosterFilter === id ? 'btn-teal' : 'btn-ghost'}" data-roster-filter="${id}">${label}</button>`;
  const head = `<div class="roster-toolbar">
      ${filterBtn('all', 'Alle Charaktere')}
      ${filterBtn('raider', 'Nur Raider (Main)')}
    </div>
    <div class="home-stats roster-stats">
      <div><b>${capped.length}</b><span>auf Stufe ${CHARACTER_MAX_LEVEL}</span></div>
      <div><b>${playersCapped}</b><span>Spieler mit ${CHARACTER_MAX_LEVEL}er</span></div>
      <div><b>${near.length}</b><span>kurz davor (${ROSTER_NEAR_LEVEL}–${CHARACTER_MAX_LEVEL - 1})</span></div>
      <div><b>${noLevel.length}</b><span>ohne Stufe</span></div>
    </div>
    <div class="roster-roles">
      ${['tank', 'healer', 'damage'].map(r => `<span class="roster-role">${roleIconHtml(r, 18)} ${RAID_ROLE_LABELS[r]} <b>${roleCount[r]}</b></span>`).join('')}
      ${noSpec ? `<span class="roster-role roster-muted">Spec offen <b>${noSpec}</b></span>` : ''}
    </div>`;

  const needs = state.recruitingNeeds || {};
  const rows = CLASSES.map(cls => {
    const mine = capped.filter(e => e.char.classId === cls.id);
    const close = near.filter(e => e.char.classId === cls.id);
    const wanted = needs[cls.id] || [];
    const specs = foreverSpecsForClass(cls.id).map(sp => {
      const n = mine.filter(e => e.char.specId === sp.id).length;
      const icon = foreverSpecIconUrl(cls.id, sp.id);
      return `<span class="roster-spec${n ? '' : ' roster-spec-empty'}${wanted.includes(sp.id) ? ' roster-spec-wanted' : ''}" title="${escapeHtml(sp.label)}${wanted.includes(sp.id) ? ' — aktuell gesucht' : ''}">${icon ? `<img src="${escapeHtml(icon)}" alt="" width="16" height="16" loading="lazy" onerror="this.remove()">` : ''}${escapeHtml(sp.label)} <b>${n}</b></span>`;
    }).join('');
    const sorted = list => list.slice().sort((a, z) => Number(characterIsRaider(z.char)) - Number(characterIsRaider(a.char)) || (z.char.level || 0) - (a.char.level || 0) || a.char.name.localeCompare(z.char.name, 'de'));
    return `<div class="roster-row${mine.length ? '' : ' roster-row-empty'}" style="--class-color:${cls.color}">
      <div class="roster-class">
        <span class="roster-class-name">${escapeHtml(cls.label)}</span>
        <span class="roster-class-count"><b>${mine.length}</b>${close.length ? ` <small>+${close.length} kurz davor</small>` : ''}</span>
        ${wanted.length ? '<span class="roster-wanted">gesucht</span>' : ''}
      </div>
      <div class="roster-specs">${specs}</div>
      <div class="roster-chars">${mine.length || close.length
        ? sorted(mine).map(rosterChipHtml).join(' ') + (close.length ? ` <span class="roster-near">${sorted(close).map(rosterChipHtml).join(' ')}</span>` : '')
        : `<span class="bis-item-meta">Noch kein Charakter auf ${CHARACTER_MAX_LEVEL}${wanted.length ? '' : ' — evtl. als gesucht markieren?'}</span>`}</div>
    </div>`;
  }).join('');

  // Who still has to fill in a level / class — so officers know whom to ask.
  const playersOf = list => [...new Set(list.map(e => e.player))].sort((a, z) => a.localeCompare(z, 'de'));
  const missing = [
    noLevel.length ? `<p class="bis-hint">Ohne Stufe (${noLevel.length}): ${escapeHtml(playersOf(noLevel).join(', '))}.</p>` : '',
    noClass.length ? `<p class="bis-hint">Ohne Klasse (${noClass.length}, nicht gezählt): ${escapeHtml(playersOf(noClass).join(', '))}.</p>` : '',
    membersWithoutChars ? `<p class="bis-hint">${membersWithoutChars} Gildenmitglied${membersWithoutChars === 1 ? ' hat' : 'er haben'} noch gar keine Charaktere eingetragen.</p>` : ''
  ].join('');

  root.innerHTML = head + `<div class="roster-table">${rows}</div>`
    + `<p class="bis-hint">Gestrichelt = Twink, kleine Zahl = Stufe (kurz davor). Hervorgehobene Specs sind unter „Aktuell gesucht“ markiert. Die eigenen Charaktere pflegst Du unter <a href="#" data-roster-mychar>Meine Charaktere</a>.</p>`
    + missing;

  root.querySelectorAll('[data-roster-filter]').forEach(btn => btn.addEventListener('click', () => {
    rosterFilter = btn.getAttribute('data-roster-filter') === 'raider' ? 'raider' : 'all';
    renderRosterOverview();
  }));
  const link = root.querySelector('[data-roster-mychar]');
  if (link) link.addEventListener('click', ev => { ev.preventDefault(); showPage('mychar'); });
}
