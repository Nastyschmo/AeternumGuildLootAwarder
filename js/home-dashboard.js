// Home page dashboard ("Welcome"), shown below the hero — what's relevant
// for whoever is looking:
//  - Guests / applicants (logged out or not a member yet): who we are,
//    who we're looking for (only when recruitingNeeds names classes),
//    "So bewirbst du dich" in three steps, and the apply button.
//  - Members: a compact hero, raid days of the next 7 days with a link
//    to the raid tool (raids, sign-up, loot and BiS sets live on
//    nasty-gaming.com now), open votes (only when there are any), the
//    newest announcement and shortcuts.
//  - Officers / admins additionally get "Zu tun": untouched applications
//    and open reports.
// Guests can't read members, so officers' and admins' browsers keep a
// small public summary up to date (publicStats: members, mains — README
// § 6f, read: everyone), written only when a number changed; "Wer wir
// sind" shows it. raidsPlanned / itemsAwarded stay in the record (the
// rules ask for them) but are 0 since raids moved to the raid tool.

function renderHomeDashboard(){
  const root = document.getElementById('homeDashboard');
  if (!root) return;
  const member = !!discordIdentity && isMemberOrHigher();
  // Members get a slim hero so the dashboard is on the first screen.
  document.getElementById('heroSection').classList.toggle('hero-compact', member);
  homeHeroCta(member);
  if (!member){ root.innerHTML = homeGuestHtml(); homeWire(root); return; }
  if (isOfficerOrAdmin()) homeUpdatePublicStats();
  const votes = homeVotesHtml();
  root.innerHTML = `
    ${isOfficerOrAdmin() ? homeTodoHtml() : ''}
    <div class="home-dash-grid">
      ${homeRaidsHtml()}
      ${votes}
      ${homeAnnouncementHtml(!votes)}
      ${homeShortcutsHtml()}
    </div>`;
  homeWire(root);
}

/** Hero button: what's most useful right now. @param {boolean} member */
function homeHeroCta(member){
  const btn = els.heroCtaBtn;
  let target = 'recruit', label = 'Jetzt bewerben';
  if (member){
    if (questPendingPollItems().length){ target = 'forever'; label = 'Zur Abstimmung'; }
    else { target = 'raidtool'; label = 'Zum Raid-Tool'; }
  }
  btn.dataset.target = target;
  btn.textContent = label;
}

/** A dashboard card. @param {string} title @param {string} body @param {string} [cls] */
function homeCard(title, body, cls){
  return `<div class="tac-card home-card${cls ? ' ' + cls : ''}"><div class="home-card-title">${title}</div>${body}</div>`;
}
/** @param {string} page @param {string} label @param {boolean} [primary] */
function homeLink(page, label, primary){
  return `<button type="button" class="btn ${primary ? 'btn-teal' : 'btn-ghost'} btn-sm" data-home-page="${page}">${label}</button>`;
}

// ---------------------------------------------------------------- public stats
/** Current numbers (officer / admin view of the data). @returns {Omit<PublicStats, 'updatedAt'>} */
function homeComputeStats(){
  const roles = Object.values(state.discordRoles || {});
  return {
    members: roles.filter(r => r && ['member', 'officer', 'admin'].includes(r.role)).length,
    raiders: Object.values(state.characterProfiles || {}).reduce((n, p) => n + p.characters.filter(characterIsRaider).length, 0),
    raidsPlanned: 0,
    itemsAwarded: 0
  };
}
let homeStatsWriting = false;
/** Write publicStats when a number changed (officers / admins). */
function homeUpdatePublicStats(){
  if (!db || homeStatsWriting) return;
  const next = homeComputeStats();
  const prev = state.publicStats;
  if (prev && Object.keys(next).every(k => prev[k] === next[k])) return;
  homeStatsWriting = true;
  db.ref(`${DB_PATH}/publicStats`).set({ ...next, updatedAt: Date.now() })
    .catch(() => { /* rules not updated yet — guests just see no numbers */ })
    .finally(() => { homeStatsWriting = false; });
}
/** Numbers row for guests ('' when unknown). */
function homeStatsHtml(){
  const s = state.publicStats;
  if (!s) return '';
  /** @param {number} n @param {string} one @param {string} many */
  const item = (n, one, many) => ({ n, label: n === 1 ? one : many });
  const items = [
    item(s.members, 'Mitglied', 'Mitglieder'),
    item(s.raiders, 'Raid-Main', 'Raid-Mains')
  ].filter(x => x.n > 0);
  if (!items.length) return '';
  return `<div class="home-stats">${items.map(x => `<div><b>${x.n}</b><span>${x.label}</span></div>`).join('')}</div>`;
}

// ---------------------------------------------------------------- guests
function homeGuestHtml(){
  const badges = recruitingNeedsBadges(state.recruitingNeeds || {});
  const step = (n, title, text) => `<li><span class="home-step-num">${n}</span><div><b>${title}</b><p>${text}</p></div></li>`;
  return `<div class="home-dash-grid home-dash-guest">
    ${homeCard(`${gameIconHtml('guild')} Wer wir sind`, `
      <p class="home-text">${escapeHtml(GUILD_NAME)} ist eine deutschsprachige <b>${escapeHtml(GUILD_FACTION)}</b>-Gilde auf <b>${escapeHtml(GUILD_TAGLINE)}</b> und startet gemeinsam in <b>World of Warcraft: Forever</b> (Launch ${new Date(WOW_FOREVER_RELEASE_MS).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}).</p>
      <dl class="home-facts">
        <div><dt>Fraktion</dt><dd>${escapeHtml(GUILD_FACTION)}</dd></div>
        <div><dt>Raidtage</dt><dd>${escapeHtml(GUILD_RAID_DAYS)}</dd></div>
        <div><dt>Forever-Server</dt><dd>${escapeHtml(GUILD_FOREVER_RULESET)}-Ruleset</dd></div>
      </dl>
      ${homeStatsHtml()}
      <p class="home-text">Wir raiden zusammen, planen Aufstellung und Loot transparent in unserem Raid-Tool und helfen uns gegenseitig mit Berufen, BiS-Listen und Guides.${badges ? '' : ' Wir freuen uns über jede Bewerbung — egal welche Klasse.'}</p>`, badges ? '' : 'home-card-wide')}
    ${badges ? homeCard(`${gameIconHtml('raid')} Aktuell gesucht`, `<div class="recruit-need-badges">${badges}</div><p class="bis-hint">Wir freuen uns aber über jede Bewerbung.</p>`) : ''}
    ${homeCard(`${gameIconHtml('apply')} So bewirbst du dich`, `
      <ol class="home-steps">
        ${step(1, 'Mit Discord anmelden', 'Oben rechts — damit wir wissen, wer Du bist.')}
        ${step(2, 'Bewerbungs-Chat ausfüllen', 'Ein paar Fragen zu Dir, Deinen Charakteren, Berufen und Logs.')}
        ${step(3, 'Gespräch', 'Ein Offizier meldet sich bei Dir auf Discord.')}
      </ol>
      <div class="forever-actions">${homeLink('recruit', 'Jetzt bewerben', true)}</div>`, 'home-card-wide')}
    ${homeCard(`${gameIconHtml('explore')} Schon mal reinschauen`, `
      <p class="home-text">Auch ohne Mitgliedschaft offen: Talentplaner, Levelguide und Links & Tools rund um WoW: Forever.</p>
      <div class="home-links">${homeLink('talentbuilder', 'Talentplaner')}${homeLink('levelguide', 'Levelguide')}${homeLink('forevertools', 'Links & Tools')}</div>`, 'home-card-wide')}
  </div>`;
}

// ---------------------------------------------------------------- members
/** Raid days of the next 7 days and the way into the raid tool. */
function homeRaidsHtml(){
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const raidDay = GUILD_RAID_WEEKDAYS.includes(d.getDay());
    const label = i === 0 ? 'Heute' : i === 1 ? 'Morgen' : d.toLocaleDateString('de-DE', { weekday: 'short' });
    days.push(`<div class="home-day${raidDay ? ' raid-day' : ''}">
      <div class="home-day-head"><b>${escapeHtml(label)}</b><span>${d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</span></div>
      ${raidDay ? '<span class="home-day-empty">Raidtag</span>' : ''}
    </div>`);
  }
  return homeCard(`${gameIconHtml('raid')} Raids · nächste 7 Tage`, `
    <div class="home-week">${days.join('')}</div>
    <p class="home-text">Raids, Anmeldung, Aufstellung, Loot und BiS-Sets laufen über unser Raid-Tool.</p>
    <div class="home-links">${homeLink('raidtool', 'Zum Raid-Tool', true)}</div>`, 'home-card-raid home-card-wide');
}

/** Open votes — '' when there's nothing to vote on (the card is left out). */
function homeVotesHtml(){
  const items = questPendingPollItems();
  if (!items.length) return '';
  return homeCard(`${gameIconHtml('votes')} Abstimmungen <span class="loot-tag loot-tag-hr">${items.length} offen</span>`, `
    <p class="home-text">Deine Stimme fehlt noch bei:</p>
    <div class="home-votes">${items.map(it => `<button type="button" class="home-vote" data-home-page="${it.page}"><span class="nav-quest-badge" aria-hidden="true">!</span><span>${escapeHtml(it.title)}</span><span class="home-vote-go">Abstimmen →</span></button>`).join('')}</div>`);
}

/** @param {boolean} [wide] */
function homeAnnouncementHtml(wide){
  const raw = sortedAnnouncements()[0];
  const a = raw ? normalizeAnnouncement(raw) : null;
  if (!a) return homeCard(`${gameIconHtml('announce')} Neueste Ankündigung`, '<p class="home-text">Noch keine Ankündigungen.</p>', wide ? 'home-card-wide' : '');
  const unread = questPendingAnnouncement();
  return homeCard(`${gameIconHtml('announce')} Neueste Ankündigung${unread ? ' <span class="loot-tag loot-tag-hr">neu</span>' : ''}`, `
    <div class="home-raid-title">${escapeHtml(a.title || 'Ankündigung')}</div>
    <p class="bis-item-meta">${escapeHtml(new Date(a.createdAt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }))}${a.authorName ? ` · ${escapeHtml(a.authorName)}` : ''}</p>
    <p class="home-text">${escapeHtml(summarizeAnnouncementText(a.text))}</p>
    <div class="home-links">${homeLink('announcements', unread ? 'Lesen' : 'Alle Ankündigungen')}</div>`, wide ? 'home-card-wide' : '');
}

function homeShortcutsHtml(){
  return homeCard(`${gameIconHtml('character')} Wissen & Tools`, `
    <p class="home-text">Talente planen, Quests nachschlagen und die Klassen-Guides der Gilde.</p>
    <div class="home-links">${homeLink('talentbuilder', 'Talentplaner')}${homeLink('levelguide', 'Levelguide')}${homeLink('classdeepdives', 'Klassen')}</div>`);
}

// ---------------------------------------------------------------- officers
function homeTodoHtml(){
  /** @type {{ text: string, action: string }[]} */
  const todo = [];
  const apps = questPendingApplicationsCount();
  if (apps) todo.push({ text: `${apps} ${apps === 1 ? 'neue Bewerbung wartet' : 'neue Bewerbungen warten'} auf Bearbeitung.`, action: homeLink('recruit', 'Bewerbungen') });
  const reports = supportOpenCount();
  if (reports) todo.push({ text: `${reports} ${reports === 1 ? 'offene Meldung' : 'offene Meldungen'} über „Problem melden“.`, action: homeLink('support', 'Meldungen') });
  return homeCard(`${gameIconHtml('todo')} Zu tun <span class="bis-item-meta">für Offiziere</span>`, todo.length
    ? `<ul class="home-todo">${todo.map(t => `<li><span>${escapeHtml(t.text)}</span>${t.action}</li>`).join('')}</ul>`
    : '<p class="home-text">✓ Nichts offen — alles erledigt.</p>', 'home-card-todo');
}

/** @param {HTMLElement} root */
function homeWire(root){
  root.querySelectorAll('[data-home-page]').forEach(btn => btn.addEventListener('click', () => showPage(btn.getAttribute('data-home-page'))));
}
