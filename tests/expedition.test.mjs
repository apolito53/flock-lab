import test from 'node:test';
import assert from 'node:assert/strict';
import { Armada, resumeBattle } from '../experiments/fleet-combat/armada.mjs';
import {
  SECTORS,
  HULLS,
  begin,
  bank,
  choose,
  improve,
  newProfile,
  launch,
  plan,
  routes,
  skirmishPlan,
} from '../experiments/fleet-combat/expedition.mjs';

test('A checkpoint with separate class orders, moves, skill and launches reproduces the fleet', () => {
  const run = begin(newProfile(), 'carrier', 53),
    spec = plan(run),
    game = new Armada(spec);
  const log = [];
  for (let i = 0; i < 810; i++) {
    const command = {
      0: 'ability',
      1: 'dart',
      4: { group: 'maul', command: 'rally' },
      300: { group: 'dart', command: [34, 2, 4] },
      419: { group: 'maul', command: 'engage' },
    }[i];
    if (command) {
      assert.ok(game.issue(command));
      log.push([i, command]);
    }
    if (i === 40) {
      assert.equal(game.orders.maul, 'rally');
      assert.equal(game.orders.dart, 'engage');
      assert.equal(game.fleets[0].length, 84);
    }
    game.step();
  }
  assert.ok(game.markers.dart);
  const restored = resumeBattle(spec, JSON.parse(JSON.stringify(log)), game.ticks);
  for (const b of [game, restored]) for (let i = 0; i < 110; i++) b.step();
  assert.deepEqual(restored.markers, {});
  assert.equal(restored.charge, game.charge);
  assert.deepEqual(restored.caps, game.caps);
  const state = (b) => b.ships.map((s) => [s.x, s.y, s.z, s.hull, s.shield, s.alive, s.type]);
  assert.deepEqual(state(restored), state(game));
});
test('Each hull has a distinct ability and cooldown. Foundry charges only on successful launches', () => {
  for (const kind of ['bastion', 'carrier', 'lance']) {
    const b = new Armada(skirmishPlan(117, 72, kind));
    const start = b.charge,
      enemy = b.caps[1].hull;
    assert.equal(b.issue('maul'), false);
    assert.equal(b.charge, start);
    assert.ok(b.issue('dart'));
    assert.ok(b.issue('ability'));
    assert.equal(b.issue('ability'), false);
    if (kind === 'carrier') assert.equal(b.fleets[0].length, 84);
    if (kind === 'bastion') assert.ok(b.caps[0].barrier);
    if (kind === 'lance') assert.equal(enemy - b.caps[1].hull, 30);
  }
});
test('Skirmish supports all fleet sizes and refuses extra wings at capacity', () => {
  for (const n of [18, 72, 144, 288]) {
    const b = new Armada(skirmishPlan(117, n));
    assert.deepEqual(
      b.fleets.map((f) => f.length),
      [n, n],
    );
    b.step();
    if (n === 288) {
      assert.equal(b.issue('dart'), false);
      assert.equal(b.charge > 30, true);
    }
  }
});
test('Run rewards and research persist once. Lost wings stay lost. Elite routes grant a second pick', () => {
  const profile = newProfile();
  assert.equal(begin(profile, 'lance', 53), null);
  const run = begin(profile, 'bastion', 53);
  const b = new Armada(plan(run));
  for (const s of b.wings[0].members) s.alive = false;
  b.caps[1].hull = 0;
  b.caps[1].alive = false;
  b.step();
  assert.ok(bank(profile, run, b));
  assert.ok(!bank(profile, run, b));
  assert.ok(!run.wings.some((w) => w.id === 0));
  assert.ok(run.wings.find((w) => w.id === 1).rank === 1);
  assert.ok(improve(profile, 'drive'));
  assert.equal(plan(run).income, 2);
  assert.equal(improve(profile, 'drive'), false);
  assert.ok(choose(run, run.choices[0]));
  assert.equal(routes(run).length, 2);
  launch(run, 1);
  const elite = new Armada(plan(run));
  elite.hit(elite.caps[1], 0, 1000);
  elite.step();
  bank(profile, run, elite);
  assert.equal(run.picks, 2);
  const pick = run.choices[0];
  choose(run, pick);
  assert.equal(choose(run, pick), false);
  assert.equal(run.phase, 'salvage');
  choose(run, run.choices[0]);
  assert.equal(run.phase, 'route');
  launch(run, 0);
  const loss = new Armada(plan(run));
  loss.hit(loss.caps[0], 1, 1000);
  loss.step();
  bank(profile, run, loss);
  assert.equal(run.phase, 'defeat');
  assert.equal(profile.clears, 2);
  const next = begin(profile, 'lance', 117);
  assert.equal(next.hp, HULLS.lance.hp);
  assert.equal(plan(next).income, 2.4);
  assert.equal(next.mods.length, 0);
});
test('A complete expedition can reach and defeat Eclipse under real simulation', () => {
  const profile = newProfile(),
    run = begin(profile, 'bastion', 5317);
  while (run.phase === 'battle') {
    const b = new Armada(plan(run));
    while (!b.outcome && b.ticks < 4501) {
      if (b.ticks % 30 === 0) {
        if (b.time >= 5) b.issue('ability');
        b.issue(b.time < 14 ? 'maul' : 'dart');
      }
      b.step();
    }
    assert.ok(b.outcome);
    assert.ok(b.ships.every((s) => Number.isFinite(s.x + s.y + s.z + s.hull + s.shield)));
    assert.ok(bank(profile, run, b));
    if (run.phase === 'salvage') {
      const keys = [
        'cascade',
        'foundry',
        'repair',
        'maul',
        'armor',
        'echo',
        'dart',
        'reactor',
        'overdrive',
        'veterans',
        'wisp',
        'lattice',
      ];
      choose(
        run,
        keys.find((k) => run.choices.includes(k)),
      );
      launch(run, 0);
    }
  }
  assert.equal(run.phase, 'victory');
  assert.equal(run.history.length, SECTORS);
  assert.equal(profile.wins, 1);
  assert.equal(run.match.kind, 'eclipse');
});
test('Repeat production spends available charge, survives replay and can be turned off', () => {
  const spec = skirmishPlan(16, 18, 'bastion');
  const b = new Armada(spec);
  assert.ok(b.issue({ auto: 'maul' }));
  assert.equal(b.issue({ auto: 'invalid' }), false);
  for (let i = 0; i < 320; i++) b.step();
  assert.equal(b.serial, 4);
  assert.equal(b.wings.at(-1).type, 'maul');
  assert.ok(b.charge < 5);
  const saved = resumeBattle(spec, [[0, { auto: 'maul' }]], b.ticks);
  assert.deepEqual([saved.auto, saved.serial, saved.charge], [b.auto, b.serial, b.charge]);
  assert.ok(b.issue({ auto: 'off' }));
  b.charge = 100;
  b.step();
  assert.equal(b.serial, 4);
});
test('A wiped wing frees a berth at maximum fleet size and stays in the loss count', () => {
  const b = new Armada(skirmishPlan(42, 288, 'carrier'));
  assert.ok(!b.issue('ability'));
  for (const s of b.wings[0].members) s.alive = false;
  b.step();
  assert.ok(b.issue('ability'));
  assert.equal(b.fleets[0].length, 288);
  assert.equal(b.ships.filter((s) => !s.alive).length, 6);
  assert.equal(new Set(b.ships.map((s) => s.id)).size, b.ships.length);
  assert.equal(b.issue('dart'), false);
});
test('A finishing Sun lance resolves immediately on a command tick', () => {
  const b = new Armada(skirmishPlan(42, 18, 'lance'));
  b.caps[1].hull = 30;
  assert.ok(b.issue('ability'));
  assert.equal(b.outcome.winner, 0);
  assert.equal(b.outcome.reason, 'flagship');
  assert.equal(b.issue('dart'), false);
});
