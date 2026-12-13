import type {
  DeepSpaceContact,
} from '../sim/deepSpace.ts';
import {
  megaStructureParts,
} from '../sim/megaStructures.ts';
import type {
  FloorTile,
  Rectangle,
} from '../sim/ship.ts';
import {
  stellarObjectsInBounds,
} from '../sim/spaceBiomes.ts';
import {
  paintDeepFauna,
} from './deepSpaceFauna.ts';
import {
  paintDeepEncounter,
} from './deepSpacePhenomena.ts';
import {
  paintDeepStructure,
  paintStellarObject,
} from './deepSpaceStructures.ts';
import type {
  Surface,
} from './pixels.ts';

export type DeepSpaceView = {
  readonly bounds: Rectangle;
  readonly toViewport: (world: FloorTile) => FloorTile;
  readonly zoom: number;
  readonly time: number;
  readonly reduced: boolean;
  readonly legacyRuinCharted?: boolean;
  readonly contacts: readonly DeepSpaceContact[];
};

function visible(c: Surface, point: FloorTile, extent: number): boolean {
  return (
    point.x + extent >= 0 &&
    point.y + extent >= 0 &&
    point.x - extent <= c.canvas.width &&
    point.y - extent <= c.canvas.height
  );
}

function attached(contact: DeepSpaceContact): boolean {
  return contact.kind === 'fauna' && contact.state === 'attached';
}

function paintContact(c: Surface, view: DeepSpaceView, contact: DeepSpaceContact): void {
  if (!contact.visible) return;
  const point = view.toViewport(contact.position);
  const radius = Math.max(contact.kind === 'fauna' ? 6 : 8, contact.radius * view.zoom);
  if (!visible(c, point, radius * 1.3)) return;
  if (contact.kind === 'fauna') paintDeepFauna(c, contact, point, radius, view.time, view.reduced);
  else paintDeepEncounter(c, contact, point, radius, view.time, view.reduced);
}

export function paintDeepSpaceBackground(c: Surface, view: DeepSpaceView): void {
  for (const object of stellarObjectsInBounds(view.bounds)) {
    const point = view.toViewport(object.position);
    const radius = Math.max(2, object.radius * view.zoom);
    if (visible(c, point, radius * 1.48))
      paintStellarObject(c, object, point, radius, view.reduced);
  }
  for (const contact of view.contacts) {
    if (contact.type === 'movingStars') paintContact(c, view, contact);
  }
}

export function paintDeepSpace(c: Surface, view: DeepSpaceView): void {
  for (const module of megaStructureParts(view.bounds, view.legacyRuinCharted)) {
    const point = view.toViewport(module.position);
    if (visible(c, point, Math.max(4, module.radius * view.zoom))) {
      paintDeepStructure(c, module, point, view.zoom, view.time, view.reduced);
    }
  }
  for (const contact of view.contacts) {
    if (!attached(contact) && contact.type !== 'movingStars') paintContact(c, view, contact);
  }
}

export function paintDeepSpaceAttachedFauna(c: Surface, view: DeepSpaceView): void {
  for (const contact of view.contacts) {
    if (attached(contact)) paintContact(c, view, contact);
  }
}
