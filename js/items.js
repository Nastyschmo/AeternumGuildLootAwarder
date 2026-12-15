// WoW Forever item data for the hover tooltips (js/item-tooltip.js) and
// item chips (Levelguide rewards, Klassen patch posts): loads the
// generated data/forever/items.json once, plus the small render helpers.
//
// Left over from the BiS-Planer, which moved to the raid tool on
// nasty-gaming.com along with Raids, Loot, Boss-Guides, Berufe and Meine
// Charaktere — the names keep their old "bis" prefix.

// Site class id -> ChrClasses id (AllowableClass bits in items.json).
const BIS_CHR_CLASS_ID = { warrior: 1, paladin: 2, hunter: 3, rogue: 4, priest: 5, shaman: 7, mage: 8, warlock: 9, druid: 11 };

/** Paper-doll order of the slots (set pieces in the tooltip). @type {{ key: string, label: string, inv: number[] }[]} */
const BIS_SLOTS = [
  { key: 'head', label: 'Kopf', inv: [1] },
  { key: 'neck', label: 'Hals', inv: [2] },
  { key: 'shoulder', label: 'Schultern', inv: [3] },
  { key: 'back', label: 'Rücken', inv: [16] },
  { key: 'chest', label: 'Brust', inv: [5, 20] },
  { key: 'wrist', label: 'Handgelenke', inv: [9] },
  { key: 'hands', label: 'Hände', inv: [10] },
  { key: 'waist', label: 'Taille', inv: [6] },
  { key: 'legs', label: 'Beine', inv: [7] },
  { key: 'feet', label: 'Füße', inv: [8] },
  { key: 'finger1', label: 'Finger 1', inv: [11] },
  { key: 'finger2', label: 'Finger 2', inv: [11] },
  { key: 'trinket1', label: 'Schmuck 1', inv: [12] },
  { key: 'trinket2', label: 'Schmuck 2', inv: [12] },
  { key: 'mainhand', label: 'Waffenhand', inv: [13, 17, 21] },
  { key: 'offhand', label: 'Schildhand', inv: [13, 14, 22, 23] },
  { key: 'ranged', label: 'Distanz / Relikt', inv: [15, 25, 26, 28] }
];

const BIS_QUALITY_KEYS = ['POOR', 'COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY'];
// Item stat ids -> German label (stat ids from the client; 31/32 are the
// unified hit/crit ratings Forever uses for melee, ranged and spells).
const BIS_STAT_LABELS = {
  0: 'Mana', 1: 'Gesundheit', 3: 'Beweglichkeit', 4: 'Stärke', 5: 'Intelligenz', 6: 'Willenskraft', 7: 'Ausdauer',
  12: 'Verteidigungswertung', 13: 'Ausweichwertung', 14: 'Parierwertung', 15: 'Blockwertung',
  31: 'Trefferwertung', 32: 'Kritische Trefferwertung', 36: 'Tempowertung', 37: 'Waffenkundewertung',
  38: 'Angriffskraft', 39: 'Distanzangriffskraft', 41: 'Heilung', 42: 'Zauberschaden', 43: 'Mana alle 5 Sek.',
  45: 'Zaubermacht', 46: 'Gesundheit alle 5 Sek.', 47: 'Zauberdurchschlag', 48: 'Blockwert', 50: 'Rüstung',
  51: 'Feuerwiderstand', 52: 'Frostwiderstand', 53: 'Heiligwiderstand', 54: 'Schattenwiderstand',
  55: 'Naturwiderstand', 56: 'Arkanwiderstand'
};
const BIS_ARMOR_TYPES = { 1: 'Stoff', 2: 'Leder', 3: 'Kette', 4: 'Platte', 6: 'Schild', 7: 'Buchband', 8: 'Götze', 9: 'Totem' };
const BIS_FACTION_LABEL = { A: 'Allianz', H: 'Horde' };
/** SkillLine id -> German profession name (fallback: the client's English name in items.json). */
const BIS_PROFESSION_LABELS = {
  164: 'Schmiedekunst', 165: 'Lederverarbeitung', 197: 'Schneiderei', 202: 'Ingenieurskunst',
  333: 'Verzauberkunst', 171: 'Alchemie', 755: 'Juwelierskunst', 186: 'Bergbau',
  182: 'Kräuterkunde', 393: 'Kürschnerei', 185: 'Kochkunst', 129: 'Erste Hilfe'
};

/** @type {Promise<ForeverItemsFile> | null} */
let bisDataPromise = null;
/** @type {{ items: ForeverItemsFile, byId: Map<number, ForeverItem> } | null} */
let bisData = null;

function bisLoadData(){
  if (!bisDataPromise){
    bisDataPromise = fetch('data/forever/items.json')
      .then(r => { if (!r.ok) throw new Error('items ' + r.status); return r.json(); })
      .then(items => {
        bisData = { items, byId: new Map(items.items.map(i => [i.id, i])) };
        return items;
      });
    bisDataPromise.catch(() => { bisDataPromise = null; });
  }
  return bisDataPromise;
}

/** @param {ForeverItem} item */
function bisQualityColor(item){
  return ITEM_QUALITY_COLORS[BIS_QUALITY_KEYS[item.q] || 'COMMON'];
}
/** @param {ForeverItem | undefined} item @param {number} [size] */
function bisIconHtml(item, size){
  const px = size || 36;
  if (!item) return `<span class="bis-icon bis-icon-empty" style="width:${px}px;height:${px}px"></span>`;
  const url = talentIconUrl(item.ic || 'inv_misc_questionmark', px > 40 ? 'large' : 'medium');
  return `<img class="bis-icon wow-icon-frame" style="width:${px}px;height:${px}px;border-color:${bisQualityColor(item)}" src="${escapeHtml(url)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`;
}
/** Item chip with tooltip (icon once the data is loaded). @param {number} itemId @param {string} [fallback] */
function lootItemHtml(itemId, fallback){
  const it = bisData && bisData.byId.get(itemId);
  return `<span class="loot-item" data-item-id="${itemId}">${it ? bisIconHtml(it, 20) : ''}<span style="color:${it ? bisQualityColor(it) : 'var(--text)'}">${escapeHtml(it ? it.n : (fallback || `Item #${itemId}`))}</span></span>`;
}

/** @param {number} p */
function bisProfessionName(p){
  return BIS_PROFESSION_LABELS[p] || (bisData && bisData.items.professions && bisData.items.professions[p]) || `Beruf ${p}`;
}
/** Craft line: skill, BoP / BoE and where the recipe comes from. @param {ForeverItem} item */
function bisCraftLine(item){
  const c = item.src && item.src.craft;
  if (!c) return '';
  const who = item.b === 1 ? 'nur selbst herstellbar (BoP)' : 'BoE — auch von Handwerkern / im Auktionshaus';
  let recipe = 'Rezept beim Lehrer';
  if (c.rec){
    const rs = c.rec.src ? bisSourceLines(/** @type {ForeverItem} */ ({ src: c.rec.src })) : [];
    recipe = `Rezept: ${c.rec.n}${c.rec.b === 1 ? ' (BoP)' : ''}${rs.length ? ' — ' + rs.join('; ') : ''}`;
  }
  return `Herstellung: ${bisProfessionName(c.p)} ${c.e ? 'ca. ' : ''}${c.r}, ${who}. ${recipe}`;
}
/** "Material: 12× Arcanite Bar, 2× …" or ''. @param {ForeverCraft} c */
function bisMaterialsLine(c){
  if (!c || !c.m || !c.m.length) return '';
  const names = (bisData && bisData.items.reagents) || {};
  return 'Material: ' + c.m.map(([id, n]) => `${n}× ${names[id] || 'Item ' + id}`).join(', ');
}
/** Short German description of where an item comes from. @param {ForeverItem} item */
function bisSourceLines(item){
  const s = item.src;
  if (!s) return [];
  const npc = n => n.z ? `${n.n} (${n.z})` : n.n;
  const out = [];
  if (s.craft && item.id){ // item.id: not for a recipe's own sources
    out.push(bisCraftLine(item));
    const mats = bisMaterialsLine(s.craft);
    if (mats) out.push(mats);
  }
  if (s.drops && s.drops.length) out.push('Drop: ' + s.drops.map(npc).join(', '));
  if (s.dropCount) out.push(`Weltdrop / Trash (${s.dropCount} Gegner)`);
  if (s.quests && s.quests.length) out.push('Quest: ' + s.quests.map(q => q.l ? `${q.n} (Stufe ${q.l})` : q.n).join(', '));
  if (s.vendors && s.vendors.length) out.push('Händler: ' + s.vendors.map(npc).join(', '));
  if (s.objects && s.objects.length) out.push('Objekt: ' + s.objects.join(', '));
  if (s.containers && s.containers.length) out.push('Enthalten in: ' + s.containers.join(', '));
  return out;
}

/**
 * Styled replacement for confirm(): a small modal with any buttons.
 * Resolves with the clicked button's id, or 'cancel' on Escape / backdrop.
 * @param {string} title @param {string} text
 * @param {{ id: string, label: string, primary?: boolean }[]} buttons
 * @returns {Promise<string>}
 */
function bisDialog(title, text, buttons){
  return new Promise((resolve) => {
    els.bisDialogTitle.textContent = title;
    els.bisDialogText.textContent = text;
    els.bisDialogActions.innerHTML = buttons.map(b =>
      `<button type="button" class="btn btn-sm ${b.primary ? 'btn-teal' : 'btn-ghost'}" data-bis-dialog="${escapeHtml(b.id)}">${escapeHtml(b.label)}</button>`).join('');
    const close = (answer) => {
      els.bisDialog.classList.add('hidden');
      els.bisDialog.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey, true);
      resolve(answer);
    };
    const onBackdrop = (e) => { if (e.target === els.bisDialog) close('cancel'); };
    const onKey = (e) => { if (e.key === 'Escape'){ e.stopPropagation(); close('cancel'); } };
    els.bisDialogActions.querySelectorAll('[data-bis-dialog]').forEach(btn =>
      btn.addEventListener('click', () => close(btn.getAttribute('data-bis-dialog'))));
    els.bisDialog.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey, true);
    els.bisDialog.classList.remove('hidden');
    const first = /** @type {HTMLButtonElement | null} */ (els.bisDialogActions.querySelector('button'));
    if (first) first.focus();
  });
}
