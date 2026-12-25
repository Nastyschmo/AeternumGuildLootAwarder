# rude Guild Page — Project Tracker

Status, open tasks, known issues and the work log (most recent first).
Rules of collaboration: `CLAUDE.md`.

## Known issues

- Class base stats (`data/forever/class-stats.json`) are frozen at build
  1.60.1.70450: their source (Wowhead gear-planner snapshot in
  github.com/ElliotWood/Forever) disappeared (HTTP 404, repo gone). The daily
  data workflow keeps the previous file; a new source is open.
- The spellbook / tooltip snapshot (`data/talentsforever.js`) is hand-kept and
  not refreshed by the daily workflow (only the talent trees are). Game
  patches that rename abilities need a manual edit there (done for
  Salvation, build 1.60.1.70425).

## Work log (most recent first)

- **2026-12-20** — Weekly how-to-play review for build 1.60.2.71567 (#110):
  Bastion (Physical damage only), Spearing Strike (15 Rage, absorb targets),
  Infusion of Light (15 sec window), Soul Warding (60 % cheaper), Power
  Infusion (also the priest). Baseline rewritten, strict check clean.
- **2026-12-15** — Cleanup: features that moved to the raid tool on
  nasty-gaming.com are gone from this site — pages Raids, Boss-Guides, Loot,
  Berufe, Meine Charaktere and BiS-Planer with their code (bis-*.js,
  raids.js, raid-comp/tactics/externals/reserves.js, boss-guides.js,
  loot*.js, professions.js, mychar-page.js; ~6,000 lines of JS, ~670 of
  CSS). Old links (`#raids`, `#bis` …) open the Raid-Tool page; its nav
  entry is now just "Raid-Tool". What other pages still needed moved:
  item data + tooltips helpers to the new `js/items.js` (Levelguide,
  Klassen), the screenshot helpers into `js/support.js`. Home dashboard for members: raid days of
  the week with "Zum Raid-Tool", votes, announcement, shortcuts; officer
  "Zu tun" keeps applications and reports. How-to-play links to the
  Raid-Tool instead of the BiS-Planer (recommended sets / talent preview
  removed). `bossGuides` and `bisRecommended` left `SYNCED_KEYS`; the
  WarcraftLogs character lookup and the test-mode raid / loot / BiS seed
  data are removed. The Kader-Übersicht on the Bewerbung page
  (`js/roster-overview.js`) is gone too (its levels / mains came from Meine
  Charaktere, so they no longer change; the roster lives in the raid tool);
  guests' "Wer wir sind" shows only the member count. Firebase data stays
  untouched. Rules-Update nötig:
  nein (the old rules can stay until the data is deleted). Follow-up: the
  daily data workflow still builds the Dungeon Journal (journal.mjs) that
  only the Boss-Guides used.

- **2026-12-13** — Weekly how-to-play review for build 1.60.1.71346 (#104)
  and the Dec 7 class tuning: Righteous Fury +80 % threat, Improved
  Righteous Fury 12 %, Lone Wolf 15 %, Boot Knife (finisher -10 energy),
  Dual Wield Specialization (rogue) +100 %, Call of Thunder halves the
  mana cost. Baseline rewritten, strict check clean.

- **2026-12-11** — Application as a game intro: "Am Lagerfeuer bewerben"
  (`js/campfire-scene.js` drawing, `js/campfire-apply.js` flow). Full-screen
  night camp: the nine classes stand in a half circle around an animated fire
  (canvas flames + embers), each as its strongest Horde race, genders mixed
  (Orc warrior, Forsaken rogue, Troll hunter, Troll mage, Tauren druid,
  Forsaken priest, Orc shaman, Orc warlock, Tauren paladin). Figures are
  original vector silhouettes lit by the fire with a rim in the class color;
  own artwork can replace one via `art` in `CAMPFIRE_CAST` (transparent
  PNG/WebP under `assets/campfire/`). A narrator asks the chat application's
  questions in the middle while the camp stays greyed out behind; for the
  class question the camp lights up, a figure is clicked (or picked from the
  class bar), steps forward, its specs are chosen, then "Spielst du noch eine
  weitere Klasse?" (max. 2, as before). End: all answers with edit links,
  submit. Optional fire sound (Web Audio, synthesized, off by default,
  remembered per browser). Reuses `APPLY_CHAT_STEPS` render()/collect() and
  the chat's progress variables — same answers in both views; the chat stays
  as "Lieber klassisch bewerben". `submitApplication()` now returns whether
  it was saved. Phones: the stage is cropped at the sides and swings to the
  figure in focus. Rules-Update nötig: nein. Next: the same on
  nasty-gaming.com (per guild, races by the guild's faction).

- **2026-12-06** — Own domain **rude-forever.de** (user bought it; replaces
  the github.io address with the old guild name). Code: Worker `SITE_URL`
  (links in Discord messages) and `DEFAULT_ALLOWED_ORIGINS` (+ the domain and
  `www.`; github.io stays for the switch-over), CLAUDE.md, README § 7a (DNS,
  GitHub custom domain, Discord redirect, Worker, Firebase, embed). No
  `CNAME` file committed on purpose: GitHub writes it when the custom domain
  is saved in the settings — committing it before the DNS works would
  redirect visitors to a domain that doesn't answer yet. nasty-gaming:
  `EMBED_HOSTS` gets the domain (its own PR). Steps for the user in the PR.
  Rules-Update nötig: nein.

- **2026-12-06** — Weekly how-to-play review for build 1.60.1.71309 (#100):
  Oath of Light lasts 60 min, Eclipse also gives Wrath +20 % crit,
  Strider Kick shares its cooldown with Aimed Shot / Multi-Shot (Dec 4
  hotfix). Baseline rewritten, strict check clean.
- **2026-12-04** — Raid-Tool page (`js/raidtool.js`): smoother embed. The
  frame doesn't scroll itself any more (`scrolling="no"`, and nasty-gaming
  stops its 100vh minimum inside the frame — a frame that could scroll 1px
  caught the wheel, so the page sometimes didn't move); its height follows
  the content and shrinks again. This page now tells the frame which part
  of it is visible (`ng-embed-viewport`, on scroll / resize / height change,
  to nasty-gaming's origin only) so dialogs and notices appear on screen,
  and scrolls back to the frame's top when the raid tool changes page while
  scrolled past it (`ng-embed-nav`, below the top bar). Needs
  nasty-gaming PR #108. Rules-Update nötig: nein. Checked with Playwright
  (Testmodus + local nasty build): wheel over the frame scrolls the page,
  frame 446 → 2946 → 446 px, a page change brings the frame's top back.

- **2026-12-02** — New page **"Raid-Tool (neu)"** (Raid & Loot): the raid tool
  of nasty-gaming.com embedded for the guild rude only (user's decision: use
  nasty's tool — Supabase, its own Discord login — instead of porting it to
  this site's Firebase; the old Raids / Loot pages stay until the guild has
  switched). `js/raidtool.js` (loaded before `app.js`) builds an iframe of
  `https://nasty-gaming.com/raid?embed=rude&lang=de&host=<this page>` once
  and sizes it from the frame's `ng-embed-height` messages (origin-checked).
  Logins (Discord, Battle.net) leave the page and come back with the result
  after `#` (`#ng_at` / `#ng_rt` / `#ng_bnet`); the script takes it at load
  time — before app.js reads the `#` as the page id — and hands it to the
  frame, opening `#raidtool`. The preview embeds nasty-gaming's preview,
  localhost:8080 a local nasty-gaming (localhost:4173). Access: only members
  with a Battle.net character in the in-game guild (nasty-gaming PR #104:
  guild setting "Nur Mitglieder mit Charakter in der Ingame-Gilde",
  enforced in its database). No Firebase paths, no rules or Worker change.
  Checked with Playwright (Testmodus): frame on the guild page, height
  follows, a Battle.net hand-over opens the page with the frame on
  "Meine Charaktere". Needs nasty-gaming #104 merged (until then the frame
  shows nasty's normal raid tool page).

- **2026-11-29** — Kader-Übersicht for recruiting: new card on the
  Bewerbung page (guild members and up, `js/roster-overview.js`) with the
  characters at level 60 per class / spec / role, players with a 60,
  characters at 55–59 and who is missing a level or class; filter all
  characters vs. Main (Raider). New optional field **Stufe**
  (`Character.level`) on Meine Charaktere — entered by hand, since the
  Armory lookup doesn't cover the Forever realms. Test mode seed has levels.
  Stored in the member's own `characterProfiles/<uid>`: no rules change.
- **2026-11-18** — How-to-play checked against the live hotfixes (Nov 5–17)
  and build 70959: Enhancement (Stormstrike 100 %, Mental Dexterity 100 %,
  Maelstrom by weapon speed, Windfury / Flametongue Weapon stack with their
  totems), Affliction (Wrack is a 6 sec channel that speeds up Corruption /
  Siphon Life / Bane of Agony, −30 % own damage, no Soul Siphon bonus),
  Resto Druid (Wild Growth heals ×2, Nature's Swiftness). Baseline
  rewritten (`check.mjs --baseline`, strict check clean). Level checklist:
  "no XP for being carried" (Nov 13 dungeon rule), "quests give gold from
  48", sleeping bag hotfix, raids open Dec 9. The Klassen-Deep-Dives
  update history (officer entries in Firebase) isn't touched.
- **2026-11-15** — Catch-up of the stalled data updates: the daily data PRs
  (#75 … #86) all waited for a guide review (strict how-to-play check), so
  `main` stayed on build 1.60.1.70755. This brings in the weekly review of
  #79 (build 70862: Raging Blows removed, Gore Drinker / Reckless Swings)
  plus the data of build 1.60.1.70938 (from #86) and its two guide-relevant
  changes (Soul Siphon only counts Corruption, Siphon Life and Bane of
  Agony; Swiftmend text). Baseline rewritten for 70938; #75–#86 and #79 are
  superseded.

- **2026-11-03** — Levelguide: new tab "Nicht vergessen" — what is easy
  to miss while leveling in Forever (free starting-zone bag, The Great
  Outdoors / campfire, camp objects, Cozy Sleeping Bag chain with the Horde
  start, hidden item quests, library books, Coldflame Saber, gold for
  training and the mount …), sorted by level passages. "Mein Level" marks
  the passage (opening the tab jumps there), ticks in localStorage
  (`rude-levelguide-checklist`), Horde and neutral entries only. Data
  `data/levelchecklist.js` (same content as nasty-gaming's /checklist,
  community guides, mostly beta state); works without the quest data.

- **2026-11-03** — How to play updated for Blizzard's development notes of
  Nov 2 (same as nasty-gaming): Rogue rework (Shank, Poised, Death Mark;
  Thousand Cuts / Cutthroat removed), Shaman (Lava Burst removed, Call of
  Thunder, Lightning Mastery, Stormstrike, Riptide), Warrior (Flurry,
  Defensive Stance, Improved Whirlwind), Paladin (Unsealed Wrath, Vengeance,
  Swift Judgement, Oath of Light, Righteous Fury threat; Voice of Truth
  removed), Priest (Binding Heal removed), Hunter, Druid, Mage, Warlock
  numbers. Baseline rewritten for build 1.60.1.70753 after the review.
  The data workflow no longer merges a data update blindly: it runs
  `check.mjs --strict` first and leaves the pull request open with a comment
  when a talent the guide names was added or removed (data PR #70 had been
  merged while the type-check workflow — which bot PRs don't trigger — would
  have failed).

- **2026-11-02** — Forever data: the importer read only the beta product
  (wow_classic_beta), which stopped at 1.60.1.70532 when the beta closed;
  the released game's builds (70630 … 70707) are under wago.tools' `wowf`
  product. `scripts/forever-data/update.mjs` now takes the highest 1.60
  build of both (same fix as nasty-gaming). How-to-play texts updated for
  the launch build and the Oct 28 / Oct 30 hotfixes (Druid: Berserk gone,
  Lacerate talent, Primal Bite capstone, Wild Growth cast time, Bloom;
  Paladin: Unsealed Wrath, Shieldsworn, Vengeance needs Seal of Command;
  Priest: Binding Heal trainer spell; Mage: Ice Lance cooldown, Missile
  Barrage row 2, Precision). Raid tactics: Salvation and Blessing of Light
  removed (gone since the Oct 30 hotfix). BiS talent stats: Mage Precision.
  Known gap: server hotfixes (Paladin / Druid / Priest talent reworks of
  Oct 30) are in no client build, so the live talent data still shows the
  beta state for them.

- **2026-10-18** — Updates in step with nasty-gaming: the data workflow
  also writes `data/forever/spells.json` (class abilities + racials, English;
  `scripts/forever-data/spells.mjs`, same as nasty), `changelog.mjs` (now the
  same as nasty's, rude paths) records ability changes (new / removed / text /
  learn level). The 15/16 Oct build's 21 ability changes (raid-wide totems and
  Battle Shout, Moonkin Aura, Salvation, Frost Blast, Shred …) were merged once
  from nasty's changelog (`--merge-abilities`, German texts dropped). Klassen
  page: "Fähigkeiten" in the automatic Patch-Updates (per class with text
  diff and learn level; Allgemein lists the classes). The 15 Oct Blizzard notes
  themselves are officer posts here (Firebase) — text handed to the user to
  paste.
- **2026-10-18** — Forever overview: characters per role (Tank / Healer /
  Damage) next to the legend, following the Alle / First / Second filter.
- **2026-10-18** — Forever-Abstimmung, Gilden-Übersicht (Klassen &
  Spezialisierungen gesamt): filter Alle / First Char / Second Char (picks[0]
  / picks[1]) — bars, class totals and the "who voted" lists follow it — and
  the number of characters next to the number of members.
- **2026-10-18** — Caught up with the WoW Forever class patch (build
  1.60.1.70425) and the broken data workflow:
  - `scripts/forever-data/update.mjs`: keeps the previous `class-stats.json`
    when the class base-stats source can't be fetched (it 404s now) instead
    of failing the whole update.
  - Talent Builder: saved builds (localStorage) drop talents the trees no
    longer have (Malediction, Shadow Affinity, Improved Fade, Wake of Fire,
    Improved Fire Nova, Call of Thunder) and clamp ranks to the new max
    (e.g. Fire Power 5 → 3). BiS sets already did this (`bisNormalizeTalents`).
  - How to play: already updated for the patch by PR #63 (kept as merged).
  - Raid tactics: Blessing of Salvation is gone — new assignment "Salvation"
    (per player); spellbook snapshot: Salvation / Mass Salvation.
  - Updates page: the word diff marks whole runs of removed / added words
    (removed words no longer run together).
  - No new Firebase data paths (no rules update); no worker deploy.
