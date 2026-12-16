import { randomGenerator } from '../3d-flocking/swarm.mjs';

export const SECTORS = 5;
export const ROLES = ['dart', 'maul', 'wisp'];
export const CRAFT = {
  dart: { name: 'Interceptor', description: 'Fast escorts that hunt enemy bombers.', color: '#7ce9ed' },
  maul: {
    name: 'Bomber',
    description: 'Armored heavies that attack the enemy flagship.',
    color: '#ffc275',
  },
  wisp: { name: 'Mender', description: 'Restores shields to nearby fighters.', color: '#c3acf8' },
};
export const HULLS = {
  carrier: {
    name: 'Daybreak',
    title: 'Fleet carrier',
    hp: 180,
    mix: [7, 3, 2],
    unlock: 0,
    skill: 'Scramble',
    role: 'A mobile hangar with a deep reserve of interceptors.',
    power: 'Launch six interceptors. Survivors join your fleet.',
    cooldown: 16,
  },
  bastion: {
    name: 'Bulwark',
    title: 'Shield cruiser',
    hp: 210,
    mix: [5, 4, 3],
    unlock: 0,
    skill: 'Aegis',
    role: 'A fortified cruiser built to bring its wings home.',
    power: 'Refill fighter shields and halve hull damage for 6s.',
    cooldown: 19,
  },
  lance: {
    name: 'Revenant',
    title: 'Battlecruiser',
    hp: 160,
    mix: [5, 6, 1],
    unlock: 2,
    skill: 'Sun lance',
    role: 'A fast strike group built around a spinal energy core.',
    power: 'Deal 30 damage directly to the enemy flagship.',
    cooldown: 17,
  },
  eclipse: { name: 'Eclipse', title: 'Dreadnought', hp: 290, skill: 'Black sun', cooldown: 15 },
};
export const STARTERS = ['carrier', 'bastion', 'lance'];
export const PERKS = {
  dart: { name: 'Fighter escort', text: 'Recruit 18 interceptors to hunt enemy bombers.', icon: 'dart' },
  maul: { name: 'Strike group', text: 'Recruit 12 bombers to attack capital ships.', icon: 'maul' },
  wisp: { name: 'Rescue team', text: 'Recruit 12 menders to restore fighter shields.', icon: 'wisp' },
  repair: {
    name: 'Dry dock',
    text: 'Restore 65 flagship hull and recruit 6 interceptors.',
    icon: 'repair',
  },
  armor: { name: 'Titanium weave', text: 'All fighters gain one extra hull point.', icon: 'armor' },
  reactor: { name: 'Hot reactor', text: 'Your flagship ability recharges 35% faster.', icon: 'bolt' },
  cascade: { name: 'Chain reaction', text: 'Bombers deal 50% more damage to flagships.', icon: 'maul' },
  echo: { name: 'Echo drive', text: 'Interceptors fire paired pulses.', icon: 'dart' },
  lattice: { name: 'Lattice link', text: 'Menders restore shields twice as often.', icon: 'wisp' },
  foundry: {
    name: 'Field foundry',
    text: 'Gain 45 maximum hull and repair 45 immediately.',
    icon: 'armor',
  },
  veterans: { name: 'Flight academy', text: 'Give every current wing two veteran ranks.', icon: 'star' },
  overdrive: { name: 'Overdrive', text: 'Flagship beams deal 50% more damage.', icon: 'bolt' },
};
const NAMES = [
  'Kite',
  'Ember',
  'Moth',
  'Lynx',
  'Beacon',
  'Finch',
  'Cinder',
  'Haze',
  'Comet',
  'Plover',
  'Lark',
  'Gale',
  'Fox',
  'Chime',
  'Aster',
  'Mako',
  'Kestrel',
  'Wren',
  'Sable',
  'Swift',
  'Rook',
  'Osprey',
  'Wisp',
  'Vega',
  'Magpie',
  'Halo',
  'Ibis',
  'Ash',
  'Shade',
  'Tempest',
  'Rime',
  'Mica',
  'Quill',
  'Koi',
  'Atlas',
  'Vireo',
  'Swan',
  'Boreal',
  'Topaz',
  'Sol',
  'Orca',
  'Lumen',
  'Drift',
  'Frost',
  'Pike',
  'Arrow',
  'Coral',
  'Aquila',
];
export function callsign(id) {
  const number = Math.floor(id / NAMES.length);
  return NAMES[id % NAMES.length] + (number ? ' ' + (number + 1) : '');
}
const REGIONS = [
  ['Pale Sun'],
  ['Glass Reef', 'Nacre Belt', 'Tidal Gate', 'Lyra’s Fall'],
  ['Dusk Hollow', 'Azure Reach', 'Hollow Crown', 'Mirror Sea'],
  ['Scoria', 'Cobalt Rift', 'Last Lantern', 'Sable Deep'],
  ['Nightfall'],
];
const PRIZES = {
  dock: ['Repair depot', 'Restore 35 extra flagship hull.'],
  escort: ['Rescue convoy', 'Recruit 12 interceptors.'],
  strike: ['Siege reserve', 'Recruit 12 bombers.'],
  cache: ['Prototype cache', 'Pick two upgrades instead of one.'],
};
export const ENEMY = { carrier: 'Nightjar', bastion: 'Citadel', lance: 'Scythe', eclipse: 'Eclipse' };
export const OPPOSITION = {
  carrier: 'Launches reserve interceptors.',
  bastion: 'Projects a shield over its fleet.',
  lance: 'Fires a heavy beam at your flagship.',
  eclipse: 'Launches reinforcements and fires a heavy beam.',
};
export function shuffle(array, random) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function roster(mix) {
  return mix
    .flatMap((count, i) => Array.from({ length: count }, () => ROLES[i]))
    .map((type, id) => ({ id, type, n: 6, rank: 0 }));
}
export function counts(wings) {
  return ROLES.map((type) => wings.reduce((sum, w) => sum + (w.type === type ? w.n : 0), 0));
}
export function total(wings) {
  return wings.reduce((n, w) => n + w.n, 0);
}
export function routes(run) {
  const i = run.sector,
    rng = randomGenerator(run.seed ^ Math.imul(i + 1, 0x9e3779b1));
  const places = shuffle(REGIONS[i], rng),
    enemies = shuffle(STARTERS, rng);
  const rewards = shuffle(['dock', 'escort', 'strike'], rng);
  return places.slice(0, 2).map((name, index) => {
    const boss = i === SECTORS - 1,
      elite = !!index;
    const kind = boss ? 'eclipse' : i === 0 ? 'carrier' : enemies[index];
    const extra = i > 0 && !boss ? Math.floor(rng() * 2) : 0;
    const size = [8, 11, 14, 17, 23][i] + extra + (elite ? 2 : 0);
    const bombers = Math.round(size * (kind === 'lance' ? 0.39 : kind === 'carrier' ? 0.23 : 0.29));
    const support = Math.max(1, Math.floor(size * (kind === 'bastion' ? 0.27 : 0.16)));
    const mix = [size - bombers - support, bombers, support];
    const prize = i === 0 || boss ? null : elite ? 'cache' : rewards[0];
    const hp = [100, 132, 166, 205, 325][i] + (kind === 'bastion' ? 22 : 0) + (elite ? 10 : 0);
    return {
      name,
      index,
      kind,
      mix,
      prize,
      elite,
      hp,
      enemy: ENEMY[kind],
      reward: prize ? PRIZES[prize] : null,
      seed: Math.floor(rng() * 4294967296),
    };
  });
}
export function newRun(kind, seed) {
  if (!STARTERS.includes(kind)) throw new RangeError('Unknown flagship');
  const ship = HULLS[kind];
  const run = {
    kind,
    seed: seed >>> 0,
    sector: 0,
    phase: 'route',
    hp: ship.hp,
    maxHp: ship.hp,
    wings: roster(ship.mix),
    mods: [],
    history: [],
    serial: ship.mix.reduce((a, b) => a + b, 0),
  };
  launch(run, 0);
  return run;
}
export function launch(run, index) {
  if (run.phase !== 'route') return false;
  const match = routes(run)[index];
  if (!match) return false;
  run.match = match;
  run.phase = 'battle';
  run.tick = 0;
  run.log = [];
  return true;
}
export function plan(run) {
  const { match } = run;
  return {
    seed: match.seed,
    sector: run.sector,
    serial: run.serial,
    mods: run.mods,
    auto: run.auto,
    initialCharge: 30 + (run.research?.bay ?? 0) * 6,
    income: 2 + (run.research?.drive ?? 0) * 0.4,
    sides: [
      { kind: run.kind, hp: run.hp, maxHp: run.maxHp, wings: run.wings },
      { kind: match.kind, hp: match.hp, maxHp: match.hp, wings: roster(match.mix) },
    ],
  };
}
export function skirmishPlan(seed, size, kind = 'carrier') {
  const n = size / 6;
  const bomb = Math.max(1, Math.round(n * 0.29)),
    heal = Math.max(1, Math.round(n * 0.16));
  const wings = roster([n - bomb - heal, bomb, heal]);
  const hp = Math.round(HULLS[kind].hp * (0.46 + size / 144));
  return {
    seed,
    skirmish: true,
    sector: 2,
    serial: n,
    mods: [],
    sides: [0, 1].map(() => ({ kind, hp, maxHp: hp, wings })),
  };
}
export function fleetAfter(battle, side = 0) {
  return battle.wings
    .filter((w) => w.side === side)
    .map((w) => ({
      id: w.key,
      type: w.type,
      n: w.members.filter((s) => s.alive).length,
      rank: w.rank,
    }))
    .filter((w) => w.n > 0);
}
function recruit(run, type, n) {
  while (n > 0 && run.wings.length < 48) {
    run.wings.push({ id: run.serial++, type, n: Math.min(n, 6), rank: 0 });
    n -= 6;
  }
}
function repair(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}
function draft(run) {
  const rng = randomGenerator(run.match.seed ^ 0x85ebca6b);
  const available = Object.keys(PERKS).filter((k) => !ROLES.includes(k) && !run.mods.includes(k));
  const tech = shuffle(
    available.filter((k) => k !== 'repair'),
    rng,
  );
  const third = run.hp < run.maxHp * 0.68 || tech.length < 3 ? 'repair' : tech[1];
  const wing =
    run.wings.length <= 45 ? shuffle(ROLES, rng)[0] : tech.find((k) => k !== third && k !== tech[0]);
  return [wing, tech[0], third].filter(Boolean);
}
export function settle(run, battle) {
  if (run.phase !== 'battle' || !battle.outcome || run.match.seed !== battle.seed) return false;
  const won = battle.outcome.winner === 0;
  const alive = fleetAfter(battle);
  run.hp = Math.max(0, Math.ceil(battle.caps[0].hull));
  run.serial = battle.serial;
  run.auto = battle.auto;
  delete run.checkpoint;
  const entry = {
    name: run.match.name,
    won,
    alive: total(alive),
    hp: run.hp,
    lost: battle.ships.filter((s) => s.side === 0 && !s.alive).length,
    seconds: Math.round(battle.time),
    rewards: [],
  };
  run.history.push(entry);
  run.log = [];
  run.tick = 0;
  run.wings = alive;
  if (!won || run.sector === SECTORS - 1) {
    run.phase = won ? 'victory' : 'defeat';
    return true;
  }
  // The surviving pilots train the replacements. A wiped-out wing stays gone.
  for (const w of alive) {
    w.rank = Math.min(8, w.rank + 1);
    w.n = Math.min(6, w.n + 2);
  }
  recruit(run, 'dart', 6);
  repair(run, 42);
  if (run.match.prize === 'escort') recruit(run, 'dart', 12);
  if (run.match.prize === 'strike') recruit(run, 'maul', 12);
  if (run.match.prize === 'dock') repair(run, 35);
  entry.restored = run.hp - entry.hp;
  entry.joined = total(run.wings) - entry.alive;
  run.picks = run.match.prize === 'cache' ? 2 : 1;
  run.choices = draft(run);
  run.phase = 'salvage';
  return true;
}
export function choose(run, key) {
  if (run.phase !== 'salvage' || !run.choices.includes(key)) return false;
  const entry = run.history.at(-1);
  if (ROLES.includes(key)) recruit(run, key, key === 'dart' ? 18 : 12);
  else if (key === 'repair') {
    repair(run, 65);
    recruit(run, 'dart', 6);
  } else if (key === 'veterans') {
    for (const w of run.wings) w.rank = Math.min(8, w.rank + 2);
  } else {
    run.mods.push(key);
    if (key === 'foundry') {
      run.maxHp += 45;
      repair(run, 45);
    }
  }
  entry.rewards.push(key);
  run.choices = run.choices.filter((k) => k !== key);
  if (--run.picks <= 0 || !run.choices.length) {
    run.phase = 'route';
    run.sector++;
  }
  return true;
}

export const RESEARCH = {
  drive: { name: 'Fabrication', icon: 'bolt', detail: '+0.4 foundry charge per second' },
  plating: { name: 'Hull plating', icon: 'armor', detail: '+12 starting and maximum hull' },
  bay: { name: 'Launch bay', icon: 'dart', detail: '+6 starting foundry charge' },
};
export function newProfile() {
  return { clears: 0, wins: 0, runs: 0, best: 0, alloy: 0, levels: { drive: 0, plating: 0, bay: 0 } };
}
export function price(level) {
  return level >= 5 ? Infinity : [12, 22, 35, 50, 70][level];
}
export function improve(profile, id) {
  if (!Object.hasOwn(RESEARCH, id) || !(profile.alloy >= price(profile.levels[id]))) return false;
  profile.alloy -= price(profile.levels[id]++);
  return true;
}
export function begin(profile, kind, seed) {
  if (!STARTERS.includes(kind) || HULLS[kind].unlock > profile.clears) return null;
  const run = newRun(kind, seed);
  run.research = { ...profile.levels };
  run.hp = run.maxHp += 12 * run.research.plating;
  profile.runs++;
  return run;
}
export function bank(profile, run, battle) {
  if (!settle(run, battle)) return false;
  const entry = run.history.at(-1);
  const kills = battle.ships.filter((s) => s.side === 1 && !s.alive).length;
  entry.kills = kills;
  entry.alloy = 4 + Math.floor(kills / 5) + (entry.won ? 8 : 0) + (run.phase === 'victory' ? 20 : 0);
  profile.alloy += entry.alloy;
  if (entry.won) profile.clears++;
  if (run.phase === 'victory') profile.wins++;
  profile.best = Math.max(profile.best, run.history.filter((e) => e.won).length);
  entry.unlocked = entry.won && profile.clears === HULLS.lance.unlock;
  return true;
}
