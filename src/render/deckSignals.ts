import type {
  ProductionOrder,
} from '../sim/production.ts';
import type {
  Fixture,
  FloorTile,
  Ship,
} from '../sim/ship.ts';
import type {
  Hotspot,
} from './fixtures.ts';
import type {
  Surface,
} from './pixels.ts';

export type DeckSignal = {
  readonly target: { roomId: string } | { fixtureId: Fixture['id'] };
  readonly state: 'restore' | 'blocked' | 'queued' | 'ready';
  readonly label: string;
  readonly progress?: number;
};

type RoomStatus = {
  locked: boolean;
  supported: boolean;
  canOrder: boolean;
  queued: boolean;
  name: string;
  progress: number;
};

export function readDeckSignals(
  ship: Ship,
  roomStatus: (id: string) => RoomStatus,
  orders: readonly ProductionOrder[],
): DeckSignal[] {
  const signals: DeckSignal[] = [];
  for (const room of ship.rooms) {
    if (!ship.lockedRooms?.has(room.id)) continue;
    const status = roomStatus(room.id);
    if (!status.locked || !status.supported) continue;
    signals.push({
      target: { roomId: room.id },
      state: status.queued ? 'queued' : status.canOrder ? 'restore' : 'blocked',
      label: `${status.queued ? 'Restoring' : 'Restore'} ${status.name}`,
      progress: status.progress,
    });
  }
  const ready = new Set<string>(
    orders.filter((order) => order.status === 'ready-output').map((order) => order.stationId),
  );
  for (const fixture of ship.fixtures) {
    if (!ready.has(fixture.id)) continue;
    signals.push({
      target: { fixtureId: fixture.id },
      state: 'ready',
      label: `${fixture.machine?.name ?? (fixture.id === 'furnace' ? 'Smelter' : fixture.id)}: output ready`,
    });
  }
  return signals;
}

export type SignalArea = Hotspot & { label: string; signal: DeckSignal };

export function deckSignalAreas(
  ship: Ship,
  signals: readonly DeckSignal[],
  project: (tile: FloorTile) => FloorTile,
): SignalArea[] {
  return signals.flatMap((signal) => {
    const target = signal.target;
    const item =
      'roomId' in target
        ? ship.rooms.find((room) => room.id === target.roomId)
        : ship.fixtures.find((fixture) => fixture.id === target.fixtureId);
    if (!item) return [];
    const point = project({ x: item.x + item.width / 2, y: item.y + item.height / 2 });
    return [
      {
        x: point.x - 22,
        y: point.y - 22,
        width: 44,
        height: 44,
        ...('roomId' in target
          ? { action: 'room' as const, roomId: target.roomId }
          : { action: 'select' as const, fixture: item as Fixture }),
        label: signal.label,
        signal,
      },
    ];
  });
}

export function paintDeckSignals(
  c: Surface,
  areas: readonly SignalArea[],
  time: number,
  reducedEffects: boolean,
): void {
  c.save();
  for (const area of areas) {
    const { signal } = area;
    const x = area.x + 22;
    const y = area.y + 22;
    const ready = signal.state === 'ready';
    const color = ready ? '#83f7b4' : signal.state === 'blocked' ? '#f1bf78' : '#93d9ef';
    if (ready) {
      c.globalAlpha = reducedEffects ? 0.3 : 0.2 + (Math.sin(time * 3) + 1) * 0.16;
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, 21, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;
    }
    c.fillStyle = '#10212bf2';
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, 13, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    if (ready) {
      c.moveTo(x - 6, y);
      c.lineTo(x - 1, y + 5);
      c.lineTo(x + 7, y - 5);
    } else {
      // Open-ended spanner, readable without a platform-dependent emoji font.
      c.moveTo(x - 6, y + 7);
      c.lineTo(x + 2, y - 1);
      c.moveTo(x + 1, y - 7);
      c.lineTo(x - 1, y - 3);
      c.lineTo(x + 3, y + 1);
      c.lineTo(x + 7, y - 1);
    }
    c.stroke();
    if (signal.state === 'queued') {
      c.strokeStyle = '#35525f';
      c.beginPath();
      c.arc(x, y, 17, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = color;
      c.beginPath();
      c.arc(
        x,
        y,
        17,
        -Math.PI / 2,
        -Math.PI / 2 + Math.max(0, Math.min(1, signal.progress ?? 0)) * Math.PI * 2,
      );
      c.stroke();
    }
  }
  c.restore();
}
