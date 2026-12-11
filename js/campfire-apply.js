// "Am Lagerfeuer bewerben": the application as a game intro. A full-screen
// night camp (js/campfire-scene.js); a narrator asks the questions of the
// normal application one by one in the middle of the screen while the camp
// keeps moving, greyed out, behind. For the class question the camp lights
// up again: pick a figure at the fire, its specs, then "Spielst du noch eine
// weitere Klasse?" (up to two, like the chat).
//
// Same questions, answers and submission as the chat application
// (js/recruit.js): it walks APPLY_CHAT_STEPS with their render()/collect()
// and writes applyChatStepIndex / applyChatAnswers / applyChatSummaries, so
// both views always show the same progress — closing the camp and going on
// in the chat (or the other way round) loses nothing.
//
// Classic (non-module) script — shares the global scope with the other
// js/*.js files; load order is set in index.html (after recruit.js). Code
// that runs at load time may only use files loaded before this one.

const CAMPFIRE_SOUND_KEY = 'rudeCampfireSound';

/** The narrator's words before each question (the question itself is the step's own text). */
const CAMPFIRE_LEADS = {
  firstName: 'Eine raue Stimme durchbricht das Knistern der Flammen.',
  nickname: 'Der Ork nickt langsam. Namen haben hier viele Gesichter.',
  age: 'Ein Troll mustert dich von oben bis unten.',
  picks: 'Die Gestalten am Feuer wenden sich dir zu. Zu wem gehörst du?',
  characters: 'Jeder Held braucht einen Namen, den man in Liedern singt.',
  charProfessions: 'Ein Krieger lebt nicht vom Schwert allein.',
  extraProfessions: 'Und was treibst du, wenn die Waffen ruhen?',
  logs: 'Taten zählen mehr als Worte. Zeig uns, was du vollbracht hast.',
  remarks: 'Das Feuer brennt herunter. Ist noch etwas ungesagt?'
};

/** The opening, line by line. */
const CAMPFIRE_OPENING = [
  'Die Nacht über dem Brachland ist kalt und klar.',
  'Am Feuer der Horde sitzen jene, die sich rude nennen.',
  'Fremder … tritt näher. Erzähl uns von dir.'
];

/** @type {{ root: HTMLElement, stopFire: () => void, stopSound: (() => void) | null, mode: string, opening: number, picks: { classId: string, specs: string[] }[], focus: string | null, onKey: (e: KeyboardEvent) => void } | null} */
let campfire = null;

/** Positions of the cast around the fire (fractions of the stage): x, y of the feet, scale and side. */
function campfireLayout(){
  const n = CAMPFIRE_CAST.length;
  return CAMPFIRE_CAST.map((m, i) => {
    // Evenly spread from left to right; the further from the sides, the further back (an ellipse around the fire).
    const u = (i / (n - 1)) * 2 - 1; // -1 … 1
    const x = 0.5 + u * 0.41;
    const depth = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u) * 0.97, 2))); // 0.24 at the sides, 1 at the back
    return {
      member: m,
      x,
      y: 0.83 - depth * 0.17,
      scale: 1.04 - depth * 0.34,
      side: Math.abs(u) < 0.2 ? 0 : (u < 0 ? -1 : 1),
      z: Math.round((1 - depth) * 10)
    };
  });
}

function campfireCastHtml(){
  return campfireLayout().map(p => {
    const cls = CLASS_MAP[p.member.classId];
    const label = `${cls ? cls.label : p.member.classId} – ${p.member.race}`;
    return `<button type="button" class="cf-figure" data-cf-class="${p.member.classId}" aria-label="${escapeHtml(label)}"
        style="left:${(p.x * 100).toFixed(2)}%;top:${(p.y * 100).toFixed(2)}%;--cf-scale:${p.scale.toFixed(3)};z-index:${p.z};--cf-class:${cls ? cls.color : 'var(--text)'};animation-delay:${(-Math.random() * 5).toFixed(2)}s">
        <span class="cf-figure-body">${campfireFigureHtml(p.member, p.side)}</span>
        <span class="cf-figure-label"><b>${escapeHtml(cls ? cls.label : '')}</b><small>${escapeHtml(p.member.race)}</small></span>
        <span class="cf-figure-mark" aria-hidden="true"></span>
      </button>`;
  }).join('');
}

/** Opens the camp (from the "Am Lagerfeuer bewerben" button). */
function openCampfireApply(){
  if (campfire) return;
  // The chat's input area holds the same field ids — emptied while the camp is open, rebuilt on close.
  els.applyChatInputArea.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'cf-overlay';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Bewerbung am Lagerfeuer');
  root.innerHTML = `
    <div class="cf-stage">
      <div class="cf-world">
        <div class="cf-sky"></div>
        ${campfireBackdropHtml()}
        <div class="cf-ground"></div>
        <div class="cf-firelight"></div>
        <div class="cf-cast">${campfireCastHtml()}</div>
        <div class="cf-fire">${campfireLogsHtml()}</div>
        <div class="cf-fog"></div>
      </div>
      <canvas class="cf-canvas"></canvas>
      <div class="cf-vignette"></div>
    </div>
    <div class="cf-ui">
      <div class="cf-top">
        <span class="cf-progress" data-cf-progress></span>
        <span class="cf-top-actions">
          <button type="button" class="cf-icon-btn" data-cf-sound aria-pressed="false" title="Ton an/aus"></button>
          <button type="button" class="cf-text-btn" data-cf-classic>Klassisch bewerben</button>
          <button type="button" class="cf-icon-btn" data-cf-close title="Schließen (Esc)" aria-label="Schließen">✕</button>
        </span>
      </div>
      <div class="cf-narrator" data-cf-narrator aria-live="polite"></div>
      <div class="cf-pick" data-cf-pick></div>
    </div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add('cf-open');
  const onKey = (/** @type {KeyboardEvent} */ e) => {
    if (e.key === 'Escape'){ e.preventDefault(); closeCampfireApply(); }
  };
  document.addEventListener('keydown', onKey);
  campfire = { root, stopFire: () => {}, stopSound: null, mode: 'opening', opening: 0, picks: [], focus: null, onKey };
  campfire.stopFire = campfireStartFire(/** @type {HTMLCanvasElement} */ (root.querySelector('.cf-canvas')), 0.5, 0.80);

  root.querySelector('[data-cf-close]').addEventListener('click', closeCampfireApply);
  root.querySelector('[data-cf-classic]').addEventListener('click', () => { closeCampfireApply(); campfireShowClassic(true); });
  const soundBtn = root.querySelector('[data-cf-sound]');
  soundBtn.addEventListener('click', () => campfireSetSound(!campfire.stopSound));
  let soundOn = false;
  try{ soundOn = localStorage.getItem(CAMPFIRE_SOUND_KEY) === '1'; }catch(e){}
  campfireSetSound(soundOn); // (the click that opened the camp allows audio)
  root.querySelectorAll('[data-cf-class]').forEach(btn => btn.addEventListener('click', () => campfireFocusClass(btn.getAttribute('data-cf-class'))));

  // A fresh application starts with the opening; one in progress goes straight on.
  if (applyChatStepIndex === 0 && !Object.keys(applyChatAnswers).length) campfireShowOpening();
  else campfireShowStep();
  requestAnimationFrame(() => root.classList.add('cf-visible'));
}

function closeCampfireApply(){
  if (!campfire) return;
  const c = campfire;
  campfire = null;
  c.stopFire();
  if (c.stopSound) c.stopSound();
  document.removeEventListener('keydown', c.onKey);
  document.documentElement.classList.remove('cf-open');
  c.root.classList.remove('cf-visible');
  setTimeout(() => c.root.remove(), 400);
  // The chat shows the same progress.
  renderApplyChatTranscript();
  renderApplyChatCurrentStep();
}

function campfireSetSound(on){
  if (!campfire) return;
  if (on && !campfire.stopSound) campfire.stopSound = campfireStartSound();
  if (!on && campfire.stopSound){ campfire.stopSound(); campfire.stopSound = null; }
  const btn = campfire.root.querySelector('[data-cf-sound]');
  btn.textContent = on ? '🔊' : '🔇';
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.setAttribute('aria-label', on ? 'Ton aus' : 'Ton an');
  try{ localStorage.setItem(CAMPFIRE_SOUND_KEY, on ? '1' : '0'); }catch(e){}
}

/** Shows / hides the chat below the camp button. */
function campfireShowClassic(show){
  els.applyChatClassic.classList.toggle('hidden', !show);
  els.applyChatClassicToggle.textContent = show ? 'Klassische Bewerbung ausblenden' : 'Lieber klassisch bewerben (Chat)';
  if (show) els.applyChatClassic.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---- Narrator ------------------------------------------------------------------

/** Words that fade in one after another. */
function campfireWords(text, delay0){
  return escapeHtml(text).split(/(\s+)/).map((w, i) => /^\s+$/.test(w) ? w : `<span class="cf-word" style="animation-delay:${(delay0 + i * 0.035).toFixed(3)}s">${w}</span>`).join('');
}

function campfireSetMode(mode){
  campfire.mode = mode;
  campfire.root.classList.toggle('cf-dim', mode === 'narrate' || mode === 'opening' || mode === 'done' || mode === 'sent');
  campfire.root.classList.toggle('cf-picking', mode === 'pick');
  const total = APPLY_CHAT_STEPS.length;
  const prog = campfire.root.querySelector('[data-cf-progress]');
  prog.textContent = mode === 'opening' || mode === 'sent' ? '' : `Frage ${Math.min(applyChatStepIndex + 1, total)} von ${total}`;
  if (mode === 'done') prog.textContent = 'Fast geschafft';
}

function campfireShowOpening(){
  campfireSetMode('opening');
  const nar = campfire.root.querySelector('[data-cf-narrator]');
  const i = campfire.opening;
  nar.innerHTML = `<div class="cf-card cf-card-opening" data-cf-continue>
      <p class="cf-question">${campfireWords(CAMPFIRE_OPENING[i], 0.3)}</p>
      <div class="cf-actions">
        <button type="button" class="cf-btn cf-btn-ghost" data-cf-skip-intro>Intro überspringen</button>
        <button type="button" class="cf-btn" data-cf-next>${i === CAMPFIRE_OPENING.length - 1 ? 'Ans Feuer treten' : 'Weiter'}</button>
      </div>
    </div>`;
  const next = () => {
    if (!campfire) return;
    if (campfire.opening < CAMPFIRE_OPENING.length - 1){ campfire.opening++; campfireShowOpening(); }
    else campfireShowStep();
  };
  nar.querySelector('[data-cf-next]').addEventListener('click', next);
  nar.querySelector('[data-cf-skip-intro]').addEventListener('click', () => campfireShowStep());
  /** @type {HTMLElement} */ (nar.querySelector('[data-cf-next]')).focus();
}

/** The current question (or the class choice at the fire, or the end). */
function campfireShowStep(){
  if (!campfire) return;
  const pickEl = campfire.root.querySelector('[data-cf-pick]');
  pickEl.innerHTML = '';
  campfire.focus = null;
  campfireMarkFigures();
  if (applyChatStepIndex >= APPLY_CHAT_STEPS.length){ campfireShowDone(); return; }
  const step = APPLY_CHAT_STEPS[applyChatStepIndex];
  if (step.key === 'picks'){
    const value = applyChatAnswers.picks;
    campfire.picks = Array.isArray(value) ? value.map(p => ({ classId: p.classId, specs: (p.specs || []).slice() })) : [];
    campfireShowPick();
    return;
  }
  campfireSetMode('narrate');
  const nar = campfire.root.querySelector('[data-cf-narrator]');
  nar.innerHTML = `<div class="cf-card">
      <p class="cf-lead">${campfireWords(CAMPFIRE_LEADS[step.key] || '', 0.1)}</p>
      <p class="cf-question">${campfireWords(step.bot, 0.6)}</p>
      <div class="cf-input" data-cf-input></div>
      <div class="cf-error hidden" data-cf-error></div>
      <div class="cf-actions">
        ${applyChatStepIndex > 0 ? '<button type="button" class="cf-btn cf-btn-ghost" data-cf-back>← Zurück</button>' : ''}
        ${step.required ? '' : '<button type="button" class="cf-btn cf-btn-ghost" data-cf-skip>Überspringen</button>'}
        <button type="button" class="cf-btn" data-cf-next>Weiter</button>
      </div>
    </div>`;
  const input = /** @type {HTMLElement} */ (nar.querySelector('[data-cf-input]'));
  step.render(input, applyChatAnswers[step.key]);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target && /** @type {Element} */ (e.target).tagName !== 'TEXTAREA'){ e.preventDefault(); campfireNext(); }
  });
  nar.querySelector('[data-cf-next]').addEventListener('click', campfireNext);
  const back = nar.querySelector('[data-cf-back]');
  if (back) back.addEventListener('click', campfireBack);
  const skip = nar.querySelector('[data-cf-skip]');
  if (skip) skip.addEventListener('click', () => {
    const s = step.skipValue ? step.skipValue() : { value: '', summary: '—' };
    campfireAnswer(step.key, s.value, s.summary);
  });
}

function campfireAnswer(key, value, summary){
  applyChatAnswers[key] = value;
  applyChatSummaries[key] = summary;
  applyChatStepIndex++;
  campfireShowStep();
}

function campfireNext(){
  const step = APPLY_CHAT_STEPS[applyChatStepIndex];
  if (!campfire || !step) return;
  const input = /** @type {HTMLElement} */ (campfire.root.querySelector('[data-cf-input]'));
  const result = step.collect(input);
  if (!result.ok){
    const err = campfire.root.querySelector('[data-cf-error]');
    err.textContent = result.error || 'Bitte prüfe deine Eingabe.';
    err.classList.remove('hidden');
    return;
  }
  campfireAnswer(step.key, result.value, result.summary);
}

function campfireBack(){
  if (applyChatStepIndex <= 0) return;
  applyChatStepIndex--;
  campfireShowStep();
}

// ---- Class choice at the fire -------------------------------------------------------

/** Marks the figures already chosen (and the one in focus). */
function campfireMarkFigures(){
  if (!campfire) return;
  const chosen = new Set((campfire.mode === 'pick' ? campfire.picks : (applyChatAnswers.picks || [])).map(p => p.classId));
  campfire.root.querySelectorAll('[data-cf-class]').forEach(btn => {
    const id = btn.getAttribute('data-cf-class');
    btn.classList.toggle('cf-chosen', chosen.has(id));
    btn.classList.toggle('cf-focus', campfire.focus === id);
    btn.setAttribute('aria-pressed', chosen.has(id) ? 'true' : 'false');
    /** @type {HTMLButtonElement} */ (btn).tabIndex = campfire.mode === 'pick' ? 0 : -1;
  });
  campfire.root.classList.toggle('cf-has-focus', !!campfire.focus);
  campfirePanTo(campfire.focus);
}

/** On narrow screens the stage is wider than the window: swing it so the figure in focus is in view (null: back to the middle). */
function campfirePanTo(classId){
  const stage = /** @type {HTMLElement} */ (campfire.root.querySelector('.cf-stage'));
  const fig = classId ? campfireLayout().find(p => p.member.classId === classId) : null;
  const room = Math.max(0, (stage.offsetWidth - window.innerWidth) / 2);
  const shift = fig ? Math.max(-room, Math.min(room, (0.5 - fig.x) * stage.offsetWidth)) : 0;
  stage.style.transform = `translateX(calc(-50% + ${Math.round(shift)}px))`;
}

function campfireShowPick(){
  campfireSetMode('pick');
  const max = 2;
  const nar = campfire.root.querySelector('[data-cf-narrator]');
  const another = campfire.picks.length > 0;
  nar.innerHTML = `<div class="cf-banner">
      <p class="cf-lead">${campfireWords(another ? 'Eine zweite Gestalt am Feuer erhebt sich.' : CAMPFIRE_LEADS.picks, 0.1)}</p>
      <p class="cf-question">${campfireWords(another ? 'Welche weitere Klasse spielst du?' : APPLY_CHAT_STEPS[applyChatStepIndex].bot, 0.4)}</p>
    </div>`;
  const pickEl = campfire.root.querySelector('[data-cf-pick]');
  const chips = campfire.picks.map((p, i) => {
    const cls = CLASS_MAP[p.classId];
    return `<span class="cf-chip" style="--cf-class:${cls.color}"><b>${escapeHtml(cls.label)}</b> ${escapeHtml(p.specs.map(s => foreverSpecLabel(p.classId, s)).join(', '))}
      <button type="button" class="cf-chip-x" data-cf-unpick="${i}" aria-label="${escapeHtml(cls.label)} entfernen">✕</button></span>`;
  }).join('');
  const taken = new Set(campfire.picks.map(p => p.classId));
  pickEl.innerHTML = `<div class="cf-pick-bar" data-cf-pick-bar>
      <div class="cf-pick-panel" data-cf-spec-panel></div>
      <div class="cf-pick-choose">
      ${chips ? `<div class="cf-chips">${chips}</div>` : ''}
      <div class="cf-class-row" role="group" aria-label="Klasse wählen">
        ${CAMPFIRE_CAST.map(m => {
          const cls = CLASS_MAP[m.classId];
          const icon = foreverClassIconUrl(m.classId);
          return `<button type="button" class="cf-class-btn${taken.has(m.classId) ? ' cf-taken' : ''}" data-cf-class-btn="${m.classId}" style="--cf-class:${cls.color}" ${taken.has(m.classId) ? 'disabled' : ''}>
            ${icon ? `<img src="${escapeHtml(icon)}" alt="" loading="lazy" onerror="this.style.display='none'">` : ''}<span>${escapeHtml(cls.label)}</span></button>`;
        }).join('')}
      </div>
      <div class="cf-actions">
        ${applyChatStepIndex > 0 ? '<button type="button" class="cf-btn cf-btn-ghost" data-cf-back>← Zurück</button>' : ''}
        ${campfire.picks.length ? '<button type="button" class="cf-btn" data-cf-picks-done>Weiter</button>' : ''}
      </div>
      </div>
      <div class="cf-error hidden" data-cf-error></div>
    </div>`;
  pickEl.querySelectorAll('[data-cf-class-btn]').forEach(b => b.addEventListener('click', () => campfireFocusClass(b.getAttribute('data-cf-class-btn'))));
  pickEl.querySelectorAll('[data-cf-unpick]').forEach(b => b.addEventListener('click', () => {
    campfire.picks.splice(Number(b.getAttribute('data-cf-unpick')), 1);
    campfireShowPick();
  }));
  const back = pickEl.querySelector('[data-cf-back]');
  if (back) back.addEventListener('click', campfireBack);
  const done = pickEl.querySelector('[data-cf-picks-done]');
  if (done) done.addEventListener('click', campfirePicksDone);
  if (campfire.picks.length >= max) campfirePicksDone();
  campfireMarkFigures();
}

/** A figure steps forward: its specs to choose. */
function campfireFocusClass(classId){
  if (!campfire || campfire.mode !== 'pick') return;
  if (campfire.picks.some(p => p.classId === classId)) return;
  const cls = CLASS_MAP[classId];
  const member = CAMPFIRE_CAST.find(m => m.classId === classId);
  if (!cls || !member) return;
  campfire.focus = classId;
  campfireMarkFigures();
  /** @type {string[]} */
  let specs = [];
  const panel = campfire.root.querySelector('[data-cf-spec-panel]');
  const specList = foreverSpecsForClass(classId);
  campfire.root.querySelector('[data-cf-pick-bar]').classList.add('cf-focusing');
  panel.innerHTML = `<div class="cf-spec-card" style="--cf-class:${cls.color}">
      <p class="cf-spec-title"><b>${escapeHtml(cls.label)}</b> <small>${escapeHtml(member.race)}</small></p>
      <p class="cf-lead">Welche Spezialisierung(en)?</p>
      <div class="cf-specs">${specList.map(s => {
        const icon = foreverSpecIconUrl(classId, s.id);
        return `<button type="button" class="cf-spec" data-cf-spec="${s.id}" aria-pressed="false">${icon ? `<img src="${escapeHtml(icon)}" alt="" loading="lazy" onerror="this.style.display='none'">` : ''}<span>${escapeHtml(s.label)}</span></button>`;
      }).join('')}</div>
      <div class="cf-error hidden" data-cf-spec-error></div>
      <div class="cf-actions">
        <button type="button" class="cf-btn cf-btn-ghost" data-cf-unfocus>Andere Klasse</button>
        <button type="button" class="cf-btn" data-cf-take>${escapeHtml(cls.label)} wählen</button>
      </div>
    </div>`;
  panel.querySelectorAll('[data-cf-spec]').forEach(b => b.addEventListener('click', () => {
    const id = b.getAttribute('data-cf-spec');
    specs = specs.includes(id) ? specs.filter(x => x !== id) : [...specs, id];
    b.setAttribute('aria-pressed', specs.includes(id) ? 'true' : 'false');
  }));
  panel.querySelector('[data-cf-unfocus]').addEventListener('click', () => {
    campfire.focus = null;
    panel.innerHTML = '';
    campfire.root.querySelector('[data-cf-pick-bar]').classList.remove('cf-focusing');
    campfireMarkFigures();
  });
  panel.querySelector('[data-cf-take]').addEventListener('click', () => {
    if (!specs.length){
      const err = panel.querySelector('[data-cf-spec-error]');
      err.textContent = 'Wähle mindestens eine Spezialisierung.';
      err.classList.remove('hidden');
      return;
    }
    // Keep the specs in the list's order.
    campfire.picks.push({ classId, specs: specList.map(s => s.id).filter(id => specs.includes(id)) });
    campfire.focus = null;
    campfireAskAnother();
  });
  /** @type {HTMLElement} */ (panel.querySelector('[data-cf-spec]') || panel).focus();
}

/** "Spielst du noch eine weitere Klasse?" */
function campfireAskAnother(){
  if (campfire.picks.length >= 2){ campfirePicksDone(); return; }
  campfireSetMode('narrate');
  campfireMarkFigures();
  campfire.root.querySelector('[data-cf-pick]').innerHTML = '';
  const first = campfire.picks[0];
  const nar = campfire.root.querySelector('[data-cf-narrator]');
  nar.innerHTML = `<div class="cf-card">
      <p class="cf-lead">${campfireWords(`Ein ${CLASS_MAP[first.classId].label} also. Die Gestalten am Feuer nicken anerkennend.`, 0.1)}</p>
      <p class="cf-question">${campfireWords('Spielst du noch eine weitere Klasse?', 0.6)}</p>
      <div class="cf-actions">
        <button type="button" class="cf-btn cf-btn-ghost" data-cf-more>Ja, noch eine</button>
        <button type="button" class="cf-btn" data-cf-nomore>Nein, das ist alles</button>
      </div>
    </div>`;
  nar.querySelector('[data-cf-more]').addEventListener('click', campfireShowPick);
  nar.querySelector('[data-cf-nomore]').addEventListener('click', campfirePicksDone);
  /** @type {HTMLElement} */ (nar.querySelector('[data-cf-nomore]')).focus();
}

function campfirePicksDone(){
  const picks = campfire.picks.filter(p => CLASS_MAP[p.classId] && p.specs.length).slice(0, 2);
  if (!picks.length) return;
  const summary = picks.map(p => `${CLASS_MAP[p.classId].label} (${p.specs.map(s => foreverSpecLabel(p.classId, s)).join(', ')})`).join(' · ');
  // Later answers that depend on the classes (character names, professions) are asked again when the classes changed.
  const before = JSON.stringify((applyChatAnswers.picks || []).map(p => p.classId));
  if (before !== JSON.stringify(picks.map(p => p.classId))){
    for (const k of ['characters', 'charProfessions']){ delete applyChatAnswers[k]; delete applyChatSummaries[k]; }
  }
  campfireAnswer('picks', picks, summary);
}

// ---- The end -----------------------------------------------------------------------

function campfireShowDone(){
  campfireSetMode('done');
  const nar = campfire.root.querySelector('[data-cf-narrator]');
  const rows = APPLY_CHAT_STEPS.map((s, i) => `<button type="button" class="cf-summary-row" data-cf-edit="${i}" title="Antwort ändern">
      <span class="cf-summary-q">${escapeHtml(s.bot)}</span><span class="cf-summary-a">${escapeHtml(applyChatSummaries[s.key] != null ? String(applyChatSummaries[s.key]) : '—')} <span aria-hidden="true">✎</span></span></button>`).join('');
  nar.innerHTML = `<div class="cf-card cf-card-wide">
      <p class="cf-lead">${campfireWords('Die Flammen sind niedriger geworden. Die Horde hat zugehört.', 0.1)}</p>
      <p class="cf-question">${campfireWords('Soll deine Geschichte zu den Offizieren getragen werden?', 0.5)}</p>
      <div class="cf-summary">${rows}</div>
      <div class="cf-error hidden" data-cf-error></div>
      <div class="cf-actions">
        <button type="button" class="cf-btn cf-btn-ghost" data-cf-back>← Zurück</button>
        <button type="button" class="cf-btn cf-btn-big" data-cf-send>Bewerbung absenden</button>
      </div>
    </div>`;
  nar.querySelectorAll('[data-cf-edit]').forEach(b => b.addEventListener('click', () => {
    applyChatStepIndex = Number(b.getAttribute('data-cf-edit'));
    campfireShowStep();
  }));
  nar.querySelector('[data-cf-back]').addEventListener('click', campfireBack);
  const send = /** @type {HTMLButtonElement} */ (nar.querySelector('[data-cf-send]'));
  send.addEventListener('click', async () => {
    send.disabled = true;
    send.textContent = 'Wird gesendet…';
    const ok = await submitApplication();
    if (!campfire) return;
    if (ok){ campfireShowSent(); return; }
    send.disabled = false;
    send.textContent = 'Bewerbung absenden';
    const err = nar.querySelector('[data-cf-error]');
    err.textContent = 'Konnte nicht gesendet werden — bitte später erneut versuchen.';
    err.classList.remove('hidden');
  });
}

function campfireShowSent(){
  campfireSetMode('sent');
  const nar = campfire.root.querySelector('[data-cf-narrator]');
  nar.innerHTML = `<div class="cf-card">
      <p class="cf-question">${campfireWords('Deine Worte steigen mit dem Rauch in den Nachthimmel.', 0.2)}</p>
      <p class="cf-lead">${campfireWords('Die Offiziere haben deine Bewerbung erhalten und melden sich bei dir auf Discord. Lok\'tar ogar!', 1.2)}</p>
      <div class="cf-actions"><button type="button" class="cf-btn" data-cf-close-end>Zurück zur Seite</button></div>
    </div>`;
  nar.querySelector('[data-cf-close-end]').addEventListener('click', closeCampfireApply);
}

els.campfireStartBtn.addEventListener('click', openCampfireApply);
els.applyChatClassicToggle.addEventListener('click', () => campfireShowClassic(els.applyChatClassic.classList.contains('hidden')));
