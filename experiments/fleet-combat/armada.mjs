import { Battle } from './battle.mjs';
import { HULLS, ROLES } from './expedition.mjs';
import { recordTrail, STEP } from '../3d-flocking/swarm.mjs';

const range = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const COST = { dart: 28, maul: 40, wisp: 32 };
export const ORDER_NAMES = { engage: 'Engage', split: 'Strike', rally: 'Guard' };

function capital(config, side, scale, mods) {
  const sign = side ? -1 : 1;
  return {
    side,
    capital: true,
    kind: config.kind,
    x: -sign * 47 * scale,
    y: side ? 6 : -6,
    z: sign * 8,
    hx: sign,
    hy: 0,
    hz: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    lit: 0,
    phase: side * Math.PI,
    alive: true,
    hull: config.hp,
    maxHp: config.maxHp,
    shield: 0,
    cooldown: side ? 10 : 0,
    barrier: 0,
    beam: 2.8,
    flak: 1.5,
    interval: HULLS[config.kind].cooldown * (mods.includes('reactor') ? 0.65 : 1),
  };
}

// Keep the base simulator's local steering, 3D collision model and fixed-tick contacts.
// The two capital ships are independent of the fighter lists, even if all wings are lost.
export class Armada extends Battle {
  constructor(config) {
    super(config.seed, 288, false);
    this.config = config;
    this.guardFire = true;
    this.mods = config.mods;
    this.serial = config.serial;
    this.sector = config.sector;
    this.scale = Math.max(...config.sides.map((s) => s.wings.length)) > 26 ? 1.96 : 1.55;
    this.bounds = { x: 68 * this.scale, y: 37 * this.scale, z: 52 * this.scale };
    this.roundLimit = 75;
    this.charge = config.initialCharge ?? 30;
    this.income = config.income ?? 2;
    this.beams = [];
    this.waves = [];
    this.orders = { dart: 'engage', maul: 'engage', wisp: 'engage' };
    this.markers = {};
    this.calls = [0, 0];
    this.caps = config.sides.map((s, i) => capital(s, i, this.scale, i ? [] : this.mods));
    this.auto = config.auto ?? 'off';
    this.wingId = [0, 0];
    for (const [side, team] of config.sides.entries()) {
      const slots = [...team.wings].sort((a, b) => ROLES.indexOf(a.type) - ROLES.indexOf(b.type));
      const lanes = slots.length > 26 ? 8 : Math.max(3, Math.ceil(Math.sqrt(slots.length * 1.55)));
      for (let i = 0; i < slots.length; i++) {
        const row = Math.floor(i / lanes),
          columns = Math.min(slots.length - row * lanes, lanes);
        const lane = columns === 1 ? 0 : (2 * (i % lanes)) / (columns - 1) - 1;
        this.addWing(side, slots[i], row, lane);
      }
    }
  }
  addWing(side, group, row, lane) {
    const sign = side ? -1 : 1,
      cap = this.caps[side],
      spawn = row === null;
    const home = spawn
      ? { x: cap.x + sign * 4, y: cap.y + 4, z: cap.z + lane * 5 }
      : {
          x: -sign * (32 + row * 13 + Math.abs(lane) * 5),
          y: -lane * 14 + (row % 2 ? 5 : -5) + sign * 4,
          z: lane * 27 * this.scale + sign * (row % 2 ? 3 : -3),
        };
    const wing = this.makeWing(side, this.wingId[side]++, home, lane, group.n);
    Object.assign(wing, { key: group.id, rank: group.rank, type: group.type });
    wing.order = side ? 'engage' : this.orders[group.type];
    for (const s of wing.members) {
      const r = Math.ceil(s.slot / 2),
        f = s.slot % 2 ? 1 : -1;
      s.x = home.x - sign * r * 2.7 + (this.random() - 0.5) * 1.9;
      s.y = home.y - f * r * 0.64 + (this.random() - 0.5) * 1.3;
      s.z = home.z + f * r * 2.3 + (this.random() - 0.5) * 1.6;
      s.type = wing.type;
      s.agility *= { dart: 1.24, maul: 0.81, wisp: 1.04 }[s.type];
      s.hull = (s.type === 'maul' ? 4 : 2) + Number(side === 0 && this.mods.includes('armor'));
      s.shield = 2;
      s.repair = 1 + this.random() * 3;
      s.trailCount = 0;
      s.trailHead = -1;
      recordTrail(s);
    }
  }
  full(side) {
    return this.wings.filter((w) => w.side === side).length >= 48;
  }
  deploy(side, type) {
    if (this.full(side)) return false;
    this.addWing(
      side,
      { id: side ? 100 + this.calls[1] : this.serial++, type, n: 6, rank: 0 },
      null,
      this.calls[side]++ % 2 ? 1 : -1,
    );
    const cap = this.caps[side];
    this.wave(cap, 12);
    this.events.push({ type: 'launch', side });
    return true;
  }
  wave(cap, size) {
    this.waves.push({ x: cap.x, y: cap.y, z: cap.z, side: cap.side, size, age: 0, life: 1.05 });
  }
  ability(side) {
    const cap = this.caps[side],
      enemy = this.caps[1 - side];
    if (this.outcome || !cap.alive || cap.cooldown > 0) return false;
    switch (cap.kind) {
      case 'carrier':
        if (!this.deploy(side, 'dart')) return false;
        break;
      case 'bastion':
        cap.barrier = 6;
        for (const s of this.fleets[side]) s.shield = 2;
        this.wave(cap, 98);
        break;
      case 'eclipse':
        this.deploy(side, 'maul');
        this.beam(cap, enemy, 22, 3.5);
        break;
      case 'lance':
        this.beam(cap, enemy, side ? 12 : 30, 4);
        break;
    }
    cap.cooldown = cap.interval;
    return true;
  }
  issue(action) {
    if (this.outcome) return false;
    if (action === 'ability') {
      const fired = this.ability(0);
      if (fired && !this.caps[1].alive) this.decide();
      return fired;
    }
    if (action?.auto) {
      if (this.auto === action.auto || (action.auto !== 'off' && !ROLES.includes(action.auto)))
        return false;
      this.auto = action.auto;
      return true;
    }
    if (ROLES.includes(action)) {
      if (this.charge < COST[action] || !this.deploy(0, action)) return false;
      this.charge -= COST[action];
      return true;
    }
    const { group, command } =
      typeof action === 'object' && !Array.isArray(action) ? action : { group: 'all', command: action };
    const types = group === 'all' ? ROLES : [group];
    if (!types.every((t) => ROLES.includes(t))) return false;
    const move = Array.isArray(command) && command.length === 3 && command.every(Number.isFinite);
    if (!move && !Object.hasOwn(ORDER_NAMES, command)) return false;
    if (!move && types.every((t) => this.orders[t] === command && !this.markers[t])) return false;
    for (const type of types) {
      this.orders[type] = move ? 'engage' : command;
      if (move) {
        const [x, y, z] = command;
        this.markers[type] = {
          x: clamp(x, -60 * this.scale, 60 * this.scale),
          y: clamp(y, -28, 28),
          z: clamp(z, -43 * this.scale, 43 * this.scale),
          until: this.time + 9,
        };
      } else delete this.markers[type];
    }
    this.order = ROLES.every((t) => this.orders[t] === this.orders.dart) ? this.orders.dart : 'mixed';
    for (const w of this.wings)
      if (!w.side && types.includes(w.type)) {
        w.order = this.orders[w.type];
        w.leg = 0;
        w.goal = null;
        w.breakaway = false;
        for (const s of w.members) s.retarget = 0;
      }
    return true;
  }
  assault(s) {
    if (!s.side && s.wing.order === 'rally') return false;
    return (
      s.type === 'maul' ||
      (!s.side && s.wing.order === 'split' && s.type === 'dart' && s.wing.index % 2 === 0)
    );
  }
  chooseLeg(wing, lead, foes, order) {
    const cap = this.caps[wing.side],
      foe = this.caps[1 - wing.side],
      sign = wing.side ? -1 : 1;
    const t = this.time * 0.51 + wing.index * 2.4;
    const marker = this.markers[wing.type];
    if (!wing.side && marker) {
      wing.goal = {
        x: marker.x + Math.cos(t) * 10,
        y: marker.y + wing.lane * 10,
        z: marker.z + wing.lane * 18,
      };
      wing.leg = 0.85;
      return;
    }
    if (order === 'rally' || (wing.type === 'wisp' && foes.length)) {
      const ally = this.fleets[wing.side].find(
        (s) => s.shield < 1 && s.type !== 'wisp' && range(s, lead) < 36,
      );
      const anchor = order === 'rally' || !ally ? cap : ally;
      wing.goal = {
        x: anchor.x + sign * 16 + Math.cos(t) * 11,
        y: anchor.y + Math.sin(t) * 10,
        z: anchor.z + wing.lane * 25,
      };
      wing.leg = 0.85;
      return;
    }
    if (!foes.length || this.assault(lead)) {
      const lane = wing.lane * 17;
      const pass = range(lead, foe) < 20 || lead.x * sign > foe.x * sign + 7;
      wing.goal = {
        x: foe.x + sign * (pass ? -26 : 10),
        y: foe.y + Math.cos(t) * 13 + wing.lane * 5,
        z: foe.z + lane + Math.sin(t) * 9,
      };
      wing.leg = pass ? 1.85 : 1.2;
      return;
    }
    return super.chooseLeg(wing, lead, foes, order);
  }
  pickTarget(s, foes) {
    if (s.wing.order === 'rally' && !foes.length) return null;
    if (!foes.length || this.assault(s)) return this.caps[1 - s.side];
    let best = Infinity,
      target = null;
    for (const enemy of foes) {
      const weight = enemy.type === 'maul' && s.type === 'dart' ? 0.67 : 1;
      const rank = range(s, enemy) * weight + this.random() * 13;
      if (rank < best) {
        target = enemy;
        best = rank;
      }
    }
    return target;
  }
  fire(s) {
    const target = s.target,
      count = this.shots.length;
    super.fire(s);
    if (this.shots.length === count) return;
    const b = this.shots.at(-1);
    const boosted = !s.side;
    b.power = target.capital
      ? (s.type === 'maul' ? 0.5 : 0.15) * (s.side === 1 && !this.config.skirmish ? 0.74 : 1)
      : 1;
    if (s.type === 'maul' && boosted && this.mods.includes('cascade')) b.power *= 1.5;
    if (s.type === 'dart' && boosted && this.mods.includes('echo')) {
      this.shots.push({ ...b, age: -0.1, start: [b.x, b.y + 0.8, b.z] });
    }
    s.cooldown *=
      (s.type === 'maul' ? 1.33 : s.type === 'wisp' ? 1.55 : 1) / (1 + Math.min(8, s.wing.rank) * 0.07);
  }
  hit(target, side, power = 1) {
    if (!target.alive) return;
    if (!target.capital) return super.hit(target, side);
    target.hull = Math.max(0, target.hull - power * (target.barrier > 0 ? 0.5 : 1));
    target.lit = 0.22;
    target.alive = target.hull > 1e-7;
    if (!target.alive) target.hull = 0;
    this.events.push({ type: target.alive ? 'hit' : 'loss', side: target.side });
    if (!target.alive || this.flashes.length < 65) {
      const angle = this.time * 9 + this.hitCount[side]++;
      this.flashes.push({
        side: target.side,
        x: target.x + Math.sin(angle) * 8,
        y: target.y,
        z: target.z + Math.cos(angle) * 4,
        phase: angle,
        age: 0,
        life: 0.42,
        vx: 0,
        vy: 0,
        vz: 0,
        dead: !target.alive,
      });
    }
  }
  beam(s, target, amount, width) {
    this.beams.push({ s, target, age: 0, life: width > 2 ? 0.78 : 0.33, width, side: s.side });
    this.hit(target, s.side, amount);
  }
  advanceCapital(c, dt) {
    const sign = c.side ? -1 : 1,
      t = this.time * 0.115 + c.phase;
    c.vx = -sign * Math.cos(t) * 0.7;
    c.vy = Math.sin(t) * 0.46;
    c.vz = Math.cos(t) * 2.2;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.z += c.vz * dt;
    c.hz = 0.15 * Math.cos(t);
    c.hx = sign * Math.sqrt(1 - c.hz * c.hz);
    for (const k of ['beam', 'flak', 'lit', 'barrier', 'cooldown']) c[k] = Math.max(0, c[k] - dt);
    if (c.side && c.cooldown === 0) this.ability(1);
    const enemy = this.caps[1 - c.side];
    if (c.beam === 0) {
      const power = (this.time >= 50 ? 15 : 3) * (c.side || !this.mods.includes('overdrive') ? 1 : 1.5);
      this.beam(c, enemy, power, 1.65);
      c.beam = 3.9;
    }
    if (c.flak === 0) {
      const near = this.fleets[1 - c.side].filter((s) => s.alive && range(c, s) < 29);
      if (near.length) this.beam(c, near[Math.floor(this.random() * near.length)], 1, 0.88);
      c.flak = 0.65;
    }
  }
  step(dt = STEP) {
    if (this.outcome) return;
    for (const effects of [this.beams, this.waves]) {
      for (let i = effects.length - 1; i >= 0; i--)
        if ((effects[i].age += dt) >= effects[i].life) effects.splice(i, 1);
    }
    for (const group of ROLES)
      if (this.markers[group] && this.time >= this.markers[group].until)
        this.issue({ group, command: 'engage' });
    // Repeat orders are simulated even when the player uses Resolve or reloads.
    if (this.auto !== 'off' && this.charge >= COST[this.auto]) this.issue(this.auto);
    this.elapsed = dt;
    super.step(dt);
  }
  finish() {
    const dt = this.elapsed;
    this.charge = Math.min(
      100,
      this.charge +
        this.income * dt +
        this.events.filter((e) => e.type === 'loss' && e.side === 1).length * 0.3,
    );
    for (const cap of this.caps) if (cap.alive) this.advanceCapital(cap, dt);
    for (const s of this.ships) {
      if (!s.alive || s.type !== 'wisp' || (s.repair -= dt) > 0) continue;
      let best = 30,
        target = null;
      for (const ally of this.fleets[s.side]) {
        if (!ally.alive || ally === s || ally.shield >= 1.99) continue;
        const d = range(ally, s);
        if (d < best) {
          best = d;
          target = ally;
        }
      }
      if (target) {
        target.shield = Math.min(2, target.shield + 1);
        this.beams.push({ s, target, age: 0, life: 0.35, width: 0.82, side: s.side, heal: true });
      }
      s.repair = target ? (!s.side && this.mods.includes('lattice') ? 0.68 : 1.36) : 0.35;
    }
    this.fleets = this.fleets.map((f) => f.filter((s) => s.alive));
    // Retain the individual losses for the report. Empty wings free a launch slot.
    this.wings = this.wings.filter((w) => w.members.some((s) => s.alive));
    this.decide();
  }
  decide() {
    if (this.caps.every((c) => c.alive) && this.time + 1e-7 < this.roundLimit) return;
    const [a, b] = this.caps;
    const reason = a.alive && b.alive ? 'time' : 'flagship';
    const difference = a.hull / a.maxHp - b.hull / b.maxHp;
    this.outcome = {
      winner: Math.abs(difference) < 1e-8 ? null : difference > 0 ? 0 : 1,
      counts: this.fleets.map((f) => f.length),
      reason,
    };
    this.shots = [];
  }
}
export function resumeBattle(config, log, tick) {
  const battle = new Armada(config);
  let index = 0;
  for (;;) {
    while (index < log.length && log[index][0] === battle.ticks) battle.issue(log[index++][1]);
    if (battle.ticks >= tick || battle.outcome) break;
    battle.step();
  }
  return battle;
}
