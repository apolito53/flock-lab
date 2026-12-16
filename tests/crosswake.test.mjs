import assert from 'node:assert/strict';
import test from 'node:test';
import { STEP } from '../experiments/3d-flocking/swarm.mjs';
import { Battle, FORMATIONS, WING_SIZE } from '../experiments/fleet-combat/battle.mjs';

test('Resizing keeps the seed and rebuilds complete wings on both sides', () => {
  const battle = new Battle();
  const seed = battle.seed;
  assert.equal(battle.size, 144);
  for (const { size } of FORMATIONS) {
    battle.step();
    battle.reset(undefined, size);
    assert.equal(battle.seed, seed);
    assert.equal(battle.ticks, 0);
    assert.equal(new Set(battle.ships.map((s) => s.id)).size, size * 2);
    for (const [side, fleet] of battle.fleets.entries()) {
      const wings = battle.wings.filter((wing) => wing.side === side);
      assert.equal(fleet.length, size);
      assert.ok(wings.every((wing) => wing.members.length === WING_SIZE));
      assert.deepEqual(new Set(wings.flatMap((wing) => wing.members)), new Set(fleet));
    }
  }
  assert.throws(() => battle.reset(1, 25), RangeError);
  assert.equal(battle.seed, seed);
});

function firstPass(battle) {
  battle.issue('split');
  for (let i = 0; i < 240; i++) battle.step();
  return battle.ships.map((s) => [s.x, s.y, s.z, s.hull, s.shield, s.alive]);
}

for (const { size } of FORMATIONS) {
  test(`${size} per side replays the opening and resolves with accurate totals`, () => {
    const battle = new Battle(5317, size);
    const opening = firstPass(battle);
    battle.reset();
    assert.equal(battle.size, size);
    assert.equal(battle.order, 'engage');
    assert.equal(battle.shots.length + battle.flashes.length, 0);
    assert.deepEqual(firstPass(battle), opening);
    battle.issue('engage');
    const maxTicks = Math.ceil(battle.roundLimit / STEP);
    while (!battle.outcome && battle.ticks < maxTicks) battle.step();
    assert.ok(battle.outcome);
    assert.deepEqual(
      battle.outcome.counts,
      [0, 1].map((side) => battle.ships.filter((s) => s.side === side && s.alive).length),
    );
  });
}
