import type {
  BlueprintPlacement,
} from './constructionLayout.ts';
import type {
  CrewSession,
} from './session.ts';
import type {
  FloorTile,
} from './ship.ts';

export class BlueprintEditor {
  private readonly session: CrewSession;
  private orderId: string | null = null;
  private placement: BlueprintPlacement | null = null;

  constructor(session: CrewSession) {
    this.session = session;
  }

  get active(): boolean {
    return this.orderId !== null && this.placement !== null;
  }
  get id(): string | null {
    return this.orderId;
  }
  get preview() {
    return this.orderId && this.placement
      ? this.session.blueprintPreview(this.orderId, this.placement)
      : null;
  }
  get corridor(): boolean {
    return this.placement?.lane !== undefined;
  }

  get description(): string {
    const placement = this.placement;
    if (!placement) return '';
    const lane = placement.lane === undefined ? '' : ` · Lane ${placement.lane + 1}`;
    return `${placement.x}, ${placement.y} · ${placement.rotation}° · ${placement.mirrored ? 'Mirrored' : 'Normal'}${lane} · ${this.preview?.valid ? 'Valid' : 'Invalid'}`;
  }

  begin(id: string): boolean {
    const row = this.session.buildRows.find((entry) => entry.id === id);
    if (!row || row.locked) return false;
    const placement = this.session.suggestBlueprint(id);
    if (!placement) return false;
    this.orderId = id;
    this.placement = placement;
    return true;
  }

  point(tile: FloorTile): void {
    if (!this.placement) return;
    if (this.corridor) {
      const port = this.session.corridorHatches
        .toSorted(
          (a, b) => Math.hypot(a.x - tile.x, a.y - tile.y) - Math.hypot(b.x - tile.x, b.y - tile.y),
        )
        .at(0);
      if (port) this.placement = { ...this.placement, ...port };
      return;
    }
    this.placement = {
      ...this.placement,
      x: Math.max(this.session.starterDeck ? -24 : 0, Math.min(96, Math.round(tile.x))),
      y: Math.max(
        this.session.starterDeck ? -24 : -2,
        Math.min(this.session.starterDeck ? 64 : 32, Math.round(tile.y)),
      ),
    };
  }

  nudge(dx: number, dy: number): void {
    const placement = this.placement;
    if (!placement) return;
    if (this.corridor) {
      const port = this.session.corridorHatches
        .filter((point) => (point.x - placement.x) * dx + (point.y - placement.y) * dy > 0)
        .toSorted(
          (a, b) =>
            Math.hypot(a.x - placement.x, a.y - placement.y) -
            Math.hypot(b.x - placement.x, b.y - placement.y),
        )
        .at(0);
      if (port) this.placement = { ...placement, ...port };
      return;
    }
    this.point({ x: placement.x + dx, y: placement.y + dy });
  }

  rotate(): void {
    if (!this.placement) return;
    const rotation = ((this.placement.rotation + 90) % 360) as BlueprintPlacement['rotation'];
    this.placement = { ...this.placement, rotation };
  }

  mirror(): void {
    if (this.placement) this.placement = { ...this.placement, mirrored: !this.placement.mirrored };
  }

  swapLane(): void {
    if (this.placement?.lane === undefined) return;
    this.placement = { ...this.placement, lane: this.placement.lane === 0 ? 1 : 0 };
  }

  confirm(): boolean {
    if (
      !this.orderId ||
      !this.placement ||
      !this.session.placeBlueprint(this.orderId, this.placement)
    )
      return false;
    this.cancel();
    return true;
  }

  cancel(): void {
    this.orderId = null;
    this.placement = null;
  }
}
