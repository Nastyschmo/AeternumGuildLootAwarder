// Testmodus: the whole site on made-up guild data, only in this browser.
//
// Loaded right after the Firebase SDK and before js/core.js. When the
// flag in localStorage (TESTMODE_KEY) is set, window.firebase is replaced
// by a small in-memory stand-in (ref / on / off / set / update / remove /
// push / orderByChild / equalTo, auth that is "logged in" as the chosen
// test person) — nothing reaches the real database, the Discord bot or
// the Worker. The test data is a scenario (testSeed) built relative to
// "now"; changes made while testing are kept in localStorage
// (TESTMODE_DB_KEY) until "Szenario neu laden" or "Beenden".
// A bar at the top switches the person you look through (admin, officer,
// members, an applicant) — the page reloads as that person.
// Entry: User Settings → "Testmodus starten" (testModeStart) — Admins, and
// whoever an Admin unlocked in Manage access (discordRoles/<uid>/testMode,
// canUseTestMode in js/auth.js).

/* eslint-disable no-var */
var TESTMODE_KEY = 'rude-testmode-v1';
var TESTMODE_DB_KEY = 'rude-testmode-db-v1';
var TESTMODE_REAL_ID_KEY = 'rude-testmode-real-identity';
var TESTMODE_ID_KEY = 'guild-loot-discord-identity'; // = DISCORD_IDENTITY_KEY (js/core.js loads later)

/** @type {{ uid: string } | null} */
var RUDE_TESTMODE = (function(){
  try { const v = JSON.parse(localStorage.getItem(TESTMODE_KEY) || 'null'); return v && v.uid ? v : null; } catch (e){ return null; }
})();

/** The test people: uid -> [display name, role]. */
var TESTMODE_PEOPLE = {
  test_you: ['Du (Admin)', 'admin'],
  test_offi: ['Offi Olaf', 'officer'],
  test_m1: ['Tank-Toni', 'member'], test_m2: ['Bärbel', 'member'], test_m3: ['Lichtblick', 'member'],
  test_m4: ['Wasserfall', 'member'], test_m5: ['Blattgrün', 'member'], test_m6: ['Feuerfee', 'member'],
  test_m7: ['Frostbeule', 'member'], test_m8: ['Schattenwort', 'member'], test_m9: ['Seelenbrand', 'member'],
  test_m10: ['Pfeilhagel', 'member'], test_m11: ['Messerwerk', 'member'], test_m12: ['Wutbürger', 'member'],
  test_m13: ['Blitzschlag', 'member'], test_m14: ['Mondstrahl', 'member'], test_m15: ['Doppelmain-Doris', 'member'],
  test_bewerber: ['Neuling Nils (Bewerber)', 'community'],
  test_gast: ['Gast Gerda (Extern)', 'community']
};

/** Scenario data relative to now. @param {number} now */
function testSeed(now){
  const day = 86400000;
  const P = TESTMODE_PEOPLE;
  /** [uid, charId, name, classId, specId, raidRole, professions] @type {[string, string, string, string, string, string, [string, number][]][]} */
  const chars = [
    ['test_you', 'kraxl', 'Kraxl', 'warrior', 'arms', 'main', [['blacksmithing', 300], ['mining', 300]]],
    ['test_you', 'heali', 'Heali', 'priest', 'holy', 'main', [['tailoring', 285], ['enchanting', 260]]],
    ['test_you', 'twinkus', 'Twinkus', 'mage', 'fire', 'twink', [['alchemy', 150], ['herbalism', 160]]],
    ['test_offi', 'olafson', 'Olafson', 'paladin', 'holy', 'main', [['alchemy', 300], ['herbalism', 300]]],
    ['test_m1', 'tanky', 'Tanky', 'warrior', 'protection', 'main', [['blacksmithing', 300], ['mining', 300]]],
    ['test_m2', 'baerbel', 'Bärbel', 'druid', 'feral_tank', 'main', [['leatherworking', 300], ['skinning', 300]]],
    ['test_m3', 'lichtblick', 'Lichtblick', 'priest', 'holy', 'main', [['tailoring', 300], ['enchanting', 300]]],
    ['test_m4', 'wasserfall', 'Wasserfall', 'shaman', 'restoration', 'main', [['alchemy', 280], ['herbalism', 300]]],
    ['test_m5', 'blattgruen', 'Blattgrün', 'druid', 'restoration', 'main', [['herbalism', 300], ['alchemy', 300]]],
    ['test_m6', 'feuerfee', 'Feuerfee', 'mage', 'fire', 'main', [['tailoring', 300], ['enchanting', 290]]],
    ['test_m7', 'frostbeule', 'Frostbeule', 'mage', 'frost', 'main', [['engineering', 300], ['mining', 300]]],
    ['test_m8', 'schattenwort', 'Schattenwort', 'priest', 'shadow', 'main', [['tailoring', 300], ['enchanting', 300]]],
    ['test_m9', 'seelenbrand', 'Seelenbrand', 'warlock', 'destruction', 'main', [['tailoring', 300], ['enchanting', 300]]],
    ['test_m10', 'pfeilhagel', 'Pfeilhagel', 'hunter', 'marksmanship', 'main', [['leatherworking', 300], ['skinning', 300]]],
    ['test_m11', 'messerwerk', 'Messerwerk', 'rogue', 'combat', 'main', [['engineering', 300], ['mining', 280]]],
    ['test_m12', 'wutbuerger', 'Wutbürger', 'warrior', 'fury', 'main', [['blacksmithing', 300], ['mining', 300]]],
    ['test_m12', 'wutzwerg', 'Wutzwerg', 'hunter', 'beast_mastery', 'twink', [['skinning', 200], ['leatherworking', 190]]],
    ['test_m13', 'blitzschlag', 'Blitzschlag', 'shaman', 'elemental', 'main', [['engineering', 300], ['mining', 300]]],
    ['test_m14', 'mondstrahl', 'Mondstrahl', 'druid', 'balance', 'main', [['alchemy', 300], ['herbalism', 300]]],
    ['test_m15', 'dorisheal', 'Dorisheal', 'paladin', 'holy', 'main', [['blacksmithing', 300], ['mining', 300]]],
    ['test_m15', 'dorisdps', 'Dorisdps', 'rogue', 'combat', 'main', [['leatherworking', 280], ['skinning', 300]]]
  ];

  const discordRoles = {};
  for (const [uid, [name, role]] of Object.entries(P)) discordRoles[uid] = { role, username: name, avatar: null };
  const characterProfiles = {};
  for (const [uid, id, name, classId, specId, raidRole, profs] of chars) {
    if (!characterProfiles[uid]) characterProfiles[uid] = { nickname: P[uid][0].replace(/ \(.*\)$/, ''), characters: [] };
    const list = characterProfiles[uid].characters;
    list.push({
      id, name, realmSlug: 'spineshatter', isMain: !list.length, classId, specId, raidRole,
      professions: profs.map(([pid, skill]) => ({ id: pid, skill }))
    });
  }
  // Levels for the Kader-Übersicht: most mains at the cap, a few on the way, one unset.
  const levels = { twinkus: 42, wasserfall: 58, wutzwerg: 31, mondstrahl: 56, dorisdps: 60, messerwerk: 57 };
  for (const profile of Object.values(characterProfiles)) for (const c of profile.characters) {
    if (c.id === 'blitzschlag') continue;
    c.level = levels[c.id] || 60;
  }

  const app = (applicantId, firstName, age, picks, characters, profs, logs, status, daysAgo, extra) => Object.assign({
    version: 2, firstName, nickname: '', age, picks, characters, charProfessions: profs, extraProfessions: [{ professionId: 'cooking' }],
    charLogs: {}, logs, remarks: '', applicantName: firstName, applicantId, createdAt: now - daysAgo * day, status
  }, extra || {});
  const applications = {
    tapp1: app('test_bewerber', 'Nils', 27, [{ classId: 'warlock', specs: ['destruction', 'affliction'] }], { warlock: 'Nilsor Dunkelherz' },
      { warlock: [{ professionId: 'tailoring' }, { professionId: 'enchanting' }] }, ['https://www.warcraftlogs.com/character/eu/blackrock/nilsdh'], 'open', 0.2),
    tapp2: app('test_apply2', 'Lena', 31, [{ classId: 'priest', specs: ['holy'] }], { priest: 'Lena Morgenlicht' },
      { priest: [{ professionId: 'herbalism' }, { professionId: 'alchemy' }] }, ['https://classic.warcraftlogs.com/character/eu/x/lena'], 'claimed', 3,
      { claimedBy: 'test_offi', claimedByName: 'Offi Olaf' }),
    tapp3: app('test_apply3', 'Tom', 24, [{ classId: 'rogue', specs: ['combat'] }], { rogue: 'Tom Schattenfuß' },
      { rogue: [{ professionId: 'engineering' }, { professionId: 'mining' }] }, ['https://www.warcraftlogs.com/character/eu/x/tom'], 'accepted', 9)
  };
  // Hand-written Patch-Updates on the day of the newest test build — the
  // automatic changes get merged into them without repeating what they say.
  const yesterday = new Date(now - day).toISOString().slice(0, 10);
  const classDeepDives = {
    general: { summary: '', updates: [{ id: 'tdd1', date: yesterday, title: '', createdAt: now - day,
      text: '<p>WoW: Forever – Update vom Vortag</p><p>Blizzard hat die Beta aktualisiert.</p><p>⚙️ Allgemein</p><p>🐉 Raids 🤷 bald</p><p>🛡️ Paladin</p><ul><li><b>Schutz</b><ul><li>Redoubt: Blockchance gesenkt.</li></ul></li><li><b>Vergeltung</b><ul><li>Champion of the Light entfernt.</li></ul></li></ul><p>🗡️ Krieger</p><ul><li><b>Waffen</b><ul><li>Spearing Strike braucht keine Zweihandwaffe mehr.</li></ul></li><li><b>Furor</b><ul><li>Bloodthirst: Angriffskraft-Anteil 35 % → 45 %.</li></ul></li></ul><p>Besonders hart trifft es Wilder-Kampf-Druiden und Schutz-Paladine; Holy Priest und Magier bekommen kleine Buffs, Krieger bleiben unverändert.</p><h2>Items</h2><p>Destiny wurde verbessert (mehr Itemlevel und Schaden).</p>' }] },
    druid: { summary: '', updates: [{ id: 'tdd2', date: yesterday, title: '', createdAt: now - day,
      text: '<p>📅 Wie geht es weiter? ✅ erledigt</p><p>Druiden-Änderungen</p><ul><li><b>Gleichgewicht</b><ul><li>Moonkin Form wird stärker.</li></ul></li><li><b>Wilder Kampf</b><ul><li>Furor gibt mehr Wut.</li></ul></li></ul><p>Moonkin Form: Reichweite der Aura 30 → 40 Meter, Krit-Bonus 3 % → 5 %.</p>' }] }
  };
  const announcements = {
    tan1: { title: 'Raidzeiten ab Dezember', text: '<p>Ab dem Raid-Release am 9. Dezember raiden wir <b>Donnerstag und Sonntag ab 20:00</b>. Meldet euch bitte immer bis 24 h vorher im Raid-Kalender an.</p>',
      authorName: 'Offi Olaf', authorId: 'test_offi', createdAt: now - 2 * 3600000, editedAt: 0 }
  };
  // Two "Problem melden" reports (js/support.js): one open from a phone, one answered.
  const supportReports = {
    tsr1: { uid: 'test_m6', name: 'Feuerfee', role: 'member', cat: 'display', text: 'Auf dem Handy ist die Raid-Karte zu breit, ich muss seitlich scrollen um die Anmeldung zu sehen.', page: 'raids', hash: '#raids',
      vw: 390, vh: 844, dpr: 3, mobile: true, ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      errors: ['TypeError: Cannot read properties of undefined (reading \'classId\') (raids.js:412)'], shot: 0, at: now - 3 * 3600000, status: 'open' },
    tsr2: { uid: 'test_m9', name: 'Seelenbrand', role: 'member', cat: 'info', text: 'Bei Hyjal steht ein falscher Bossname.', page: 'bosses', hash: '#bosses', vw: 1920, vh: 1080, dpr: 1, mobile: false,
      ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36', errors: [], shot: 0, at: now - 2 * day,
      status: 'done', reply: 'Danke, ist korrigiert!', handledBy: 'Offi Olaf', handledAt: now - day }
  };
  return { 'guild-loot-data': { announcements, classDeepDives, discordRoles, characterProfiles, supportReports, applications } };
}

// ---------------------------------------------------------------- in-memory Firebase
if (RUDE_TESTMODE) (function(){
  /** @type {any} */
  let DB;
  try { DB = JSON.parse(localStorage.getItem(TESTMODE_DB_KEY) || 'null'); } catch (e){ DB = null; }
  if (!DB){ DB = testSeed(Date.now()); try { localStorage.setItem(TESTMODE_DB_KEY, JSON.stringify(DB)); } catch (e){ /* full */ } }
  const UID = RUDE_TESTMODE.uid;
  const listeners = [];
  const get = (path) => path.split('/').filter(Boolean).reduce((o, k) => (o == null ? undefined : o[k]), DB);
  const resolve = (v) => {
    if (v && typeof v === 'object'){
      if (v['.sv'] === 'timestamp') return Date.now();
      const o = Array.isArray(v) ? [] : {};
      for (const [k, x] of Object.entries(v)) o[k] = resolve(x);
      return o;
    }
    return v;
  };
  let saveTimer = 0;
  const persist = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem(TESTMODE_DB_KEY, JSON.stringify(DB)); } catch (e){ /* full */ } }, 200); };
  function put(path, v){
    const parts = path.split('/').filter(Boolean);
    let o = DB;
    for (let i = 0; i < parts.length - 1; i++){ if (o[parts[i]] == null || typeof o[parts[i]] !== 'object') o[parts[i]] = {}; o = o[parts[i]]; }
    const last = parts[parts.length - 1];
    if (v === null || v === undefined) delete o[last]; else o[last] = resolve(v);
  }
  const refire = () => { for (const l of listeners) if (l.active) l.fire(); persist(); };
  function makeRef(path, q){
    return {
      key: path.split('/').pop(),
      orderByChild(c){ return makeRef(path, Object.assign({}, q, { child: c })); },
      equalTo(v){ return makeRef(path, Object.assign({}, q, { eq: v })); },
      child(c){ return makeRef(path + '/' + c); },
      // push(value) stores it under a new key; the result is a promise with .key (like Firebase's ThenableReference).
      push(v){
        const key = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const p = v === undefined ? Promise.resolve() : (put(path + '/' + key, v), setTimeout(refire, 1), Promise.resolve());
        return Object.assign(p, { key });
      },
      once(){ const v = get(path); return Promise.resolve({ val: () => (v === undefined ? null : JSON.parse(JSON.stringify(v))) }); },
      on(ev, cb){
        const l = { path, active: true, fire: () => {
          if (!l.active) return;
          let v = get(path);
          if (q && q.child){ const o = {}; for (const [k, x] of Object.entries(v || {})) if (x && x[q.child] === q.eq) o[k] = x; v = Object.keys(o).length ? o : null; }
          cb({ val: () => (v === undefined ? null : JSON.parse(JSON.stringify(v))) });
        } };
        listeners.push(l);
        setTimeout(l.fire, 5);
      },
      off(){ listeners.filter(l => l.path === path).forEach(l => { l.active = false; }); },
      async set(v){ put(path, v); setTimeout(refire, 1); },
      async update(v){ for (const [k, x] of Object.entries(v)) put(path + '/' + k, x); setTimeout(refire, 1); },
      async remove(){ put(path, null); setTimeout(refire, 1); }
    };
  }
  const user = { uid: UID };
  const auth = { currentUser: user, onAuthStateChanged(cb){ setTimeout(() => cb(user), 0); }, signInWithCustomToken: async () => {}, signOut: async () => {} };
  const database = Object.assign(() => ({ ref: (p) => makeRef(p || '') }), { ServerValue: { TIMESTAMP: { '.sv': 'timestamp' } } });
  /** @type {any} */ (window).firebase = { initializeApp(){}, database, auth(){ return auth; } };
  // The page logs in as the chosen test person.
  try { localStorage.setItem(TESTMODE_ID_KEY, JSON.stringify({ id: UID, username: (TESTMODE_PEOPLE[UID] || [UID])[0], avatar: null })); } catch (e){ /* ignore */ }
  document.addEventListener('DOMContentLoaded', testModeBar);
})();

/**
 * A made-up "new build" for the game-data changelog (js/forever-changes.js),
 * since the real data/forever/changelog.json only fills with new builds.
 * Real item ids / talent names, invented changes.
 */
function testModeChangelog(){
  const iso = days => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  return { entries: [
    {
      date: iso(1), build: '1.60.2.71000', prevBuild: '1.60.1.70800',
      items: {
        counts: { added: 2, removed: 1, changed: 3 },
        added: [[19145, 'Robe of Volatile Power', 4], [18842, 'Staff of Dominance', 4]],
        removed: [[18205, "Eskhandar's Collar", 4]],
        changed: [
          [17064, 'Shard of the Scale', 4, { s: [[[43, 16]], [[43, 18], [5, 8]]] }],
          [647, 'Destiny', 4, { il: [57, 60], dm: [{ min: 112, max: 168, dps: 53.8 }, { min: 118, max: 177, dps: 56.7 }] }],
          [16921, 'Halo of Transcendence', 4, { s: [[[5, 27], [7, 22]], [[5, 30], [7, 22]]], ar: [137, 145] }]
        ]
      },
      talents: [
        { c: 'Druid', n: 'Moonkin Form', k: 'changed', from: 'Shapeshift into Moonkin Form, increasing Armor contribution from items by 360%, and all party members within 30 yards have their Critical Strike chance increased by 3%.', to: 'Shapeshift into Moonkin Form, increasing Armor contribution from items by 360%, and all party members within 40 yards have their Critical Strike chance increased by 5%.' },
        { c: 'Druid', n: 'Furor', k: 'changed', ranks: [5, 3], from: 'Gives you a 100% chance to gain 10 Rage when you shapeshift into Bear Form or Dire Bear Form.', to: 'Gives you a 100% chance to gain 15 Rage when you shapeshift into Bear Form or Dire Bear Form.' },
        { c: 'Mage', n: 'Arcane Power', k: 'changed', from: 'For the next 15 sec, your spells deal 30% more damage while costing 30% more mana to cast.', to: 'For the next 20 sec, your spells deal 25% more damage while costing 25% more mana to cast.' }
      ],
      abilities: [
        { c: 'Warrior', n: 'Battle Shout', k: 'changed', from: 'The warrior shouts, increasing the melee attack power of all party members within 20 yards by 9. Lasts 3 min.', to: 'The warrior shouts, increasing the melee attack power of all party or raid members within 20 yards by 9. Lasts 3 min.' },
        { c: 'Mage', n: 'Frost Blast', k: 'added', to: 'Quickly launch a weak blast of frost at the enemy, causing 26 Frost damage and slowing movement speed by 40% for 9 sec.', lv: [null, 24] },
        { c: 'Druid', n: 'Shred', k: 'changed', lv: [22, 20] }
      ]
    },
    {
      date: iso(8), build: '1.60.1.70800', prevBuild: '1.60.1.70205',
      items: { counts: { added: 0, removed: 0, changed: 1 }, added: [], removed: [], changed: [[17068, 'Deathbringer', 4, { rl: [60, 58] }]] },
      talents: [{ c: 'Warrior', n: 'Improved Heroic Strike', k: 'changed', from: 'Reduces the cost of your Heroic Strike ability by 3 Rage.', to: 'Reduces the cost of your Heroic Strike ability by 4 Rage.' }]
    }
  ] };
}

/** Start: remember the real login, become the test admin. */
function testModeStart(){
  try {
    if (!localStorage.getItem(TESTMODE_REAL_ID_KEY)) localStorage.setItem(TESTMODE_REAL_ID_KEY, localStorage.getItem(TESTMODE_ID_KEY) || '');
    localStorage.removeItem(TESTMODE_DB_KEY);
    localStorage.setItem(TESTMODE_KEY, JSON.stringify({ uid: 'test_you' }));
  } catch (e){ return; }
  window.location.hash = '#home';
  window.location.reload();
}
function testModeStop(){
  try {
    const real = localStorage.getItem(TESTMODE_REAL_ID_KEY);
    if (real) localStorage.setItem(TESTMODE_ID_KEY, real); else localStorage.removeItem(TESTMODE_ID_KEY);
    localStorage.removeItem(TESTMODE_REAL_ID_KEY);
    localStorage.removeItem(TESTMODE_KEY);
    localStorage.removeItem(TESTMODE_DB_KEY);
  } catch (e){ /* ignore */ }
  window.location.reload();
}

/** The bar at the top: who you are, scenario guide, reset, exit. */
function testModeBar(){
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const roleLabel = { admin: 'Admin', officer: 'Officer', member: 'Mitglied', community: 'Community' };
  const bar = document.createElement('div');
  bar.className = 'testmode-bar';
  bar.innerHTML = `<strong>🧪 Testmodus</strong>
    <span class="testmode-note">Erfundene Gilde, nur in diesem Browser — nichts geht in die echte Datenbank oder an Discord.</span>
    <label>Ansicht als <select id="testModeWho">${Object.entries(TESTMODE_PEOPLE).map(([uid, [name, role]]) => `<option value="${uid}" ${uid === RUDE_TESTMODE.uid ? 'selected' : ''}>${esc(name)} · ${roleLabel[role]}</option>`).join('')}</select></label>
    <button type="button" id="testModeGuideBtn">Was testen?</button>
    <button type="button" id="testModeReset">Szenario neu laden</button>
    <button type="button" id="testModeExit">Testmodus beenden</button>
    <div class="testmode-guide hidden" id="testModeGuide">
      <ol>
        <li><b>Raids</b>: Jede Karte öffnet das Raid-Fenster mit den Schritten <b>1 Anmeldung · 2 Aufstellung · 3 Loot</b>.</li>
        <li><b>Onyxia — heute</b> (als Admin/Officer): Tab „Loot“ — Runde 1 ist abgeschlossen, Runde 2 offen. „Abstimmung öffnen“: Offi Olaf hat schon abgestimmt, gib Deine Stimme ab und vergib MS/OS. Deathbringer ist fast nicht mehr handelbar. Danach „Neue Loot-Runde starten“ und eine RCLC-CSV importieren oder Items einzeln hinzufügen.</li>
        <li><b>Ansicht als „Offi Olaf“</b>: gleiche Runde, seine Stimme ist ★ — Stimmen beider Council-Mitglieder sieht jeder im Council sofort.</li>
        <li><b>Barrow Deeps Run 2</b>: Tab „Aufstellung“ — Kraxl und Tanky sind 🔒 (schon in Run 1 dieser ID). Stell 10 Leute zusammen (2/3/5), veröffentliche.</li>
        <li><b>Hyjal</b>: Soft-Reserve-Raid mit Hard-Reserve (Staff of Dominance, nicht reservierbar). Als Officer im Tab „Anmeldung“ weitere HR setzen, „Anmeldung schließen → Aufstellung“ ausprobieren.</li>
        <li><b>Problem melden</b>: Button unten rechts (für alle) — Meldung mit Screenshot abschicken, danach „Deine Meldungen“. Als Admin/Officer: Seite „Meldungen“ (Gilde) mit einer offenen Handy-Meldung inkl. Fehlermeldung; Status setzen und antworten.</li>
        <li><b>Gast-Bewerbungen</b>: Als <b>Neuling Nils</b> oder <b>Gast Gerda</b> (ohne Gildenrolle) zeigt „Raids“ die SR-Raids — Bewerbung mit Armory-Link, Screenshot und Nachricht; Gerda ist angenommen und kann Soft-Reserves setzen. Als Officer im Hyjal-Raid, Tab „Anmeldung“ unten: Gast-Bewerbungen annehmen / ablehnen und antworten.</li>
        <li><b>Boss-Guides</b> (Raid &amp; Loot): Hyjal Summit → Bandalar hat einen Beispiel-Guide (Mechaniken Furcht/Flüche/Adds → hilfreiche Klassen). Als Officer „Bearbeiten“; im Raid „Hyjal — Taktik“ stehen beim Boss die empfohlenen Fähigkeiten oben.</li>
        <li><b>Hyjal — Taktik</b>: Tab „Taktik“ — als Officer pro Boss Seelenstein, Anregen, Flüche, Segen usw. zuweisen, Raidgruppen „Automatisch verteilen“, bei Bandalar Marker auf das Feld ziehen, „MRT-Notiz kopieren“. Als Mitglied (z. B. Seelenbrand) oben „Deine Aufgaben“; Neuling Nils sieht den Tab nicht.</li>
        <li><b>Ansicht als Mitglied</b> (z. B. Feuerfee): Liste zeigt „Angemeldet“ / „In der Aufstellung“; bei Hyjal einen zweiten Charakter anmelden, Soft-Reserve setzen; Loot-Tab zeigt nur die Vergaben.</li>
        <li><b>Loot-Seite</b>: Historie nach Raid / pro Spieler.</li>
        <li><b>Klassen → Allgemein / Druid / Mage / Warrior</b>: Patch-Updates mit automatisch erkannten Änderungen aus zwei erfundenen Builds. Gestern gibt es schon einen handgeschriebenen Beitrag — der automatische Teil hängt dort an und wiederholt nicht, was der Beitrag schon nennt (Destiny, Moonkin Form). Auf Home gibt's dazu eine Neuigkeits-Kachel.</li>
        <li><b>Bewerbung</b>: als „Neuling Nils“ sieht man den Status der eigenen Bewerbung; als Officer die Liste (offen hervorgehoben, Lena in Bearbeitung, Tom angenommen).</li>
        <li><b>Meine Charaktere / Berufe / BiS-Planer</b>: Charaktere bearbeiten (Main/Twink, Berufe, BiS-Set je Spec), Berufe-Verzeichnis durchsuchen („Lionheart“).</li>
      </ol>
    </div>`;
  document.body.prepend(bar);
  document.body.classList.add('testmode-on');
  const who = /** @type {HTMLSelectElement} */ (bar.querySelector('#testModeWho'));
  who.addEventListener('change', () => {
    try { localStorage.setItem(TESTMODE_KEY, JSON.stringify({ uid: who.value })); } catch (e){ /* ignore */ }
    window.location.reload();
  });
  bar.querySelector('#testModeGuideBtn').addEventListener('click', () => bar.querySelector('#testModeGuide').classList.toggle('hidden'));
  bar.querySelector('#testModeReset').addEventListener('click', () => {
    try { localStorage.removeItem(TESTMODE_DB_KEY); } catch (e){ /* ignore */ }
    window.location.reload();
  });
  bar.querySelector('#testModeExit').addEventListener('click', testModeStop);
}
