import { attachCameraInput } from '../3d-flocking/camera-input.mjs';
import { STEP } from '../3d-flocking/swarm.mjs';
import { BattleScene } from './scene.mjs';
import { Armada, COST, ORDER_NAMES, resumeBattle } from './armada.mjs';
import {
  STARTERS,
  SECTORS,
  ROLES,
  CRAFT,
  HULLS,
  PERKS,
  RESEARCH,
  OPPOSITION,
  counts,
  total,
  callsign,
  price,
  newProfile,
  improve,
  begin,
  plan,
  skirmishPlan,
  bank,
  choose,
  launch,
  routes,
  fleetAfter,
} from './expedition.mjs';
import { icon, portraits, paintPort } from './art.mjs';

const $ = (id) => document.getElementById(id);
const field = $('field'),
  scene = new BattleScene(field),
  page = $('page'),
  popup = $('popup');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const STORE = 'crosswake.expedition.1';
const roll = () => crypto.getRandomValues(new Uint32Array(1))[0];
const clock = (seconds) =>
  Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
let profile = newProfile(),
  run = null;
let selected = 'carrier',
  sandbox = false,
  freeSize = 144,
  freePlan = null;
let battle = null,
  playing = false,
  ending = null,
  dirty = false,
  skip = false,
  previous = null,
  debt = 0,
  live = false,
  trails = true;
let messageTimer,
  loaded = true;
try {
  const data = JSON.parse(localStorage.getItem(STORE));
  if (data?.profile?.levels) {
    profile = data.profile;
    if (data.run && STARTERS.includes(data.run.kind)) {
      run = data.run;
      selected = run.kind;
    }
  }
} catch {
  loaded = false;
}
function save() {
  if (live && battle && !sandbox && run?.phase === 'battle') {
    run.tick = battle.ticks;
    // Preserve the starting fleet for replay and show the current fleet on the hangar screen.
    run.checkpoint = { hp: Math.ceil(battle.caps[0].hull), wings: fleetAfter(battle) };
  }
  try {
    localStorage.setItem(STORE, JSON.stringify({ profile, run }));
    loaded = true;
  } catch {
    loaded = false;
  }
  $('storage').hidden = loaded;
}
$('storage').hidden = loaded;
window.addEventListener('pagehide', () => {
  if (live && !sandbox) save();
});
window.addEventListener('visibilitychange', () => {
  previous = null;
  debt = 0;
  if (document.hidden && live && !sandbox) save();
});
const html = (id, s) => ($(id).innerHTML = s);
const disabled = (b) => (b ? ' disabled' : '');
const amount = (n) => '<span class="gold">' + icon('alloy') + n + '</span>';
const badge = (k) => '<span class="badge">' + icon(k) + '</span>';
const thumb = (kind, enemy = false) =>
  '<canvas aria-hidden="true" data-ship="' + kind + '" ' + (enemy ? 'data-enemy' : '') + '></canvas>';
const title = (kicker, name) => '<div class="eyebrow">' + kicker + '</div><h1>' + name + '</h1>';
const btn = (a, text, cls = '', extra = '') =>
  '<button class="' + cls + '" data-action="' + a + '" ' + extra + '>' + text + '</button>';
const stat = (name, value) =>
  '<div class="stat"><strong>' + value + '</strong><small>' + name + '</small></div>';
const makeup = (numbers, full = true) =>
  '<div class="mix">' +
  ROLES.map(
    (t, i) =>
      '<span title="' +
      CRAFT[t].description +
      '">' +
      icon(t) +
      '<b>' +
      numbers[i] +
      '</b>' +
      (full ? ' ' + CRAFT[t].name + 's' : '') +
      '</span>',
  ).join('') +
  '</div>';
function nav(menu = false) {
  $('details').title = menu ? 'Shipyard' : 'Fleet';
  $('details').setAttribute('aria-label', menu ? 'Shipyard · ' + profile.alloy + ' alloy' : 'Fleet');
  $('details').dataset.mode = menu ? 'yard' : 'fleet';
  html(
    'details',
    menu
      ? icon('yard') + '<span>Shipyard</span>' + amount(profile.alloy)
      : icon('fleet') + '<span>Fleet</span>',
  );
  html(
    'tabs',
    menu
      ? ['Expedition', 'Skirmish']
          .map((s, i) => btn('mode-' + i, s, 'tab', 'aria-pressed="' + (!!i === sandbox) + '"'))
          .join('')
      : '<span class="sector-label">' +
          (sandbox ? 'Skirmish' : 'Sector ' + (run.sector + 1) + ' / 5') +
          '</span>' +
          btn(
            'leave',
            icon('exit') + '<span>' + (sandbox ? 'Exit' : 'Save & exit') + '</span>',
            'exit',
            'aria-label="' + (sandbox ? 'Exit' : 'Save & exit') + '"',
          ),
  );
}
function port(markup, menu = false) {
  live = playing = skip = false;
  document.querySelector('header').inert = false;
  previous = null;
  $('combat').hidden = true;
  $('port').hidden = false;
  nav(menu);
  page.innerHTML = markup;
  $('port').scrollTop = 0;
  portraits(page);
  if (!$('sky').width || $('sky').width === 300) paintPort($('sky'), scene.sky);
}
new ResizeObserver(() => paintPort($('sky'), scene.sky)).observe($('port'));
function hangar() {
  battle = null;
  const pending = !sandbox && !!run;
  if (pending) selected = run.kind;
  const ship = HULLS[selected];
  const timeLeft = run?.phase === 'defeat' || run?.phase === 'victory';
  const roster = pending
    ? (run.checkpoint ?? run).wings
    : sandbox
      ? skirmishPlan(1, freeSize, selected).sides[0].wings
      : null;
  const nums = roster ? counts(roster) : ship.mix.map((n) => n * 6);
  const hp = pending
    ? (run.checkpoint ?? run).hp
    : sandbox
      ? skirmishPlan(1, freeSize, selected).sides[0].hp
      : ship.hp + profile.levels.plating * 12;
  const switcher = STARTERS.map((kind, i) => {
    const item = HULLS[kind],
      locked = !sandbox && profile.clears < item.unlock;
    return btn(
      'select-' + kind,
      thumb(kind) +
        '<span><b>' +
        item.name +
        '</b><small>' +
        (locked ? icon('lock') + profile.clears + ' / ' + item.unlock + ' sectors' : item.title) +
        '</small></span>',
      'ship-card ' + (locked ? 'locked' : ''),
      'aria-pressed="' + (kind === selected) + '"' + disabled(locked || (pending && selected !== kind)),
    );
  }).join('');
  const briefing = sandbox
    ? '<div class="size"><label for="free-size">Fighters per side</label><select id="free-size">' +
      [18, 72, 144, 288]
        .map((n) => '<option ' + (freeSize === n ? 'selected' : '') + '>' + n + '</option>')
        .join('') +
      '</select></div>'
    : '<p class="intro">' +
      (pending
        ? 'Sector ' +
          (run.sector + 1) +
          ' of 5 · ' +
          (run.phase === 'salvage'
            ? 'Upgrades ready'
            : run.phase === 'route'
              ? 'Choose your route'
              : timeLeft
                ? 'Run complete'
                : 'Battle in progress')
        : 'Survive five sectors. Bring down the Vesper dreadnought.') +
      '</p>';
  port(
    '<div class="hangar"><div class="stage"><div class="ship-copy"><div class="eyebrow">' +
      icon(selected) +
      ship.title +
      '</div><h1>' +
      ship.name +
      '</h1><p class="description">' +
      ship.role +
      '</p>' +
      '<div class="stats">' +
      stat('Hull', hp) +
      stat(
        'Fighters',
        nums.reduce((a, b) => a + b, 0),
      ) +
      stat('Wings', roster ? roster.length : ship.mix.reduce((a, b) => a + b, 0)) +
      '</div>' +
      makeup(nums) +
      '<div class="skill">' +
      badge(selected) +
      '<div><b>' +
      ship.skill +
      '</b><span>' +
      ship.power +
      '</span></div></div></div>' +
      '<div class="display"><div class="reticle"></div><canvas class="hero" aria-hidden="true" data-ship="' +
      selected +
      '"></canvas><div class="escorts">' +
      icon('dart') +
      icon('dart') +
      icon('dart') +
      '</div></div></div>' +
      '<div class="hangar-bottom"><div class="select-head"><h2>' +
      (pending ? 'Current flagship' : 'Select flagship') +
      '</h2>' +
      (sandbox
        ? '<a href="skirmish.html">Classic fighter simulator</a>'
        : pending && !timeLeft
          ? btn('abandon', 'Abandon run', 'link')
          : '<span>' + profile.clears + ' sectors cleared</span>') +
      '</div>' +
      '<div class="launch-deck"><div class="ships">' +
      switcher +
      '</div><div class="launch">' +
      briefing +
      btn(
        'launch',
        icon('play') +
          (sandbox
            ? 'Start battle'
            : pending
              ? timeLeft
                ? 'View report'
                : 'Continue run'
              : 'Start run'),
        'primary start',
      ) +
      '</div></div></div></div>',
    true,
  );
}
function path() {
  return (
    '<div class="path" aria-label="Expedition route">' +
    Array.from({ length: SECTORS }, (_, i) => {
      const past = run.history[i]?.won,
        active = i === run.sector;
      return (
        '<span class="' +
        (past ? 'past' : active ? 'here' : '') +
        '" title="' +
        (past ? run.history[i].name : 'Sector ' + (i + 1)) +
        '">' +
        (past ? icon('check') : i === 4 ? icon('eclipse') : i + 1) +
        '</span>'
      );
    }).join('') +
    '</div>'
  );
}
function summary() {
  return (
    '<div class="fleet-summary">' +
    thumb(run.kind) +
    '<div><b>' +
    HULLS[run.kind].name +
    '</b><span>' +
    run.hp +
    ' / ' +
    run.maxHp +
    ' hull · ' +
    total(run.wings) +
    ' fighters</span></div></div>'
  );
}
function salvage() {
  const entry = run.history.at(-1);
  const items = run.choices
    .map((key) => {
      const obj = PERKS[key];
      return btn(
        'take-' + key,
        badge(obj.icon) +
          '<small>' +
          (ROLES.includes(key)
            ? 'Reinforcements'
            : ['repair', 'veterans'].includes(key)
              ? 'Service'
              : 'Run upgrade') +
          '</small><b>' +
          obj.name +
          '</b><span>' +
          obj.text +
          '</span>',
        'choice',
      );
    })
    .join('');
  port(
    '<div class="centered">' +
      path() +
      title(
        entry.name + ' secured',
        run.picks > 1 ? 'Pick two rewards' : entry.rewards.length ? 'Pick one more' : 'Pick a reward',
      ) +
      '<p>' +
      entry.alive +
      ' returned · ' +
      entry.lost +
      ' lost · +' +
      entry.joined +
      ' replacements · +' +
      entry.restored +
      ' hull · ' +
      amount('+' + entry.alloy) +
      ' alloy</p>' +
      (entry.unlocked ? '<div class="notice">Revenant unlocked for your next run</div>' : '') +
      '<div class="options">' +
      items +
      '</div>' +
      summary() +
      '</div>',
  );
}
function route() {
  const items = routes(run)
    .map((m) =>
      btn(
        'route-' + m.index,
        '<div class="route-art">' +
          thumb(m.kind, true) +
          '</div><small>' +
          (m.kind === 'eclipse' ? 'Final encounter' : m.elite ? 'Elite fleet' : 'Patrol') +
          '</small><b>' +
          m.name +
          '</b><span><strong>' +
          m.enemy +
          '</strong> · ' +
          m.hp +
          ' hull</span><span>' +
          OPPOSITION[m.kind] +
          '</span>' +
          makeup(
            m.mix.map((n) => n * 6),
            false,
          ) +
          '<div class="prize">' +
          (m.reward
            ? '<strong>' + m.reward[0] + '</strong> · ' + m.reward[1]
            : 'Destroy Eclipse to finish the run.') +
          '</div><div class="jump">Jump to ' +
          m.name +
          '</div>',
        'choice route-choice',
      ),
    )
    .join('');
  port(
    '<div class="centered">' +
      path() +
      title(
        'Sector ' + (run.sector + 1) + ' of 5',
        run.sector === 4 ? 'The last jump' : 'Chart your course',
      ) +
      '<div class="options routes">' +
      items +
      '</div>' +
      summary() +
      '</div>',
  );
}
function results() {
  const win = sandbox ? battle.outcome.winner === 0 : run.phase === 'victory';
  const stats = sandbox
    ? stat('Meridian', battle.fleets[0].length) +
      stat('Vesper', battle.fleets[1].length) +
      stat('Duration', clock(Math.round(battle.time)))
    : stat('Sectors', run.history.filter((e) => e.won).length + ' / 5') +
      stat(
        'Kills',
        run.history.reduce((n, e) => n + e.kills, 0),
      ) +
      stat(
        'Alloy earned',
        run.history.reduce((n, e) => n + e.alloy, 0),
      );
  const top = sandbox ? 'Skirmish report' : win ? 'Nightfall secured' : 'Expedition ended';
  const hero =
    sandbox && battle.outcome.winner === null
      ? 'Stalemate'
      : win
        ? sandbox
          ? 'Meridian wins'
          : 'Eclipse falls'
        : sandbox
          ? 'Vesper wins'
          : 'Fleet lost';
  const desc = sandbox
    ? battle.outcome.reason === 'time'
      ? 'The time limit was reached. Higher hull percentage wins.'
      : 'The flagship battle has ended.'
    : (win
        ? 'Your fleet broke through the blockade.'
        : 'Your run ended at ' + run.history.at(-1).name + '.') + ' Your alloy and unlocks carry over.';
  const cards = sandbox
    ? ''
    : run.history
        .map(
          (e) =>
            '<div class="log-line"><b>' +
            e.name +
            '</b><span>' +
            e.alive +
            ' returned</span>' +
            amount('+' + e.alloy) +
            '</div>',
        )
        .join('');
  port(
    '<div class="centered report">' +
      badge(win ? 'star' : 'eclipse') +
      title(top, hero) +
      '<p>' +
      desc +
      '</p><div class="stats">' +
      stats +
      '</div><div class="log">' +
      cards +
      '</div><div class="row">' +
      (sandbox ? btn('replay', 'Replay') : btn('yard', 'Visit shipyard')) +
      btn('done', 'Return to hangar', 'primary') +
      '</div></div>',
  );
}
function showRun() {
  if (run.phase === 'battle') fight();
  else if (run.phase === 'salvage') salvage();
  else if (run.phase === 'route') route();
  else results();
}
function dialog(name, body) {
  html(
    'sheet',
    '<div class="dialog-top"><h2 id="dialog-heading">' +
      name +
      '</h2>' +
      btn('close', icon('close'), '', 'aria-label="Close"') +
      '</div>' +
      body,
  );
  if (!popup.open) popup.showModal();
  previous = null;
}
function yard() {
  const cards = Object.entries(RESEARCH)
    .map(([key, item]) => {
      const level = profile.levels[key],
        cost = price(level);
      return (
        '<div class="upgrade">' +
        badge(item.icon) +
        '<div><b>' +
        item.name +
        ' · ' +
        level +
        '/5</b><p>' +
        item.detail +
        '</p></div>' +
        btn(
          'buy-' + key,
          level === 5 ? 'Max' : amount(cost),
          'purchase',
          disabled(profile.alloy < cost) + ' aria-label="Upgrade ' + item.name + '"',
        ) +
        '</div>'
      );
    })
    .join('');
  dialog(
    'Shipyard',
    '<div class="yard-intro">' +
      amount(profile.alloy + ' alloy') +
      '<span>' +
      profile.runs +
      (profile.runs === 1 ? ' run · ' : ' runs · ') +
      profile.wins +
      (profile.wins === 1 ? ' win' : ' wins') +
      '</span></div><p>Spend recovered alloy on permanent upgrades. Each level takes effect at the start of your next expedition.</p>' +
      cards +
      '<p>' +
      (profile.clears >= 2
        ? 'All three flagships unlocked.'
        : 'Clear ' +
          (2 - profile.clears) +
          ' more sector' +
          (profile.clears ? '' : 's') +
          ' to unlock Revenant.') +
      '</p>',
  );
}
function fleet() {
  const wings = live || sandbox ? fleetAfter(battle) : run.wings;
  const items = wings
    .map(
      (w) =>
        '<div class="wing">' +
        icon(w.type) +
        '<b>' +
        callsign(w.id) +
        '</b><span>' +
        w.n +
        '/6</span><span class="rank">' +
        (w.rank ? '★ ' + w.rank : '—') +
        '</span></div>',
    )
    .join('');
  dialog(
    'Meridian fleet',
    makeup(counts(wings)) +
      '<p>' +
      (!sandbox
        ? 'Each surviving wing gains one rank per win. Each rank speeds up firing by 7%, up to eight ranks.'
        : 'Changes in skirmish stay in this battle.') +
      '</p>' +
      (!sandbox && run.mods.length
        ? '<h3>Installed upgrades</h3><div class="installed">' +
          run.mods.map((k) => '<p><b>' + PERKS[k].name + '</b> · ' + PERKS[k].text + '</p>').join('') +
          '</div>'
        : '') +
      '<h3>Active wings · ' +
      wings.length +
      '</h3><div class="roster">' +
      (items || 'No wings in flight') +
      '</div>',
  );
}
function guide() {
  dialog(
    'Field guide',
    '<h3>Destroy the opposing flagship</h3><p>Fighters fly and attack automatically. Protect your flagship through five sectors. After 75 seconds, the higher hull percentage wins. A tie ends the run.</p>' +
      ROLES.map(
        (t) =>
          '<div class="lesson">' +
          icon(t) +
          '<span><b>' +
          CRAFT[t].name +
          '</b> · ' +
          CRAFT[t].description +
          '</span></div>',
      ).join('') +
      '<h3>Give orders while paused or live</h3><p>Select a class or all wings. Engage pursues fighters while bombers attack the flagship. Strike sends half your interceptor wings to help bombers. Guard recalls wings to defend and recharge. Click the field to send the group there for 9 seconds.</p>' +
      '<p>Charge builds over time and on enemy losses. Spend it to launch wings of six, up to 48 active wings. Use the repeat menu to launch a class automatically whenever you can afford it. This order carries into the next sector. Use your flagship skill when ready.</p>' +
      '<h3>Keep the fleet flying</h3><p>Surviving wings gain a rank and up to two replacements after a win. You also get six new interceptors and up to 42 hull. A wiped wing is gone. Choose rewards and a route to the dreadnought. Earn alloy even on defeat. Progress saves in this browser.</p>' +
      '<p>Space pauses · 1–3 give orders · Q activates the flagship · Drag or pinch the field to change view · Shift-drag pans · Home resets the camera. Resolve finishes automatically with your current orders.</p>',
  );
}
let audio,
  nextNote = 0;
function note(hz, end, length = 0.12, volume = 0.05) {
  if (!audio || audio.state !== 'running') return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  osc.type = hz > 250 ? 'sine' : 'triangle';
  osc.frequency.value = hz;
  osc.frequency.exponentialRampToValueAtTime(end, now + length);
  gain.gain.value = 0.001;
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.013);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(now + length);
}
html('audio', icon('mute'));
html('guide', icon('guide'));
html('trails', icon('trails'));
$('audio').onclick = async () => {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if ($('audio').getAttribute('aria-pressed') === 'true') await audio.suspend();
    else await audio.resume();
    const on = audio.state === 'running';
    $('audio').setAttribute('aria-pressed', String(on));
    html('audio', icon(on ? 'sound' : 'mute'));
    note(440, 740);
  } catch {
    $('audio').title = 'Audio unavailable';
    $('audio').disabled = true;
  }
};
$('guide').onclick = guide;
$('details').onclick = () => ($('details').dataset.mode === 'yard' ? yard() : fleet());
popup.addEventListener('close', () => {
  previous = null;
});
popup.addEventListener('click', (e) => {
  if (e.target === popup) popup.close();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'free-size') {
    freeSize = Number(e.target.value);
    hangar();
  }
});
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-action]')?.dataset.action;
  if (!a) return;
  const [action, key] = a.split('-');
  note(410, 560, 0.088, 0.032);
  if (action === 'close') popup.close();
  if (action === 'yard') yard();
  if (action === 'buy' && improve(profile, key)) {
    save();
    if (!live && $('details').dataset.mode === 'yard') nav(true);
    yard();
  }
  if (action === 'mode') {
    sandbox = key === '1';
    if (!sandbox && HULLS[selected].unlock > profile.clears) selected = 'carrier';
    hangar();
  }
  if (action === 'select') {
    selected = key;
    hangar();
  }
  if (action === 'launch') {
    if (sandbox) {
      freePlan = skirmishPlan(roll(), freeSize, selected);
      fight();
    } else {
      run ??= begin(profile, selected, roll());
      save();
      showRun();
    }
  }
  if (action === 'abandon')
    dialog(
      'Abandon this run?',
      '<p>Current ships and run upgrades will be lost. Banked alloy and shipyard levels are safe.</p><div class="row">' +
        btn('close', 'Keep run') +
        btn('discard', 'Abandon run', 'danger') +
        '</div>',
    );
  if (action === 'discard' || action === 'done') {
    if (!sandbox) run = null;
    popup.close();
    save();
    hangar();
  }
  if (action === 'leave') {
    save();
    hangar();
  }
  if (action === 'take' && choose(run, key)) {
    save();
    showRun();
  }
  if (action === 'route' && launch(run, Number(key))) {
    save();
    showRun();
  }
  if (action === 'replay') fight();
});

// Command deck. Persist successful orders by simulation tick to reproduce an interrupted battle.
function toast(text) {
  clearTimeout(messageTimer);
  $('message').textContent = text;
  $('message').hidden = !text;
  if (text) messageTimer = setTimeout(() => ($('message').hidden = true), 3100);
}
const views = document.querySelectorAll('[data-view]');
function cameraChanged() {
  for (const b of views) b.setAttribute('aria-pressed', String(b.dataset.view === scene.mode));
  dirty = true;
}
for (const b of views)
  b.onclick = () => {
    scene.setView(b.dataset.view);
    cameraChanged();
  };
$('trails').onclick = () => {
  trails = !trails;
  dirty = true;
  $('trails').setAttribute('aria-pressed', String(trails));
};
attachCameraInput(field, scene, cameraChanged);
let pointer = null;
field.addEventListener('pointerdown', (e) => {
  pointer =
    !pointer && e.button === 0 && !e.shiftKey ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
});
field.addEventListener('pointermove', (e) => {
  if (pointer && Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) > 5) pointer = null;
});
field.addEventListener('pointercancel', () => (pointer = null));
field.addEventListener('pointerup', (e) => {
  const tap = pointer;
  pointer = null;
  if (!tap || tap.id !== e.pointerId || !live || skip) return;
  const box = field.getBoundingClientRect();
  give({ group: $('group').value, command: scene.waypoint(e.clientX - box.x, e.clientY - box.y) });
});
new ResizeObserver(([entry]) => {
  if (!entry.contentRect.width) return;
  scene.resize(entry.contentRect.width, entry.contentRect.height, window.devicePixelRatio);
  dirty = true;
}).observe(field);
function give(action) {
  if (!live || skip || !battle.issue(action)) return;
  if (!sandbox) {
    run.log.push([battle.ticks, action]);
    save();
  }
  if (action === 'ability') {
    const cap = battle.caps[0];
    toast(HULLS[cap.kind].skill + ' activated');
    note(147, 49, 0.65, 0.11);
  } else if (action.auto) {
    toast(action.auto === 'off' ? 'Manual production' : 'Auto launch · ' + CRAFT[action.auto].name + 's');
    note(310, 495, 0.13);
  } else if (ROLES.includes(action)) {
    toast('Launched · ' + callsign(battle.wings.at(-1).key) + ' wing');
    note(190, 744, 0.28);
  } else note(493, 620, 0.09);
  dirty = true;
  refresh();
}
html(
  'orders',
  Object.entries(ORDER_NAMES)
    .map(
      ([key, name], i) =>
        '<button data-order="' + key + '" title="Order ' + (i + 1) + '">' + name + '</button>',
    )
    .join(''),
);
html(
  'builds',
  ROLES.map(
    (t) =>
      '<button data-build="' +
      t +
      '" aria-label="Launch ' +
      CRAFT[t].name +
      ' wing" title="Launch 6 ' +
      CRAFT[t].name.toLowerCase() +
      's · ' +
      COST[t] +
      ' charge">' +
      icon(t) +
      '<span>' +
      CRAFT[t].name +
      '</span><b>' +
      COST[t] +
      '</b></button>',
  ).join(''),
);
const orderBtns = document.querySelectorAll('[data-order]');
const buildBtns = document.querySelectorAll('[data-build]');
for (const b of orderBtns) b.onclick = () => give({ group: $('group').value, command: b.dataset.order });
for (const b of buildBtns) b.onclick = () => give(b.dataset.build);
$('group').onchange = () => refresh();
$('auto').onchange = () => give({ auto: $('auto').value });
$('ability').onclick = () => give('ability');
function scoreCard(c) {
  const n = c.side;
  return (
    '<div class="team ' +
    (n ? 'enemy' : '') +
    '"><div class="identity">' +
    icon(c.kind) +
    '<strong>' +
    (n ? (sandbox ? 'Vesper' : run.match.enemy) : HULLS[c.kind].name) +
    '</strong><span id="hull' +
    n +
    '"></span></div>' +
    '<div class="health"><i id="life' +
    n +
    '"></i></div><div class="strength" id="stats' +
    n +
    '"></div></div>'
  );
}
function setText(id, v) {
  const e = $(id);
  if (e.textContent !== v) e.textContent = v;
}
const hints = {
  engage: 'Hunt fighters · Bombers strike the flagship',
  split: 'Interceptors join the flagship attack',
  rally: 'Defend your flagship and recharge shields',
  mixed: 'Wings following separate orders',
  move: 'Move order active for nine seconds',
};
function refresh() {
  if (!live) return;
  for (const c of battle.caps) {
    const n = c.side;
    setText('hull' + n, Math.ceil(c.hull) + ' / ' + c.maxHp);
    $('life' + n).style.transform = 'scaleX(' + c.hull / c.maxHp + ')';
    $('life' + n).classList.toggle('shielded', c.barrier > 0);
    const fleet = battle.fleets[n],
      nums = ROLES.map((t) => fleet.filter((s) => s.type === t).length);
    const id = 'stats' + n,
      k = nums.join('-');
    if ($(id).dataset.k !== k) {
      $(id).dataset.k = k;
      html(id, '<b>' + fleet.length + ' <span>fighters</span></b>' + makeup(nums, false));
    }
  }
  const cap = battle.caps[0],
    ship = HULLS[cap.kind],
    full = battle.full(0);
  if ($('auto').dataset.mode !== battle.auto) {
    $('auto').value = $('auto').dataset.mode = battle.auto;
    $('auto').closest('label').title =
      battle.auto === 'off'
        ? 'Automatic production is off'
        : 'Auto launch · ' + CRAFT[battle.auto].name + 's';
    html('repeat-icon', icon('repeat') + (battle.auto === 'off' ? '' : icon(battle.auto)));
    for (const b of buildBtns) b.classList.toggle('repeating', b.dataset.build === battle.auto);
  }
  const group = $('group').value;
  const mode =
    group === 'all'
      ? Object.keys(battle.markers).length
        ? 'move'
        : battle.order
      : battle.markers[group]
        ? 'move'
        : battle.orders[group];
  for (const b of orderBtns) b.setAttribute('aria-pressed', String(mode === b.dataset.order));
  for (const b of buildBtns) b.disabled = full || battle.charge < COST[b.dataset.build] || skip;
  setText('order-hint', hints[mode]);
  setText(
    'charge',
    full ? 'Wing limit' : Math.floor(battle.charge) + '/100 +' + battle.income.toFixed(1) + '/s',
  );
  setText('timer', clock(Math.floor(battle.time + 1e-6)));
  setText(
    'limit',
    !playing
      ? 'Paused'
      : battle.time > 50
        ? 'Overload · ' + Math.ceil(75 - battle.time) + 's'
        : 'Destroy ' + (sandbox ? 'Vesper' : run.match.enemy),
  );
  const cooling = cap.cooldown > 0;
  $('ability').disabled = skip || cooling || (full && cap.kind === 'carrier');
  setText(
    'skill-time',
    cooling ? Math.ceil(cap.cooldown) + 's' : full && cap.kind === 'carrier' ? 'Full' : 'Ready',
  );
  $('ability').style.setProperty('--remaining', (1 - cap.cooldown / cap.interval) * 100 + '%');
}
function pauseUI() {
  html('pause', icon(playing ? 'pause' : 'play') + '<span>' + (playing ? 'Pause' : 'Resume') + '</span>');
  $('pause').setAttribute('aria-label', playing ? 'Pause' : 'Resume');
  refresh();
  previous = null;
  debt = 0;
}
function pause() {
  if (!live || skip || battle.outcome) return;
  playing = !playing;
  pauseUI();
  save();
}
$('pause').onclick = pause;
function fight() {
  const config = sandbox ? freePlan : plan(run);
  const resuming = !sandbox && run.tick > 0;
  battle = sandbox ? new Armada(config) : resumeBattle(config, run.log, run.tick);
  live = true;
  ending = null;
  skip = false;
  playing = !reduced.matches && !resuming;
  dirty = true;
  previous = null;
  debt = 0;
  $('port').hidden = true;
  $('combat').hidden = false;
  nav();
  html(
    'score',
    scoreCard(battle.caps[0]) +
      '<div class="objective"><strong>' +
      (sandbox ? 'Pale Sun' : run.match.name) +
      '</strong><span id="limit"></span></div>' +
      scoreCard(battle.caps[1]),
  );
  $('group').value = 'all';
  $('resolve').textContent = 'Resolve';
  $('resolve').disabled = false;
  $('bridge').inert = false;
  document.querySelector('header').inert = false;
  const c = battle.caps[0],
    spec = HULLS[c.kind];
  html('ability', icon(c.kind) + '<span>' + spec.skill + '</span><b id="skill-time"></b>');
  $('ability').title = spec.power;
  scene.setView('orbit');
  cameraChanged();
  pauseUI();
  const rect = field.getBoundingClientRect();
  scene.resize(rect.width, rect.height, devicePixelRatio);
  field.focus({ preventScroll: true });
  toast(
    resuming
      ? 'Battle restored · Resume when ready'
      : !sandbox && run.sector === 0
        ? 'Protect ' + spec.name + ' · Destroy ' + run.match.enemy
        : '',
  );
  note(120, 335, 0.48, 0.092);
}
function finish() {
  playing = false;
  if (!sandbox) {
    bank(profile, run, battle);
    save();
  }
  note(battle.outcome.winner === 0 ? 220 : 170, battle.outcome.winner === 0 ? 660 : 40, 0.8);
  if (sandbox) results();
  else showRun();
}
$('resolve').onclick = () => {
  if (!live || skip || battle.outcome) return;
  skip = true;
  playing = false;
  $('resolve').textContent = 'Resolving…';
  $('bridge').inert = true;
  document.querySelector('header').inert = true;
  toast('Simulating with current orders');
  const sim = battle;
  function advance() {
    if (!live || sim !== battle) return;
    const start = performance.now();
    while (!sim.outcome && performance.now() - start < 45) sim.step();
    if (sim.outcome) finish();
    else setTimeout(advance, 0);
  }
  setTimeout(advance, 0);
};
document.addEventListener('keydown', (e) => {
  if (
    !live ||
    skip ||
    popup.open ||
    e.repeat ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.target.tagName === 'SELECT'
  )
    return;
  if (e.code === 'Space' && (e.target.tagName !== 'BUTTON' || !e.target.matches(':focus-visible'))) {
    e.preventDefault();
    pause();
  }
  const order = ['engage', 'split', 'rally'][Number(e.key) - 1];
  if (order) give({ group: $('group').value, command: order });
  if (e.code === 'KeyQ') give('ability');
});
reduced.addEventListener('change', () => {
  if (reduced.matches && playing) pause();
});
function frame(now) {
  if (live && !skip && !document.hidden && !popup.open) {
    if (playing && previous !== null && !battle.outcome) {
      debt += Math.min(0.15, (now - previous) / 1000) * Number($('speed').value);
      let update = false;
      while (debt + 1e-9 >= STEP && !battle.outcome) {
        battle.step();
        debt -= STEP;
        dirty = true;
        if (battle.ticks % 9 === 0) update = true;
        if (battle.ticks % 180 === 0 && !sandbox) save();
        if (audio?.state === 'running' && audio.currentTime >= nextNote && battle.events.length) {
          const loss = battle.events.some((e) => e.type === 'loss');
          note(loss ? 138 : 535, loss ? 34 : 209, loss ? 0.28 : 0.105, loss ? 0.071 : 0.022);
          nextNote = audio.currentTime + 0.08;
        }
      }
      if (update) refresh();
    }
    if (battle.outcome) {
      if (ending === null) {
        ending = now;
        playing = false;
        $('bridge').inert = true;
        document.querySelector('header').inert = true;
        refresh();
        setText(
          'limit',
          battle.outcome.winner === null ? 'Stalemate' : battle.outcome.winner ? 'Defeat' : 'Victory',
        );
        toast('');
        if (battle.outcome.reason === 'flagship') note(125, 28, 1.2, 0.16);
      }
      const t = (now - ending) / 1500;
      if (reduced.matches || battle.outcome.reason === 'time' || t >= 1) finish();
      else scene.drawBattle(battle, trails, t);
    } else if (dirty) {
      scene.drawBattle(battle, trails);
      dirty = false;
    }
    previous = now;
  } else previous = null;
  requestAnimationFrame(frame);
}
hangar();
requestAnimationFrame(frame);
