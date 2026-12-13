import {
  expect,
  test,
} from 'vitest';

import {
  createStarterHome,
} from '../src/content/home.ts';
import {
  buildCatalog,
  type BuildKind,
  buildMaterial,
  buildQuantity,
} from '../src/sim/buildQueue.ts';
import {
  Inventory,
} from '../src/sim/inventory.ts';
import {
  materialCost,
  materialCostDescription,
  materialShortage,
} from '../src/sim/materialCost.ts';
import {
  CrewSession,
} from '../src/sim/session.ts';

test('cost projections count only unreserved stock and distinguish secured and free work', () => {
  const inventory = new Inventory({ ironOre: 0, ironBar: 3 });
  expect(inventory.reserve('other', 'ironBar', 2)).toBe(true);
  const cost = materialCost(inventory, 'ironBar', 3);
  expect(cost.available).toBe(1);
  expect(materialShortage(cost)).toBe(true);
  expect(materialCostDescription(cost)).toBe('3 Iron bar required · 1 available');
  expect(materialShortage(materialCost(inventory, 'ironBar', 3, true))).toBe(false);
  expect(materialCostDescription(materialCost(inventory, 'scrap', 0))).toBe(
    'No materials required',
  );
  expect(inventory.view('ironBar')).toEqual({ total: 3, reserved: 2, available: 1 });
});

test('starter action costs come from the actual construction and restoration recipes', () => {
  const session = new CrewSession(createStarterHome(), undefined, 0);
  for (const kind of Object.keys(buildCatalog) as BuildKind[]) {
    const cost = session.buildCosts[kind];
    expect(cost.material).toBe(buildMaterial(kind));
    expect(cost.quantity).toBe(buildQuantity(kind));
  }
  expect(session.roomReadout('storage').cost.quantity).toBe(0);
  expect(session.roomReadout('pip').cost).toMatchObject({ material: 'ironBar', quantity: 3 });
  expect(session.roomReadout('makerLab').cost).toMatchObject({ material: 'ironBar', quantity: 2 });
  expect(session.buildCosts.hullRoom).toMatchObject({ material: 'metalPlate', quantity: 3 });
  expect(session.buildCosts.droneDock).toMatchObject({ material: 'mechanicalPart', quantity: 2 });
});
