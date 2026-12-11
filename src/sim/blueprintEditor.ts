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
  get description(): string {
    const placement = this.placement;
    if (!placement) return '';
    return `${placement.x}, ${placement.y} · ${placement.rotation}° · ${placement.mirrored ? 'Mirrored' : 'Normal'} · ${this.preview?.valid ? 'Valid' : 'Invalid'}`;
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
    this.placement = {
      ...this.placement,
      x: Math.max(0, Math.min(96, Math.round(tile.x))),
      y: Math.max(-2, Math.min(32, Math.round(tile.y))),
    };
  }

  nudge(dx: number, dy: number): void {
    if (this.placement) this.point({ x: this.placement.x + dx, y: this.placement.y + dy });
  }

  rotate(): void {
    if (!this.placement) return;
    const rotation = ((this.placement.rotation + 90) % 360) as BlueprintPlacement['rotation'];
    this.placement = { ...this.placement, rotation };
  }

  mirror(): void {
    if (this.placement) this.placement = { ...this.placement, mirrored: !this.placement.mirrored };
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
