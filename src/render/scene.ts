import {
  expansionPorts,
  stationsFor,
} from '../content/home.ts';
import {
  ShipAudio,
} from '../platform/shipAudio.ts';
import type {
  DeepSpaceContact,
} from '../sim/deepSpace.ts';
import type {
  DeepSpaceExpedition,
} from '../sim/deepSpaceExpedition.ts';
import {
  droneDockExterior,
} from '../sim/droneDock.ts';
import type {
  ElliePlayVisual,
} from '../sim/elliePlay.ts';
import {
  computerSprite,
  terminalAvailable,
} from '../sim/equipment.ts';
import type {
  EvaVisuals,
} from '../sim/evaMission.ts';
import type {
  GameFeedback,
} from '../sim/gameFeedback.ts';
import type {
  HumanoidBot,
} from '../sim/humanoidBot.ts';
import type {
  MaterialId,
} from '../sim/inventory.ts';
import {
  type Journey,
} from '../sim/journey.ts';
import type {
  PhysicalMining,
} from '../sim/physicalMining.ts';
import type {
  RewardPayoffs,
} from '../sim/rewardPayoffs.ts';
import {
  contains,
  type Fixture,
  type FloorTile,
  type Rectangle,
} from '../sim/ship.ts';
import {
  type BowCannonId,
  collisionParts,
  isBowCannonId,
  miningRoomControls,
  shipAnchorFor,
  type ShipTurn,
  solarPositionFor,
  sternOffsetFor,
  tilePosition,
} from '../sim/shipGeometry.ts';
import {
  biomeAt,
} from '../sim/spaceBiomes.ts';
import type {
  PipPose,
} from '../sim/transportBot.ts';
import {
  spaceTargets,
  type Universe,
} from '../sim/universe.ts';
import {
  type GameState,
} from '../sim/world.ts';
import {
  paintBridge,
  paintBridgeDisplays,
  paintBridgeFixture,
} from './bridge.ts';
import {
  paintCabin,
} from './cabin.ts';
import {
  screenPoint,
  ShipCamera,
} from './camera.ts';
import {
  connectCamera,
} from './cameraInput.ts';
import {
  celCacheScale,
  celEnabled,
  celSceneCacheScale,
  celSprite,
  paintCelBridge,
  paintCelFixture,
  paintCelFloor,
  paintCelHull,
  paintCelRoomLights,
} from './celArt.ts';
import {
  type BlueprintVisual,
  expandedSceneSize,
  paintBlueprint,
} from './construction.ts';
import {
  type SpriteSet,
} from './crew.ts';
import {
  type ActorPose,
  CrewMotion,
  directionRow,
  type Facing,
} from './crewMotion.ts';
import {
  paintAt,
  paintFloor,
  position,
  tile,
} from './deck.ts';
import {
  type DeckSignal,
  deckSignalAreas,
  paintDeckSignals,
} from './deckSignals.ts';
import {
  paintDeepSpace,
  paintDeepSpaceAttachedFauna,
  paintDeepSpaceBackground,
} from './deepSpaceArt.ts';
import {
  depthOrder,
  type DrawItem,
  intersects,
} from './depth.ts';
import {
  paintDomesticFixture,
  paintTelevision,
} from './domestic.ts';
import {
  drawPlayingEllie,
  elliePlayAnchor,
  elliePlayLift,
  elliePlayShift,
} from './elliePlay.ts';
import {
  drawReverseThruster,
  drawSingleSolar,
  drawStern,
} from './engines.ts';
import {
  drawEvaCargo,
  drawEvaCrew,
  evaFacing,
  paintEvaAirlock,
  paintEvaFloor,
  paintEvaInnerDoor,
  paintEvaLocker,
  paintEvaOre,
  paintEvaSolarDamage,
  paintEvaTether,
} from './eva.ts';
import {
  EvaMotionView,
} from './evaMotion.ts';
import {
  FeedbackEffects,
} from './feedbackEffects.ts';
import {
  barriers,
  emit,
  type Hotspot,
  illuminate,
  interactiveAreas,
  lightingDefinition,
  type Part,
  placeParts,
  type Power,
} from './fixtures.ts';
import {
  easeHeading,
  FlightView,
  rotateAround,
} from './flightView.ts';
import {
  GpuLighting,
} from './gpuLighting.ts';
import {
  actorFeet,
  doorFrame,
  paintHull,
  railCenters,
} from './hull.ts';
import {
  paintHumanoid,
} from './humanoid.ts';
import {
  paintFurnaceHeat,
  paintIndustrySprite,
} from './industrySprites.ts';
import {
  lightingRegions,
} from './light.ts';
import {
  paintMagneticField,
} from './magneticField.ts';
import {
  miningExteriorBounds,
  paintBowMiningCannon,
  paintCannonMount,
  paintMagnetFloor,
  paintMagneticReceiver,
  paintMiningExterior,
} from './miningEquipment.ts';
import {
  approvedWalkCycles,
  approvedWalkFrames,
  drawActor,
  drawCarriedMaterial,
  drawSeatedPilot,
  restingHead,
} from './people.ts';
import {
  block,
  layer,
  type Surface,
} from './pixels.ts';
import {
  paintRestorationFixture,
} from './restoration.ts';
import {
  paintAdmiration,
  paintKeepsakeShelf,
  paintRewardFittings,
  reactionAge,
} from './rewardDetails.ts';
import {
  paintRoof,
} from './roof.ts';
import {
  paintGrid,
  paintRoute,
} from './route.ts';
import {
  SceneRenderer,
} from './sceneRenderer.ts';
import {
  paintSelection,
  paintSelectionCorners,
} from './selection.ts';
import {
  drawStarfield,
  paintPlanet,
} from './space.ts';
import {
  paintFrozenSeed,
  paintMiningImpact,
  paintSpaceObject,
  paintTargetHealth,
  spaceObjectExtent,
  spaceObjectPadding,
  spaceObjectRadius,
} from './spaceObjects.ts';
import {
  type BatteryGauges,
  paintCockpitPlants,
  paintEllieSleepMarks,
  paintGreenhouseGlass,
  paintSleepingEllie,
  paintStarterBattery,
  paintStarterCoffinDisplay,
  paintStarterFixture,
  paintStarterFixtureLights,
  paintStarterFloor,
  paintStarterProbe,
  paintStarterProbeHatch,
  paintStarterRoomLights,
  paintStarterSeated,
  paintStarterSleeping,
  paintStarterTelevision,
} from './starterDeckArt.ts';
import {
  paintWeld,
  paintWorkProgress,
} from './workEffects.ts';

export type SceneOptions = {
  feedback?: GameFeedback;
  rewardPayoffs?: RewardPayoffs;
  manualFlight?: boolean;
  power: Power;
  battery?: BatteryGauges | null;
  ambient: number;
  reducedEffects?: boolean;
  advancedLighting?: boolean;
  roofEnabled?: boolean;
  route: FloorTile[] | null;
  showRoute: boolean;
  grid: boolean;
  highlight: Fixture | undefined;
  selected: boolean;
  ellieFeet?: FloorTile;
  ellieSleeping?: boolean;
  ellieDirection?: Facing;
  elliePlay?: ElliePlayVisual | undefined;
  pcLevel?: number;
  plantsReady?: boolean;
  greenhouseLevel?: number;
  miningRange?: 'cannon' | 'collector';
  selectedBow?: BowCannonId | null;
  carriedMaterial?: MaterialId | null;
  carriedFood?: boolean;
  furnaceWorking?: boolean;
  workingFurnaces?: readonly string[];
  deckSignals?: readonly DeckSignal[];
  robots?: readonly {
    identity?: string | undefined;
    id: string;
    kind: string;
    feet: FloorTile;
    direction: Facing;
    pose: PipPose;
    cargo: MaterialId | null;
  }[];
  botFeet?: FloorTile;
  botDamaged?: boolean;
  botCarried?: boolean;
  botCharging?: boolean;
  collectorBlocked?: boolean;
  botDirection?: Facing;
  botCargo?: MaterialId | null;
  botActivity?: PipPose;
  humanoid?: HumanoidBot;
  humanoidDamaged?: boolean;
  humanoidActive?: boolean;
  televisionActive?: boolean;
  blueprints?: readonly BlueprintVisual[];
  buildingProgress?: number;
  restorationAccess?: string;
  restorationWeld?: { progress: number };
  solarEnabled?: boolean;
  flightPosition?: FloorTile;
  deepSpace?: DeepSpaceExpedition;
  flightRoute?: readonly FloorTile[];
  shipHeading?: ShipTurn;
  flightThrust?: FloorTile;
  flightOrbit?: { id: string; radius: number } | null;
  mining?: PhysicalMining;
  eva?: EvaVisuals;
  evaMode?: boolean;
  evaSolarDamaged?: boolean;
  probeFloorOpen?: boolean;
  probePosition?: FloorTile;
  dronePosition?: FloorTile;
  drones?: readonly {
    id: string;
    identity?: string | undefined;
    kind: string;
    position: FloorTile | null;
  }[];
  probeCradle?: 'probeCradle' | 'advancedProbeCradle';
  universe?: Universe;
  pilotSeated?: boolean;
  coffinFound?: boolean;
  coffinItems?: number;
  asteroidOre?: number;
  wreckSalvaged?: boolean;
  salvageReady?: boolean;
};

function paintRange(
  c: Surface,
  point: FloorTile,
  radius: number,
  start: number | null,
  color: string,
  fill: string,
): void {
  c.save();
  c.beginPath();
  c.arc(point.x, point.y, radius, start ?? 0, start === null ? 2 * Math.PI : start + Math.PI);
  c.fillStyle = fill;
  c.fill();
  c.beginPath();
  c.arc(point.x, point.y, radius, 0, 2 * Math.PI);
  c.lineWidth = 2;
  c.strokeStyle = color;
  c.setLineDash([6, 4]);
  c.stroke();
  c.restore();
}

function prepareGreenhouse(world: GameState) {
  const room = world.starterDeck ? world.rooms.find((entry) => entry.id === 'kitchen') : undefined;
  if (!room) return undefined;
  const hatch = world.doors
    .flatMap((door) => (door.roomIds.includes(room.id) ? door.tiles : []))
    .find((point) => point.y === room.y - 1);
  const hatchColumn = hatch ? hatch.x - room.x : undefined;
  const glow = layer(room.width * tile, tile);
  glow.translate(0, tile);
  paintGreenhouseGlass(glow, room, hatchColumn, true);
  return { room, hatchColumn, glow: glow.canvas };
}

function paintDeck(
  c: Surface,
  world: GameState,
  art: SpriteSet,
  evaMode: boolean,
  greenhouse: ReturnType<typeof prepareGreenhouse>,
) {
  const illustrated = celEnabled(art.equipment);
  for (const room of world.rooms) {
    paintAt(c, room, () => {
      if (illustrated) {
        paintCelFloor(c, room, art.equipment);
        return;
      }
      if (evaMode && !world.starterDeck && room.id === 'airlock')
        paintEvaFloor(c, room, art.equipment);
      else paintFloor(c, room, art.equipment);
      if (world.starterDeck) paintStarterFloor(c, room);
      if (room.id === 'smelter' || room.id === 'engine') {
        for (const dot of [3, 8, 12]) {
          block(c, 10, dot, 32, 2, '#17131c');
          block(c, 12, dot, 30, 1, '#885036');
        }
        for (const x of [13, 28, 34]) {
          block(c, x, 2, 2, 13, '#2b2020');
          block(c, x, 2, 1, 13, '#b87750');
        }
        block(c, 62, 3, 11, 7, '#1a1118');
        block(c, 63, 4, 9, 5, '#63524a');
        block(c, 65, 6, 4, 2, '#ddd399');
      }
    });
  }
  if (illustrated) paintCelHull(c, world, art.equipment);
  else paintHull(c, world, art.equipment);
  const dock = droneDockExterior(world, { x: 0, y: 0 });
  if (dock) {
    const frame = tilePosition(dock.hatch);
    block(c, frame.x + 2, frame.y + 2, 12, 12, '#2c2a34');
    block(c, frame.x + 3, frame.y + 3, 10, 10, '#82776b');
    block(c, frame.x + 5, frame.y + 5, 6, 6, '#1a2228');
    block(c, frame.x + 6, frame.y + 7, 4, 2, '#c7a169');
  }
  if (greenhouse) {
    const { room, hatchColumn } = greenhouse;
    paintAt(c, room, () => {
      if (!celSprite(c, art.equipment, 'celStructure:5', 0, -21, room.width * tile, 22))
        paintGreenhouseGlass(c, room, hatchColumn);
    });
  }
  for (const port of expansionPorts(world)) {
    if (port.undeveloped && !port.roomId.startsWith('cross-')) continue;
    const at = position(port.tile);
    block(c, at.x + 1, at.y + 2, 14, 12, '#151218');
    block(c, at.x + 2, at.y + 3, 12, 10, '#6e5141');
    block(c, at.x + 3, at.y + 4, 10, 1, '#b08962');
    block(c, at.x + 7, at.y + 5, 2, 6, '#30232b');
    block(c, at.x + 5, at.y + 11, 6, 1, '#c68b4e');
  }
  const bridge = world.rooms.find((room) => room.id === 'cockpit');
  if (bridge)
    paintAt(c, bridge, () => {
      if (illustrated && bridge.roundedBow) paintCelBridge(c, bridge, art.equipment);
      else paintBridge(c, art.equipment, bridge, world.starterDeck === true);
      if (world.starterDeck) paintCockpitPlants(c, bridge);
    });
}

function powered(
  c: Surface,
  world: GameState,
  power: Power,
  time: number,
  reducedEffects: boolean,
  art: SpriteSet,
) {
  for (const room of world.rooms)
    paintAt(c, room, () => {
      const ceiling = power.ceiling && !world.lockedRooms?.has(room.id);
      if (celEnabled(art.equipment)) {
        paintCelRoomLights(c, room, art.equipment, ceiling);
        return;
      }
      if (ceiling && !(world.starterDeck && room.id === 'kitchen'))
        for (const x of railCenters(room)) {
          block(c, x - 7, -7, 14, 3, '#ff903c');
          block(c, x - 6, -6, 12, 1, '#fff1ad');
        }
      if (world.starterDeck) {
        paintStarterRoomLights(c, room, ceiling, power.bridge, time, reducedEffects);
        if (!reducedEffects && ceiling && room.id === 'main-corridor')
          for (let x = 40; x < room.width * tile; x += 67)
            drawVentParticles(c, x, 12, time + x / 93, '#d9ab72', 14, 4);
      }
    });
}

function personShadow(c: Surface, x: number, y: number) {
  block(c, x - 7, y - 2, 14, 4, '#09051088');
  block(c, x - 5, y - 3, 10, 5, '#12090b88');
}
function paintCallum(
  c: Surface,
  art: SpriteSet,
  travel: Journey,
  pose: ActorPose,
  time: number,
  carried: MaterialId | null,
): void {
  const { x, y } = actorFeet(travel.feet);
  personShadow(c, x, y);
  drawActor(c, art.equipment, 'callum', x, y, pose);
  if (carried) {
    drawCarriedMaterial(c, x, y, pose.direction, carried);
    return;
  }
  if (travel.state !== 'arrived') return;
  if (travel.active?.id === 'ellie') {
    const top = y - 35 - Math.round(2 * Math.sin(time * 3));
    for (const [i, n] of [5, 7, 7, 5, 3, 1].entries()) {
      block(c, x - 8 - Math.floor(n / 2), top + i, n, 1, '#ff7975');
    }
    block(c, x - 8, top, 1, 1, '#351d2c');
    block(c, x - 10, top + 1, 1, 1, '#fff2c6');
  }
  if (travel.active?.id === 'coffee') {
    block(c, x + 5, y - 14, 6, 6, '#34202a');
    block(c, x + 6, y - 13, 4, 4, '#ffecc1');
    for (let j = 0; j < 3; j++) {
      const lift = (Math.floor(time * 6) + j * 3) % 10;
      block(c, x + 8 + Math.sin(lift), y - 15 - lift, 1, 2, '#f7ddd1ae');
    }
  }
}

function sleeping(c: Surface, bed: Part, art: SpriteSet, time: number) {
  const x = bed.x + 17;
  const y = bed.y + 9;
  restingHead(c, art.equipment, x, y);
  block(c, x - 7, y + 11, 14, 2, '#e6b278');
  block(c, x - 7, y + 13, 14, 1, '#97613b');
  const rise = Math.floor(time * 6) % 8;
  block(c, x + 7, y - rise, 5, 1, '#fff1b2');
  block(c, x + 7, y + 4 - rise, 5, 1, '#fff1b2');
  for (let k = 1; k <= 3; k++) block(c, x + 11 - k, y - rise + k, 1, 1, '#fff1b2');
}

function drawMachine(
  c: Surface,
  part: Part,
  art: SpriteSet,
  power: Power,
  time: number,
  pcLevel: number,
  available: boolean,
  reducedEffects: boolean,
) {
  if (part.id === 'furnace') {
    for (const [dx, width, tint] of [
      [0, 8, '#1e151b'],
      [1, 6, '#744734'],
      [3, 2, '#b26a35'],
    ] as const)
      block(c, part.x + 32 + dx, part.y - 6, width, 15, tint);
    for (const k of [-7, -3, 5]) {
      block(c, part.x + 31, part.y + k, 10, 3, '#281719');
      block(c, part.x + 32, part.y + k, 8, 1, '#a88b63');
    }
  }
  const image =
    part.id === 'shipComputer'
      ? (art.equipment[computerSprite(pcLevel)] ?? part.image)
      : part.image;
  c.drawImage(image, part.x, part.y);
  if (part.id === 'coffeeMachine') {
    const x = part.x + 3;
    const y = part.y + 10;
    block(c, x, y, 7, 6, '#271821');
    block(c, x + 1, y + 1, 5, 4, '#51404a');
    block(c, x + 2, y + 1, 4, 2, '#1c141a');
    block(c, x + 7, y + 2, 2, 3, '#22161b');
    block(c, x + 12, y + 2, 5, 4, '#d57828');
    block(c, x + 12, y + 2, 5, 2, '#ffc84c');
    block(c, x + 17, y + 3, 1, 2, '#ffe489');
  }
  if (available && power[part.circuit]) {
    emit(c, part, time, art.equipment, pcLevel, reducedEffects);
    if (part.id === 'starterFurnace' && !reducedEffects) {
      drawVentParticles(c, part.x + 37, part.y + 5, time, '#f1b076', 17, 5);
    }
  }
}

type FurnitureLayer = {
  readonly item: Fixture;
  readonly image: HTMLCanvasElement;
  readonly bounds: Rectangle;
  readonly starterArt: boolean;
};

function prepareFurniture(
  item: Fixture,
  art: SpriteSet,
  evaMode: boolean,
  starterDeck: boolean,
): FurnitureLayer {
  const padding = 32;
  const start = position(item);
  const bounds = {
    x: start.x - padding,
    y: start.y - padding,
    width: item.width * tile + padding * 2,
    height: item.height * tile + padding * 2,
  };
  const scale = celEnabled(art.equipment) ? celCacheScale : 1;
  const cached = layer(bounds.width * scale, bounds.height * scale);
  cached.scale(scale, scale);
  cached.translate(padding, padding);
  if (!item.walkable) {
    block(cached, 2, item.height * tile - 4, item.width * tile - 4, 5, '#08070e91');
  }
  if (paintCelFixture(cached, item, art.equipment))
    return { item, image: cached.canvas, bounds, starterArt: true };
  if (starterDeck && item.id === 'pilotSeat' && art.equipment.pilotSeat) {
    cached.drawImage(art.equipment.pilotSeat, -2, 0, 20, 32);
    return { item, image: cached.canvas, bounds, starterArt: true };
  }
  if (starterDeck && paintStarterFixture(cached, item)) {
    return { item, image: cached.canvas, bounds, starterArt: true };
  }
  if (evaMode && item.id === 'evaLocker') {
    paintEvaLocker(cached, art.equipment);
  } else if (item.id === 'garden') {
    const garden = art.equipment.ellieGalley01;
    if (garden) cached.drawImage(garden, 0, -16);
  } else if (item.id === 'console' || item.id === 'chest' || item.id === 'locker') {
    paintBridgeFixture(cached, item.id, art.equipment);
  } else if (item.id === 'childPilotSeat') {
    const seat = art.equipment.pilotSeat;
    if (seat) cached.drawImage(seat, 0, -2, 16, 18);
  } else if (
    !paintRestorationFixture(cached, item, art.equipment) &&
    !paintDomesticFixture(cached, item, art.equipment)
  ) {
    paintCabin(cached, item.id, item.width * tile);
  }
  return { item, image: cached.canvas, bounds, starterArt: false };
}

function drawVentParticles(
  c: Surface,
  x: number,
  y: number,
  time: number,
  color: string,
  reach: number,
  count: number,
): void {
  c.save();
  for (let index = 0; index < count; index++) {
    const age = (time * 0.74 + index / count) % 1;
    const sway = Math.sin(index * 14 + time * 0.6) * (3 + age * 4);
    c.globalAlpha = 0.65 * Math.sin(age * Math.PI);
    block(c, Math.round(x + sway), Math.round(y - age * reach), age < 0.45 ? 2 : 1, 1, color);
  }
  c.restore();
}

function collectorSignal(state: SceneOptions, time: number): 'red' | 'green' | null {
  if (!state.reducedEffects && Math.floor(time * 2) % 2 !== 0) return null;
  if (state.collectorBlocked) return 'red';
  return state.mining?.bufferedCount ? 'green' : null;
}

function paintFixture(
  c: Surface,
  furniture: FurnitureLayer,
  part: Part | undefined,
  art: SpriteSet,
  state: SceneOptions,
  time: number,
  available: boolean,
): void {
  const { item, image, bounds, starterArt } = furniture;
  const mining = state.mining;
  if (item.id === 'collectorIntake' && mining) {
    paintAt(c, item, () =>
      paintMagneticReceiver(c, art.equipment, {
        active: mining.powerAllocation.collector > 0,
        northFacing: mining.collectorNorth,
        enabled: mining.collectorOn,
        scale: mining.visuals?.collector.scale ?? 1,
        early: mining.collector.level < 10,
        signal: collectorSignal(state, time),
      }));
  } else {
    c.drawImage(image, bounds.x, bounds.y, bounds.width, bounds.height);
  }
  paintAt(c, item, () => {
    const payoff = state.rewardPayoffs;
    if (payoff) {
      paintRewardFittings(c, item.width * 16, item.height * 16, payoff.levels[item.id] ?? 1);
      if (item.id === payoff.shelf) paintKeepsakeShelf(c, payoff.keepsakes, item.width * 16);
    }
    if (starterArt) {
      if (!celEnabled(art.equipment))
        paintStarterFixtureLights(
          c,
          item,
          state.power,
          time,
          available,
          !!state.plantsReady,
          !!state.reducedEffects,
          state.greenhouseLevel,
        );
      if (item.id === 'batteryBank' && state.battery) paintStarterBattery(c, state.battery);
      if (available && !state.reducedEffects) {
        if (item.id === 'reactor' && state.power.reactor)
          drawVentParticles(c, item.width * 8 + 9, 15, time, '#8dd6c0', 16, 6);
        else if (item.id === 'collectorIntake' && mining?.powerAllocation.collector)
          drawVentParticles(c, item.width * 8, 10, time, '#88d3bf', 14, 5);
      }
      if (state.probeFloorOpen && item.id === (state.probeCradle ?? 'probeCradle')) {
        paintStarterProbeHatch(c, item);
      }
    } else if (item.id === 'garden') {
      const modular = state.carriedFood !== undefined;
      const plant =
        art.equipment[
          modular
            ? state.plantsReady
              ? 'plantTomatoRipe'
              : 'plantTomatoSprout'
            : state.plantsReady
              ? 'plantDaisyBloom'
              : 'plantSunflowerSprout'
        ];
      if (plant) c.drawImage(plant, 0, -11);
    }
    if (!starterArt && item.id === 'console' && state.power.bridge) paintBridgeDisplays(c, time);
    if (item.id === 'television') {
      const active = !!state.televisionActive && state.power.ceiling;
      if (starterArt) paintStarterTelevision(c, time, active, !!state.reducedEffects);
      else paintTelevision(c, time, active, !!state.reducedEffects);
    }
    if (item.id === 'bunk' && state.ellieSleeping) {
      if (starterArt) paintSleepingEllie(c, art.equipment);
      else {
        const head = art.equipment.ellieIdle;
        if (head) c.drawImage(head, 24, 12, 24, 11, 0, 3, 24, 11);
      }
    }
  });
  if (part && !starterArt) {
    drawMachine(
      c,
      part,
      art,
      state.power,
      time,
      state.pcLevel ?? 1,
      available,
      !!state.reducedEffects,
    );
  }
  if (!available)
    paintAt(c, item, () => {
      if (starterArt) {
        block(c, 25, item.id === 'constructionPc' ? 25 : 5, 2, 2, '#a25d3c');
      } else {
        block(c, 1, 0, item.width * tile - 2, item.height * tile - 1, '#0a0b10d9');
        block(c, 3, 4, 3, 2, '#a25d3c');
      }
    });
}

function depth(
  c: Surface,
  world: GameState,
  parts: ReadonlyMap<Fixture, Part>,
  furniture: readonly FurnitureLayer[],
  visible: Rectangle,
  art: SpriteSet,
  travel: Journey,
  ellie: FloorTile,
  state: SceneOptions,
  time: number,
  callumPose: ActorPose,
  elliePose: ActorPose,
  botPose: ActorPose | undefined,
) {
  for (const fixture of world.fixtures) {
    const route = fixture.machine?.pipeRoute;
    if (!route?.length) continue;
    c.save();
    c.strokeStyle = fixture.machine?.enabled === false ? '#514d4e' : '#7098a1';
    c.lineWidth = 3;
    c.beginPath();
    route.forEach((point, index) => {
      const at = position(point);
      if (index === 0) c.moveTo(at.x + 8, at.y + 8);
      else c.lineTo(at.x + 8, at.y + 8);
    });
    c.stroke();
    c.restore();
  }
  const items: DrawItem[] = furniture
    .filter(
      (entry) =>
        state.coffinFound !== false || entry.item.id !== 'coffin' || world.layoutId === 'home-v4',
    )
    .map((entry) => ({
      depth: position(entry.item).y + entry.item.height * tile,
      bounds: entry.bounds,
      paint: () => {
        if (entry.item.id === 'coffin' && state.coffinFound === false) {
          const crate = art.equipment.loadCrate;
          if (crate)
            paintAt(c, entry.item, () => {
              if (world.starterDeck) {
                c.drawImage(crate, 3, 3);
                c.drawImage(crate, 13, 13);
              } else {
                for (const x of [0, 24, 48]) c.drawImage(crate, x, 16);
              }
            });
        } else
          paintFixture(
            c,
            entry,
            parts.get(entry.item),
            art,
            state,
            time,
            terminalAvailable(world, entry.item.id),
          );
      },
    }));
  const cannon = state.mining && !world.starterDeck ? miningRoomControls(world)?.cannon : undefined;
  if (cannon) {
    items.push({
      depth: cannon.y + cannon.height,
      bounds: cannon,
      paint: () => paintCannonMount(c, cannon, art.equipment),
    });
  }
  for (const robot of state.robots ?? []) {
    const feet = actorFeet(robot.feet);
    const image = art.equipment.pip;
    if (!image) continue;
    items.push({
      depth: feet.y,
      bounds: { x: feet.x - 12, y: feet.y - 24, width: 24, height: 24 },
      paint: () => {
        c.save();
        c.translate(Math.round(feet.x), Math.round(feet.y) - 12);
        c.rotate(
          { south: 0, west: Math.PI / 2, north: Math.PI, east: -Math.PI / 2 }[robot.direction],
        );
        const cheer = reactionAge(state.feedback, robot.id);
        if (cheer !== null && !robot.cargo && robot.pose !== 'move' && !state.reducedEffects)
          c.rotate(cheer * Math.PI * 2);
        const painted = paintIndustrySprite(
          c,
          art.equipment,
          robot.kind,
          -12,
          -12,
          24,
          24,
          1,
          1,
          true,
          robot.identity,
        );
        c.restore();
        if (painted) return;
        const activity = robot.cargo ? 3 : robot.pose === 'move' ? 2 : 0;
        const row = activity * 4 + directionRow(robot.direction);
        const frame = Math.floor(time * 4) % 4;
        personShadow(c, feet.x, feet.y);
        c.drawImage(
          image,
          frame * 24,
          row * 24,
          24,
          24,
          Math.round(feet.x) - 12,
          Math.round(feet.y) - 24,
          24,
          24,
        );
        block(
          c,
          Math.round(feet.x) - 3,
          Math.round(feet.y) - 19,
          5,
          2,
          robot.cargo ? '#e8bd75' : '#8ab3ca',
        );
      },
    });
  }
  if (state.botFeet && botPose) {
    const feet = actorFeet(state.botFeet);
    const image = art.equipment.pip;
    if (image)
      items.push({
        depth: feet.y + (state.botCarried ? 2 : 0),
        bounds: { x: feet.x - 15, y: feet.y - 31, width: 38, height: 34 },
        paint: () => {
          if (!state.botCarried) personShadow(c, feet.x, feet.y);
          const states: readonly PipPose[] = [
            'idle',
            'idle_look',
            'move',
            'carry',
            'wait',
            'inspect',
            'curious',
            'pickup',
            'dropoff',
          ];
          const activity = state.botDamaged
            ? 'idle'
            : state.botCargo
              ? 'carry'
              : botPose.moving
                ? 'move'
                : (state.botActivity ?? 'idle');
          const row = states.indexOf(activity) * 4 + directionRow(botPose.direction);
          const frame = state.botDamaged
            ? 0
            : botPose.moving
              ? botPose.frame
              : Math.floor(time * 4) % 4;
          const x = Math.round(feet.x) - 12 + (state.botCarried ? 8 : 0);
          const y = Math.round(feet.y) - 24 - (state.botCarried ? 6 : 0);
          c.save();
          const cheer = reactionAge(state.feedback, 'primary');
          if (
            cheer !== null &&
            !state.botDamaged &&
            !state.botCargo &&
            !botPose.moving &&
            !state.reducedEffects
          ) {
            c.translate(x + 12, y + 12);
            c.rotate(cheer * Math.PI * 2);
            c.translate(-x - 12, -y - 12);
          }
          if (state.botDamaged) c.filter = 'saturate(0.45) brightness(0.83)';
          const celDirection = { north: 12, east: 13, south: 14, west: 15 }[botPose.direction];
          if (!celSprite(c, art.equipment, `celStructure:${celDirection}`, x + 1, y - 1, 22, 25))
            c.drawImage(image, frame * 24, row * 24, 24, 24, x, y, 24, 24);
          c.restore();
          const glow = art.equipment.pipEmit;
          if (state.botCharging) {
            if (state.reducedEffects || Math.floor(time * 3) % 2 === 0) {
              block(c, x + 9, y + 9, 6, 4, '#429bf7');
              block(c, x + 10, y + 10, 4, 2, '#b5e9ff');
            }
          } else if (!state.botDamaged && glow && !celEnabled(art.equipment)) {
            c.drawImage(glow, frame * 24, row * 24, 24, 24, x, y, 24, 24);
          }
        },
      });
  }
  if (state.humanoid) {
    const robot = state.humanoid;
    const feet = actorFeet(robot.travel.feet);
    const damaged = state.humanoidDamaged ?? true;
    items.push({
      depth: feet.y,
      bounds: { x: feet.x - 16, y: feet.y - 36, width: 32, height: 38 },
      paint: () => {
        personShadow(c, feet.x, feet.y);
        paintHumanoid(
          c,
          art.equipment,
          feet.x,
          feet.y,
          damaged ? 'south' : robot.travel.direction,
          damaged,
          !!state.humanoidActive &&
            robot.travel.state === 'walking' &&
            !robot.travel.waitingForTraffic,
          time,
        );
        if (!damaged && state.humanoidActive && robot.welding)
          paintWeld(c, feet, robot.travel.direction, time, state.reducedEffects ?? false);
      },
    });
  }
  const child = elliePlayAnchor(world, ellie, state.elliePlay);
  if (!state.ellieSleeping)
    items.push({
      depth: child.depth,
      bounds: { x: child.x - 16, y: child.y - 36, width: 44, height: 41 },
      paint: () => {
        personShadow(c, child.x, child.y);
        if (state.elliePlay) {
          drawPlayingEllie(
            c,
            art.equipment,
            child,
            elliePose,
            state.elliePlay,
            !!state.reducedEffects,
          );
        } else {
          drawActor(c, art.equipment, 'ellie', child.x, child.y, elliePose);
          if (state.rewardPayoffs?.ellieAdmiring)
            paintAdmiration(c, child.x, child.y, !!state.reducedEffects, 0.5);
        }
      },
    });
  if (state.eva?.outside) {
    // The same actor is drawn in world space below; reserve his return tile inside.
  } else if (travel.state !== 'arrived' || travel.active?.id !== 'bed') {
    const seat = state.pilotSeated
      ? world.fixtures.find((item) => item.id === 'pilotSeat')
      : undefined;
    const part = seat ? parts.get(seat) : undefined;
    if (seat && part) {
      items.push({
        depth: position(seat).y + seat.height * tile + 0.1,
        bounds: { x: part.x - 8, y: part.y - 12, width: 46, height: 52 },
        paint: () => {
          if (world.starterDeck) {
            paintAt(c, seat, () => paintStarterSeated(c, art.equipment));
          } else {
            drawSeatedPilot(c, art.equipment, part.x, part.y);
          }
        },
      });
    } else {
      const feet = actorFeet(travel.feet);
      items.push({
        depth: feet.y,
        bounds: { x: feet.x - 24, y: feet.y - 48, width: 48, height: 56 },
        paint: () => {
          if (state.eva?.suited) {
            drawEvaCrew(
              c,
              art.equipment,
              feet.x,
              feet.y,
              callumPose,
              state.eva.cargo,
              false,
              time,
              !!state.reducedEffects,
            );
          } else {
            paintCallum(c, art, travel, callumPose, time, state.carriedMaterial ?? null);
            const admiration = reactionAge(state.feedback, 'callum');
            if (admiration !== null && !callumPose.moving && !state.carriedMaterial)
              paintAdmiration(c, feet.x, feet.y, !!state.reducedEffects, admiration);
            drawEvaCargo(
              c,
              art.equipment,
              feet.x,
              feet.y,
              callumPose.direction,
              state.eva?.cargo ?? null,
            );
          }
          if (state.carriedFood) {
            const x = Math.round(feet.x);
            const y = Math.round(feet.y) - 17;
            block(c, x - 3, y - 2, 6, 5, '#a83230');
            block(c, x - 1, y - 3, 3, 2, '#668b35');
            block(c, x - 2, y - 1, 2, 1, '#f48b52');
          }
        },
      });
    }
  } else {
    const bed = world.fixtures.find((item) => item.id === 'bed');
    const part = bed ? parts.get(bed) : undefined;
    if (bed && part)
      items.push({
        depth: position(bed).y + bed.height * tile + 0.1,
        bounds: { x: part.x - 8, y: part.y - 12, width: 48, height: 60 },
        paint: () => {
          if (world.starterDeck) {
            paintAt(c, bed, () => paintStarterSleeping(c, art.equipment));
          } else {
            sleeping(c, part, art, time);
          }
        },
      });
  }
  for (const item of depthOrder(items.filter((entry) => intersects(entry.bounds, visible))))
    item.paint();
}

export function startScene(
  canvas: HTMLCanvasElement,
  world: GameState,
  art: SpriteSet,
  travel: Journey,
  read: () => SceneOptions,
  cameraChanged: (camera: ShipCamera) => void = () => {},
) {
  if (world.starterDeck && art.equipment['celDeck:0']) {
    art = { ...art, equipment: { ...art.equipment, celActive: art.equipment['celDeck:0'] } };
    canvas.dataset.artStyle = 'cel-shaded';
  } else canvas.dataset.artStyle = 'original';
  const illustrated = celEnabled(art.equipment);
  const rasterScale = illustrated ? 2 : 1;
  const shipAnchor = shipAnchorFor(world);
  let { width, height } = expandedSceneSize(world.rooms, [], world.starterDeck);
  let cacheScale = illustrated ? celSceneCacheScale(width, height) : 1;
  const camera = new ShipCamera(
    { width, height },
    {
      width: Math.max(1, canvas.clientWidth),
      height: Math.max(1, canvas.clientHeight),
    },
  );
  const renderer = new SceneRenderer(canvas);
  const screen = renderer.screen;
  const audio = new ShipAudio(world);
  const feedbackEffects = new FeedbackEffects();
  const composite = renderer.layer(width * rasterScale, height * rasterScale);
  function resizeViewport(): void {
    const viewport = {
      width: Math.max(1, canvas.clientWidth),
      height: Math.max(1, canvas.clientHeight),
    };
    if (canvas.width !== viewport.width || canvas.height !== viewport.height) {
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      screen.imageSmoothingEnabled = illustrated;
      camera.resize(viewport);
      cameraChanged(camera);
    }
  }
  let followingRobot: string | null = null;
  function notifyCamera(): void {
    followingRobot = null;
    cameraChanged(camera);
  }
  const disconnectCamera = connectCamera(canvas, camera, notifyCamera);
  resizeViewport();
  const viewportObserver = new ResizeObserver(() => resizeViewport());
  viewportObserver.observe(canvas);
  notifyCamera();
  const base = layer(width * cacheScale, height * cacheScale);
  base.scale(cacheScale, cacheScale);
  const roof = layer(width * cacheScale, height * cacheScale);
  roof.scale(cacheScale, cacheScale);
  paintRoof(roof, world, art.equipment);
  const c = renderer.layer(width * rasterScale, height * rasterScale, true);
  const raw = c.canvas;
  const evaMode = read().evaMode === true;
  let parts = placeParts(world, art.equipment);
  let partByFixture = new Map(parts.map((part) => [part.fixture, part]));
  let furniture = world.fixtures.map((item) =>
    prepareFurniture(item, art, evaMode, world.starterDeck === true));
  let areas = interactiveAreas(world, parts);
  let progress = world.doors.map((door) => Number(!door.open));
  const engine = world.rooms.find((room) => room.id === 'engine');
  const coffin = world.starterDeck
    ? world.fixtures.find((item) => item.id === 'coffin')
    : undefined;
  let greenhouse = prepareGreenhouse(world);
  paintDeck(base, world, art, evaMode, greenhouse);
  let geometry = world.rooms;
  let locks = [...(world.lockedRooms ?? [])].join(',');
  let lightKey = '';
  let lighting: ReturnType<typeof illuminate> | undefined;
  let gpuLighting: GpuLighting | undefined;
  const callumMotion = new CrewMotion(2, approvedWalkFrames, approvedWalkCycles.callum);
  let evaMotion = new EvaMotionView();
  let showedSample = false;
  const ellieMotion = new CrewMotion(4, approvedWalkFrames, approvedWalkCycles.ellie);
  const botMotion = new CrewMotion(3);
  function refreshLayout(blueprints: readonly BlueprintVisual[]): void {
    const size = expandedSceneSize(world.rooms, blueprints, world.starterDeck);
    const lockState = [...(world.lockedRooms ?? [])].join(',');
    if (
      geometry === world.rooms &&
      locks === lockState &&
      width === size.width &&
      height === size.height
    )
      return;
    const changed = geometry !== world.rooms || locks !== lockState;
    locks = lockState;
    geometry = world.rooms;
    width = size.width;
    height = size.height;
    cacheScale = illustrated ? celSceneCacheScale(width, height) : 1;
    for (const [canvas, scale] of [
      [raw, rasterScale],
      [base.canvas, cacheScale],
      [roof.canvas, cacheScale],
      [composite.canvas, rasterScale],
    ] as const) {
      canvas.width = width * scale;
      canvas.height = height * scale;
    }
    base.scale(cacheScale, cacheScale);
    roof.scale(cacheScale, cacheScale);
    for (const context of [c, base, composite]) {
      if (context) context.imageSmoothingEnabled = illustrated;
    }
    if (changed) {
      parts = placeParts(world, art.equipment);
      partByFixture = new Map(parts.map((part) => [part.fixture, part]));
      furniture = world.fixtures.map((item) =>
        prepareFurniture(item, art, evaMode, world.starterDeck === true));
      areas = interactiveAreas(world, parts);
      progress = world.doors.map((door) => Number(!door.open));
      greenhouse = prepareGreenhouse(world);
    }
    paintDeck(base, world, art, evaMode, greenhouse);
    renderer.invalidate(base.canvas);
    paintRoof(roof, world, art.equipment);
    renderer.invalidate(roof.canvas);
    lighting = undefined;
    gpuLighting?.dispose();
    gpuLighting = undefined;
    camera.resizeWorld(size);
    notifyCamera();
  }
  const flightView = new FlightView();
  let displayedHeading = ((read().shipHeading ?? 0) * Math.PI) / 2;
  let renderedFlight: FloorTile | undefined;
  let renderedAt: number | undefined;
  let renderedContacts: readonly DeepSpaceContact[] = [];
  let previous = 0;
  let lastPaint = 0;
  let renderedResolution = 1;
  let lastRegion = '';
  let lastEvaState = '';
  let lastPipMoving = false;
  let detailResolution = illustrated ? 2 : 1;
  let slowDetailFrames = 0;
  const firstTripTrails = new Map<string, FloorTile[]>();
  let request = 0;

  function shipRegion(): Rectangle {
    if (displayedHeading === 0) return camera.visibleRegion;
    const corners = [
      { x: 0, y: 0 },
      { x: canvas.width, y: 0 },
      { x: 0, y: canvas.height },
      { x: canvas.width, y: canvas.height },
    ].map((point) => rotateAround(camera.toWorld(point), shipAnchor, -displayedHeading));
    const x = Math.min(
      width,
      Math.max(0, Math.floor(Math.min(...corners.map((point) => point.x)))),
    );
    const y = Math.min(
      height,
      Math.max(0, Math.floor(Math.min(...corners.map((point) => point.y)))),
    );
    const right = Math.min(width, Math.ceil(Math.max(...corners.map((point) => point.x))));
    const bottom = Math.min(height, Math.ceil(Math.max(...corners.map((point) => point.y))));
    return { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
  }

  function paintOriented(draw: () => void): void {
    if (!displayedHeading) {
      draw();
      return;
    }
    const center = camera.toViewport(shipAnchor);
    screen.save();
    screen.translate(center.x, center.y);
    screen.rotate(displayedHeading);
    screen.translate(-center.x, -center.y);
    draw();
    screen.restore();
  }

  function paintFrame(now: number) {
    if (!c) return;
    // Keep the illustration sharp on capable devices without forcing a 4x raster workload
    // on software WebGL, CPU fallback or a slow mobile GPU. Keep the decision for this scene
    // to avoid alternating resolution and reallocating lighting every other frame.
    if (detailResolution > 1 && previous) {
      slowDetailFrames =
        now - previous > 90 ? slowDetailFrames + 1 : Math.max(0, slowDetailFrames - 1);
      if (slowDetailFrames >= 3) detailResolution = 1;
    }
    const frameSeconds = previous ? Math.min(0.08, (now - previous) / 1000) : 0;
    if (camera.advanceZoom(frameSeconds)) notifyCamera();
    previous = now;
    const settings = read();
    refreshLayout(settings.blueprints ?? []);
    if (followingRobot) {
      const robot = settings.rewardPayoffs?.robots.find(
        (entry) => entry.id === followingRobot && entry.firstTrip,
      );
      if (!robot || settings.manualFlight || settings.eva?.outside || document.hidden)
        followingRobot = null;
      else {
        const at = camera.toViewport(
          rotateAround(actorFeet(robot.feet), shipAnchor, displayedHeading),
        );
        camera.pan(camera.center.x - at.x, camera.center.y - at.y);
      }
    }
    const state: SceneOptions = {
      ...settings,
      power: {
        ...settings.power,
        furnace: settings.power.furnace && (settings.furnaceWorking ?? true),
        coffin: settings.power.coffin && settings.coffinFound !== false,
      },
    };
    const roofVisible = state.roofEnabled !== false && camera.exteriorView;
    canvas.dataset.roof = roofVisible ? 'on' : 'off';
    const time = now / 1000;
    const heading = ((state.shipHeading ?? 0) * Math.PI) / 2;
    displayedHeading = state.reducedEffects
      ? heading
      : easeHeading(displayedHeading, heading, frameSeconds);
    const thrust = rotateAround(state.flightThrust ?? { x: 0, y: 0 }, { x: 0, y: 0 }, -heading);
    const eva = state.eva;
    if (!eva?.sampling) showedSample = false;
    if (eva?.sampling && eva.working && eva.position && state.flightPosition && !showedSample) {
      showedSample = true;
      if (
        camera.revealExterior({
          x: shipAnchor.x + eva.position.x - state.flightPosition.x,
          y: shipAnchor.y + eva.position.y - state.flightPosition.y - 14,
        })
      )
        notifyCamera();
    }
    const visible = shipRegion();
    const { x: left, y: top, width: viewWidth, height: viewHeight } = visible;
    const shipVisible = viewWidth > 0 && viewHeight > 0;
    const regionKey = `${left},${top},${viewWidth},${viewHeight}`;
    const feet = actorFeet(travel.feet);
    const evaState = String(state.eva?.outside) + ':' + String(state.eva?.suited);
    if (
      shipVisible &&
      (now - lastPaint >= 29 || regionKey !== lastRegion || evaState !== lastEvaState)
    ) {
      const dt = lastPaint ? Math.min(0.2, (now - lastPaint) / 1000) : 0;
      lastPaint = now;
      lastRegion = regionKey;
      lastEvaState = evaState;
      // At overview scale, one native pixel is already smaller than a screen pixel.
      // Shade that displayed resolution rather than millions of invisible source pixels.
      const resolution =
        viewWidth * viewHeight > 1_000_000 && camera.zoom < 0.5
          ? camera.zoom < 0.25
            ? 0.25
            : 0.5
          : illustrated && camera.zoom > 0.8
            ? detailResolution
            : 1;
      if (state.advancedLighting === false) {
        lighting = undefined;
        gpuLighting?.dispose();
        gpuLighting = undefined;
      } else {
        const key =
          Object.values(state.power).join() +
          world.doors.map((door) => door.open).join() +
          locks +
          ':' +
          resolution;
        if ((!lighting && !gpuLighting) || key !== lightKey) {
          lightKey = key;
          gpuLighting?.dispose();
          gpuLighting = undefined;
          const args = [
            world,
            parts,
            state.power,
            width,
            height,
            barriers(world),
            resolution,
          ] as const;
          if (renderer.gpu)
            gpuLighting = new GpuLighting(renderer.gpu, lightingDefinition(...args));
          else lighting = illuminate(...args);
        }
      }
      const rasterView = {
        x: Math.floor(left * resolution),
        y: Math.floor(top * resolution),
        width: Math.ceil((left + viewWidth) * resolution) - Math.floor(left * resolution),
        height: Math.ceil((top + viewHeight) * resolution) - Math.floor(top * resolution),
      };
      const targetScale = Math.min(1, camera.zoom / resolution);
      renderer.viewport(c, rasterView, targetScale);
      renderer.viewport(composite, rasterView, targetScale);
      c.save();
      c.scale(resolution, resolution);
      c.beginPath();
      c.rect(left, top, viewWidth, viewHeight);
      c.clip();
      c.clearRect(left, top, viewWidth, viewHeight);
      c.imageSmoothingEnabled = illustrated;
      c.drawImage(
        base.canvas,
        left * cacheScale,
        top * cacheScale,
        viewWidth * cacheScale,
        viewHeight * cacheScale,
        left,
        top,
        viewWidth,
        viewHeight,
      );
      for (const [i, door] of world.doors.entries()) {
        const movement = (door.open ? -1 : 1) * dt * 4.4;
        const ratio = Math.max(0, Math.min(1, (progress[i] ?? 0) + movement));
        progress[i] = ratio;
        if (door.passage) {
          for (const point of door.tiles) {
            const at = position(point);
            const plate = art.equipment.deckL1;
            if (plate) c.drawImage(plate, at.x, at.y);
          }
        } else if (evaMode && door.roomIds.includes('airlock')) {
          paintEvaInnerDoor(c, art.equipment, door, world.starterDeck === true);
        } else doorFrame(c, door, ratio, world.rooms, art.equipment);
      }
      if (evaMode)
        paintEvaAirlock(
          c,
          art.equipment,
          world,
          state.eva,
          (state.solarEnabled ?? true) && !state.evaSolarDamaged,
        );
      powered(c, world, state.power, time, !!state.reducedEffects, art);
      const collectorFloor = state.mining ? miningRoomControls(world)?.collectorFloor : undefined;
      if (collectorFloor && state.mining)
        paintMagnetFloor(
          c,
          collectorFloor,
          art.equipment,
          state.mining.powerAllocation.collector > 0,
        );
      const childFeet = state.ellieFeet ?? { x: 14, y: 14 };
      const callumPose = callumMotion.update(travel.feet, time, travel.direction);
      const elliePose = ellieMotion.update(childFeet, time, state.ellieDirection);
      const botPose = state.botFeet
        ? botMotion.update(state.botFeet, time, state.botDirection)
        : undefined;
      lastPipMoving = !state.botDamaged && (botPose?.moving ?? false);
      depth(
        c,
        world,
        partByFixture,
        furniture,
        visible,
        art,
        travel,
        childFeet,
        state,
        time,
        callumPose,
        elliePose,
        botPose,
      );
      const asleep = travel.state === 'arrived' && travel.active?.id === 'bed';
      if (lighting || gpuLighting) {
        const torch =
          state.power.torch && !asleep && !state.eva?.outside
            ? { x: feet.x, y: feet.y - 14 }
            : undefined;
        const occupied = [
          ...world.rooms.map((room) => {
            const at = position(room);
            return {
              x: at.x - 32,
              y: at.y - 32,
              width: room.width * tile + 64,
              height: room.height * tile + 64,
            };
          }),
          ...furniture.map((entry) => entry.bounds),
        ];
        if (gpuLighting && renderer.gpu) {
          const target = renderer.gpu.targets.get(raw);
          if (target)
            gpuLighting.apply(
              target,
              lightingRegions(
                rasterView,
                occupied.map((bounds) => ({
                  x: bounds.x * resolution,
                  y: bounds.y * resolution,
                  width: bounds.width * resolution,
                  height: bounds.height * resolution,
                })),
              ),
              time,
              state.ambient,
              torch ? { x: torch.x * resolution, y: torch.y * resolution } : undefined,
              !!state.reducedEffects,
            );
        } else if (lighting && resolution !== 1) {
          const x = Math.floor(left * resolution);
          const y = Math.floor(top * resolution);
          const rasterWidth = Math.ceil((left + viewWidth) * resolution) - x;
          const rasterHeight = Math.ceil((top + viewHeight) * resolution) - y;
          const pixels = c.getImageData(x, y, rasterWidth, rasterHeight);
          lighting(
            pixels.data,
            time,
            state.ambient,
            torch ? { x: torch.x * resolution, y: torch.y * resolution } : undefined,
            { x, y, width: rasterWidth, height: rasterHeight },
            state.reducedEffects ?? false,
          );
          c.putImageData(pixels, x, y);
        } else if (lighting) {
          for (const region of lightingRegions(visible, occupied)) {
            const pixels = c.getImageData(region.x, region.y, region.width, region.height);
            lighting(
              pixels.data,
              time,
              state.ambient,
              torch,
              region,
              state.reducedEffects ?? false,
            );
            c.putImageData(pixels, region.x, region.y);
          }
        }
      }
      for (const fixture of world.fixtures) {
        if (
          !fixture.machine?.name.startsWith('Furnace') ||
          !state.workingFurnaces?.includes(fixture.id)
        )
          continue;
        paintAt(c, fixture, () =>
          paintFurnaceHeat(
            c,
            fixture.width * tile,
            fixture.height * tile,
            time,
            !!state.reducedEffects,
          ));
      }
      if (world.starterDeck && state.ellieSleeping) {
        const bunk = world.fixtures.find(({ id }) => id === 'bunk');
        if (bunk) paintAt(c, bunk, () => paintEllieSleepMarks(c, time, !!state.reducedEffects));
      }
      if (
        greenhouse &&
        !illustrated &&
        state.power.ceiling &&
        !world.lockedRooms?.has(greenhouse.room.id)
      ) {
        const { room, glow } = greenhouse;
        paintAt(c, room, () => c.drawImage(glow, 0, -tile));
      }
      if (coffin && state.coffinFound && state.coffinItems !== undefined) {
        const count = state.coffinItems;
        paintAt(c, coffin, () => paintStarterCoffinDisplay(c, count, state.power.coffin));
      }
      for (const room of world.rooms) {
        if (!world.lockedRooms?.has(room.id)) continue;
        const at = position(room);
        if (state.restorationAccess === room.id && !camera.exteriorView) {
          const centerY = feet.y - 14;
          const darkness = c.createRadialGradient(feet.x, centerY, 8, feet.x, centerY, 34);
          darkness.addColorStop(0, '#08091036');
          darkness.addColorStop(1, '#080910c9');
          c.fillStyle = darkness;
          c.fillRect(at.x, at.y, room.width * tile, room.height * tile);
        } else {
          block(c, at.x, at.y, room.width * tile, room.height * tile, '#080910c9');
        }
        // Damaged floor marks are deterministic and never create additional collision cells.
        for (let index = 0; index < room.width; index += 2) {
          block(c, at.x + 5 + index * tile, at.y + room.height * tile - 9, 8, 2, '#49362a');
          block(c, at.x + 7 + index * tile, at.y + room.height * tile - 7, 2, 2, '#2e2524');
        }
      }
      if (state.restorationWeld && !state.eva?.outside && !camera.exteriorView)
        paintWeld(c, feet, travel.direction, time, state.reducedEffects ?? false);
      if (state.grid) {
        paintGrid(c, world);
        for (const station of stationsFor(world))
          for (const spot of station.tiles) {
            const pt = position(spot);
            block(c, pt.x + 6, pt.y + 6, 5, 5, '#0f1020');
            block(c, pt.x + 7, pt.y + 7, 3, 3, '#fff2a6');
          }
      }
      if (state.showRoute) {
        c.save();
        c.beginPath();
        c.rect(0, 0, width, height);
        if (!asleep) c.rect(feet.x - 7, feet.y - 30, 14, 30);
        c.clip('evenodd');
        paintRoute(c, world, state.route, time);
        c.restore();
      }
      if (state.highlight) paintSelection(c, state.highlight, state.selected);
      if (roofVisible) c.drawImage(roof.canvas, 0, 0, width, height);
      for (const blueprint of state.blueprints ?? []) paintBlueprint(c, blueprint);
      c.restore();
      composite.save();
      composite.scale(resolution, resolution);
      composite.beginPath();
      composite.rect(left, top, viewWidth, viewHeight);
      composite.clip();
      composite.clearRect(left, top, viewWidth, viewHeight);
      if (engine) {
        const stern = { x: engine.x, y: engine.y + sternOffsetFor(world) / tile };
        paintAt(composite, stern, () =>
          drawStern(
            composite,
            time,
            state.solarEnabled ?? true,
            thrust,
            world.layoutId === 'home-v4',
            world.starterDeck === true,
            art.equipment,
          ));
      }
      if (world.layoutId === 'home-v4') {
        const solar = solarPositionFor(world);
        drawSingleSolar(
          composite,
          solar.x,
          solar.y,
          (state.solarEnabled ?? true) && !state.evaSolarDamaged,
          art.equipment,
        );
        if (evaMode && state.evaSolarDamaged)
          paintEvaSolarDamage(composite, art.equipment, solar.x, solar.y);
      }
      for (const equipment of world.exteriorEquipment ?? []) {
        if (
          paintIndustrySprite(
            composite,
            art.equipment,
            equipment.kind,
            equipment.x,
            equipment.y,
            equipment.width,
            equipment.height,
            equipment.level ?? 1,
            equipment.health ?? 1,
            equipment.installed !== false && equipment.enabled !== false,
          )
        )
          continue;
        block(composite, equipment.x, equipment.y, equipment.width, equipment.height, '#211e29');
        block(
          composite,
          equipment.x + 2,
          equipment.y + 2,
          equipment.width - 4,
          equipment.height - 4,
          equipment.kind.includes('Solar') || equipment.kind === 'Prism Array'
            ? '#526c8a'
            : '#88735b',
        );
        for (let x = 5; x < equipment.width - 3; x += 6)
          block(composite, equipment.x + x, equipment.y + 3, 1, equipment.height - 6, '#bfac83');
      }
      composite.drawImage(
        raw,
        left * resolution,
        top * resolution,
        viewWidth * resolution,
        viewHeight * resolution,
        left,
        top,
        viewWidth,
        viewHeight,
      );
      if (engine && world.starterDeck)
        paintAt(composite, engine, () =>
          drawReverseThruster(
            composite,
            engine.width * tile - 30,
            engine.height * tile + 13,
            -thrust.x,
            time,
            !!state.reducedEffects,
          ));
      composite.restore();
      renderedResolution = resolution;
    }
    const display = flightView.frame(now, {
      position: state.flightPosition ?? { x: 0, y: 0 },
      time: state.universe?.time ?? time,
    });
    const flight = display.position;
    const biome = state.deepSpace ? biomeAt(flight) : undefined;
    audio.update(
      {
        ...(state.feedback ? { feedback: state.feedback } : {}),
        feedbackVisible: (event) => {
          if (!event.position) return true;
          const point = event.exterior
            ? {
              x: event.position.x - flight.x + shipAnchor.x,
              y: event.position.y - flight.y + shipAnchor.y,
            }
            : rotateAround(event.position, shipAnchor, displayedHeading);
          const view = camera.toViewport(point);
          return (
            view.x >= -24 &&
            view.y >= -24 &&
            view.x <= canvas.width + 24 &&
            view.y <= canvas.height + 24
          );
        },
        ...(biome ? { deepSpaceBiome: biome } : {}),
        interior: !camera.exteriorView,
        helmet: camera.exteriorView && !!state.eva?.outside,
        listener: rotateAround(camera.toWorld(camera.center), shipAnchor, -displayedHeading),
        callum: travel.feet,
        ...(state.botFeet ? { pip: state.botFeet } : {}),
        pipMoving: !!state.botFeet && lastPipMoving,
        furnaceWorking: state.power.furnace && (state.furnaceWorking ?? false),
        coffee: travel.state === 'arrived' && travel.active?.id === 'coffee',
      },
      time,
    );
    renderedFlight = state.flightPosition ? flight : undefined;
    renderedAt = display.time;
    const origin = camera.toWorld({ x: 0, y: 0 });
    const edge = camera.toWorld({ x: canvas.width, y: canvas.height });
    const bounds = {
      x: flight.x + origin.x - shipAnchor.x,
      y: flight.y + origin.y - shipAnchor.y,
      width: edge.x - origin.x,
      height: edge.y - origin.y,
    };
    const mining = state.mining?.visuals;
    const relativePoint = (point: FloorTile) =>
      camera.toViewport({ x: shipAnchor.x + point.x, y: shipAnchor.y + point.y });
    const deepView = state.deepSpace
      ? {
        bounds,
        toViewport: (point: FloorTile) =>
          relativePoint({ x: point.x - flight.x, y: point.y - flight.y }),
        zoom: camera.zoom,
        time: display.time,
        reduced: !!state.reducedEffects,
        contacts: state.deepSpace.contacts(bounds, display.time),
        legacyRuinCharted: state.deepSpace.legacyRuinCharted,
      }
      : undefined;
    renderedContacts = deepView?.contacts ?? [];
    const skyLocation = { x: flight.x + origin.x, y: flight.y + origin.y };
    const sky = biome ? { biome, time: display.time, reduced: !!state.reducedEffects } : undefined;
    const paintSky = (painter: Surface) =>
      drawStarfield(
        painter,
        canvas.width,
        canvas.height,
        skyLocation,
        world.starterDeck === true,
        sky,
      );
    paintSky(screen);
    if (deepView) paintDeepSpaceBackground(screen, deepView);
    if (camera.exteriorView && state.flightRoute?.length) {
      screen.save();
      screen.strokeStyle = '#73bacab0';
      screen.lineWidth = 1.5;
      screen.setLineDash([6, 6]);
      screen.beginPath();
      const start = relativePoint({ x: 0, y: 0 });
      screen.moveTo(start.x, start.y);
      for (const waypoint of state.flightRoute) {
        const point = relativePoint({ x: waypoint.x - flight.x, y: waypoint.y - flight.y });
        screen.lineTo(point.x, point.y);
      }
      screen.stroke();
      screen.restore();
    }
    paintOriented(() => {
      const inspectingCollector = state.miningRange === 'collector';
      if (mining && (inspectingCollector || mining.collector.active)) {
        const center = relativePoint(mining.collector.rangeOrigin);
        const radius = mining.collector.range * camera.zoom;
        paintMagneticField(screen, center, radius, mining.collectorNorth, inspectingCollector);
      }
      if (mining && state.miningRange === 'cannon') {
        if (mining.bow.length) {
          const selected = mining.bow.filter(
            (mount) => !state.selectedBow || mount.id === state.selectedBow,
          );
          for (const mount of selected)
            paintRange(
              screen,
              relativePoint(mount.muzzle),
              mount.range * camera.zoom,
              null,
              '#f0c991c0',
              '#d79b6728',
            );
        } else {
          paintRange(
            screen,
            relativePoint(mining.cannon),
            mining.cannonRange * camera.zoom,
            0,
            '#f0c991c0',
            '#d79b6728',
          );
        }
      }
    });
    {
      const margin = spaceObjectPadding(camera.zoom);
      const targets =
        state.universe?.inBounds(
          {
            x: bounds.x - margin,
            y: bounds.y - margin,
            width: bounds.width + 2 * margin,
            height: bounds.height + 2 * margin,
          },
          display.time,
        ) ?? spaceTargets;
      screen.save();
      screen.imageSmoothingEnabled = true;
      screen.imageSmoothingQuality = 'low';
      for (const target of targets) {
        const point = camera.toViewport({
          x: shipAnchor.x + target.position.x - flight.x,
          y: shipAnchor.y + target.position.y - flight.y,
        });
        const radius = spaceObjectRadius(target, camera.zoom);
        const orbitRadius =
          camera.exteriorView && state.flightOrbit?.id === target.id
            ? state.flightOrbit.radius * camera.zoom
            : 0;
        const extent = Math.max(orbitRadius, spaceObjectExtent(target, radius));
        if (
          point.x + extent < 0 ||
          point.y + extent < 0 ||
          point.x - extent > canvas.width ||
          point.y - extent > canvas.height
        )
          continue;
        const salvaged =
          target.kind === 'wreck' &&
          (state.universe?.remaining(target.id) === 0 ||
            (target.id === 'wreck' && !!state.wreckSalvaged));
        if (target.kind === 'planet') {
          paintPlanet(screen, target, point, radius, !!state.deepSpace);
        } else {
          paintSpaceObject(screen, target, point, radius, time, !!state.reducedEffects, salvaged);
        }
        if (orbitRadius) {
          screen.save();
          screen.strokeStyle = '#7ab2b6';
          screen.globalAlpha = 0.62;
          screen.lineWidth = 1;
          screen.setLineDash([5, 7]);
          screen.beginPath();
          screen.arc(point.x, point.y, orbitRadius, 0, Math.PI * 2);
          screen.stroke();
          screen.restore();
        }
        if (state.grid && camera.exteriorView) {
          screen.strokeStyle = '#dba36b';
          screen.lineWidth = 1;
          screen.beginPath();
          screen.arc(point.x, point.y, target.radius * camera.zoom, 0, Math.PI * 2);
          screen.stroke();
        }
        const healthBar = state.mining?.cannon.healthBar(target);
        if (healthBar !== undefined) paintTargetHealth(screen, target, point, radius, healthBar);
        if (!camera.exteriorView || (state.universe && !state.universe.isKnown(target.id)))
          continue;
        screen.fillStyle = '#b4a18d';
        screen.font = '11px "Fira Code", monospace';
        screen.textAlign = 'center';
        const label = salvaged
          ? 'Salvaged wreck'
          : target.id === 'wreck' && state.salvageReady
            ? 'Svale wreck Â· Salvage ready'
            : target.name;
        screen.fillText(label, point.x, point.y + radius + 14);
      }
      screen.restore();
    }
    if (deepView) paintDeepSpace(screen, deepView);
    paintOriented(() => {
      if (shipVisible) {
        const destination = camera.toViewport({ x: left, y: top });
        screen.drawImage(
          composite.canvas,
          left * renderedResolution,
          top * renderedResolution,
          viewWidth * renderedResolution,
          viewHeight * renderedResolution,
          destination.x,
          destination.y,
          viewWidth * camera.zoom,
          viewHeight * camera.zoom,
        );
      }
    });
    if (deepView && camera.exteriorView) paintDeepSpaceAttachedFauna(screen, deepView);
    if (state.probePosition) {
      const point = relativePoint({
        x: state.probePosition.x - flight.x,
        y: state.probePosition.y - flight.y,
      });
      screen.save();
      screen.translate(Math.round(point.x), Math.round(point.y));
      screen.scale(camera.zoom, camera.zoom);
      paintStarterProbe(screen, time, !!state.reducedEffects);
      screen.restore();
    }
    for (const drone of state.drones ?? []) {
      if (!drone.position) continue;
      const point = relativePoint({
        x: drone.position.x - flight.x,
        y: drone.position.y - flight.y,
      });
      screen.save();
      screen.translate(Math.round(point.x), Math.round(point.y));
      screen.scale(camera.zoom, camera.zoom);
      paintIndustrySprite(
        screen,
        art.equipment,
        drone.kind,
        -12,
        -12,
        24,
        24,
        1,
        1,
        true,
        drone.identity,
      );
      screen.restore();
    }
    if (state.dronePosition) {
      const point = relativePoint({
        x: state.dronePosition.x - flight.x,
        y: state.dronePosition.y - flight.y,
      });
      screen.save();
      screen.translate(Math.round(point.x), Math.round(point.y));
      screen.scale(camera.zoom, camera.zoom);
      screen.fillStyle = '#28252e';
      screen.fillRect(-7, -4, 14, 8);
      screen.fillStyle = '#807762';
      screen.fillRect(-5, -3, 10, 6);
      screen.fillStyle = '#b7c8a3';
      screen.fillRect(-2, -1, 4, 2);
      screen.fillStyle = '#b69066';
      screen.fillRect(-7, -1, 2, 2);
      screen.fillRect(5, -1, 2, 2);
      screen.restore();
    }
    if (eva?.position) {
      // EVA positions and tether are sampled at the same physics instant as
      // the ship. Subtract that sample, not the independently interpolated flight view.
      const actualFlight = state.flightPosition ?? flight;
      const relative = (point: FloorTile) => ({
        x: point.x - actualFlight.x,
        y: point.y - actualFlight.y,
      });
      const floating = world.starterDeck === true && !eva.working;
      const direction =
        eva.working && eva.workPoint ? evaFacing(eva.position, eva.workPoint, 'south') : undefined;
      const {
        position: smooth,
        pose,
        bank,
      } = evaMotion.frame(
        now,
        frameSeconds,
        {
          position: relative(eva.position),
          time: state.universe?.time ?? time,
          working: eva.working,
          ...(direction ? { workFacing: direction } : {}),
        },
        floating,
      );
      const tether = eva.tether.map(relative);
      if (tether.length > 1) tether[tether.length - 1] = smooth;
      const zoom = camera.zoom;
      paintEvaTether(
        screen,
        art.equipment,
        tether,
        relativePoint,
        zoom,
        world.starterDeck && !state.reducedEffects ? time : undefined,
      );
      const point = relativePoint(smooth);
      const specimen =
        eva.sampling && eva.working && eva.workPoint
          ? relativePoint(relative(eva.workPoint))
          : null;
      screen.save();
      screen.translate(point.x, point.y);
      screen.scale(zoom, zoom);
      if (floating && !state.reducedEffects) {
        screen.rotate(bank + Math.sin(time * 2) * 0.025);
        if (pose.moving) {
          const side = pose.direction === 'west' ? 1 : -1;
          drawVentParticles(screen, side * 9, -3, time, '#9bd5e2', 11, 4);
        }
      }
      drawEvaCrew(
        screen,
        art.equipment,
        0,
        6,
        floating ? { ...pose, moving: false } : pose,
        eva.cargo,
        eva.working,
        time,
        !!state.reducedEffects,
        specimen ? Math.atan2(specimen.y - (point.y - 11 * zoom), specimen.x - point.x) : undefined,
      );
      screen.restore();
    } else if (evaMode) evaMotion = new EvaMotionView();
    if (mining) {
      const worldPoint = (point: FloorTile) =>
        relativePoint({ x: point.x - flight.x, y: point.y - flight.y });
      const zoom = camera.zoom;
      if (!state.reducedEffects) {
        for (const impact of mining.impacts)
          paintMiningImpact(screen, impact, worldPoint(impact.position), zoom);
      }
      for (const fragment of state.mining?.ambientFragments(display.time) ?? []) {
        const point = worldPoint(fragment.position);
        const size = Math.max(4, 12 * zoom);
        if (
          point.x < -size ||
          point.y < -size ||
          point.x > canvas.width + size ||
          point.y > canvas.height + size
        )
          continue;
        screen.save();
        screen.translate(point.x, point.y);
        screen.scale(size / 12, size / 12);
        if (!state.reducedEffects) screen.rotate(fragment.angle);
        if (fragment.material === 'ironOre') {
          const image = art.equipment.stockIronOre;
          if (image) screen.drawImage(image, -6, -6, 12, 12);
        } else {
          block(screen, -5, -4, 8, 7, '#332e32');
          block(screen, -4, -5, 6, 2, '#9c9680');
          block(screen, -4, -3, 6, 5, '#777e7a');
          block(screen, 2, -2, 3, 4, '#b28863');
          block(screen, -3, -1, 2, 2, '#bfc4aa');
          block(screen, 0, 2, 4, 2, '#4a5151');
        }
        screen.restore();
      }
      for (const fragment of mining.fragments) {
        const point = worldPoint(fragment.position);
        const size = Math.max(6, 8 * zoom);
        if (
          point.x + size < 0 ||
          point.y + size < 0 ||
          point.x - size > canvas.width ||
          point.y - size > canvas.height
        )
          continue;
        if (state.mining?.fragmentMaterial(fragment.id) === 'frozenSeeds')
          paintFrozenSeed(screen, point, size);
        else paintEvaOre(screen, art.equipment, point.x, point.y, Math.max(3, 7 * zoom));
      }
      for (const beam of mining.beams) {
        const from = relativePoint({ x: beam.from.x - flight.x, y: beam.from.y - flight.y });
        const to = relativePoint({ x: beam.to.x - flight.x, y: beam.to.y - flight.y });
        screen.save();
        screen.strokeStyle = '#8bddd5';
        screen.lineWidth = Math.max(1, camera.zoom);
        screen.beginPath();
        screen.moveTo(from.x, from.y);
        screen.lineTo(to.x, to.y);
        screen.stroke();
        screen.restore();
      }
      for (const shot of mining.projectiles) {
        const point = worldPoint(shot.position);
        const tail = worldPoint({
          x: shot.position.x - shot.velocity.x / 25,
          y: shot.position.y - shot.velocity.y / 25,
        });
        screen.strokeStyle = '#f8be77';
        screen.lineWidth = Math.max(1, 2 * zoom);
        screen.beginPath();
        screen.moveTo(tail.x, tail.y);
        screen.lineTo(point.x, point.y);
        screen.stroke();
      }
      paintOriented(() => {
        paintMiningExterior(
          screen,
          art.equipment,
          relativePoint(mining.cannon),
          relativePoint(mining.collector),
          zoom,
          mining.projectiles.at(-1)?.velocity,
          mining.collector.active,
          mining.collectorNorth
            ? {
              enabled: mining.collector.enabled,
              scale: mining.collector.scale,
              early: (state.mining?.collector.level ?? 1) < 10,
              level: state.mining?.collector.level ?? 1,
              signal: collectorSignal(state, time),
            }
            : undefined,
        );
        for (const mount of mining.bow) {
          const point = relativePoint(mount.muzzle);
          paintBowMiningCannon(
            screen,
            art.equipment,
            point,
            zoom,
            state.mining?.aimVector(mount.muzzle, flight, mount.id),
            {
              enabled: mining.automatic,
              damaged: mount.damaged,
              recharge: mining.recharge,
              reducedEffects: !!state.reducedEffects,
            },
            mount.id === 'cannon-port',
            mount.scale,
            state.mining?.cannon.level ?? 1,
          );
          if (state.selectedBow === mount.id) {
            const bounds = miningExteriorBounds(mount.muzzle, 'cannon', true, mount.scale);
            const corner = relativePoint(bounds);
            paintSelectionCorners(
              screen,
              { ...corner, width: bounds.width * zoom, height: bounds.height * zoom },
              true,
            );
          }
        }
      });
    }
    paintOriented(() => {
      if (camera.exteriorView && state.grid) {
        screen.save();
        screen.fillStyle = '#64e3ac55';
        for (const part of collisionParts(world)) {
          const point = camera.toViewport({ x: shipAnchor.x + part.x, y: shipAnchor.y + part.y });
          screen.fillRect(point.x, point.y, part.width * camera.zoom, part.height * camera.zoom);
        }
        screen.restore();
      }
    });
    paintDeckSignals(screen, signalAreas(state), time, !!state.reducedEffects);
    const workProgress = state.restorationWeld?.progress ?? state.buildingProgress;
    if (workProgress !== undefined && !state.eva?.outside && !camera.exteriorView) {
      const head = camera.toViewport(
        rotateAround({ x: feet.x, y: feet.y - 32 }, shipAnchor, displayedHeading),
      );
      paintWorkProgress(screen, head, camera.zoom, workProgress);
    }
    const firstTrips =
      !camera.exteriorView && state.feedback?.presenting
        ? (state.rewardPayoffs?.robots.filter((robot) => robot.firstTrip).slice(0, 16) ?? [])
        : [];
    for (const id of firstTripTrails.keys())
      if (!firstTrips.some((robot) => robot.id === id)) firstTripTrails.delete(id);
    for (const robot of firstTrips) {
      const point = actorFeet(robot.feet);
      let firstTripTrail = firstTripTrails.get(robot.id) ?? [];
      const last = firstTripTrail.at(-1);
      if (!last || Math.hypot(last.x - point.x, last.y - point.y) > 3)
        firstTripTrail = [...firstTripTrail.slice(-11), point];
      firstTripTrails.set(robot.id, firstTripTrail);
      const project = (at: FloorTile) =>
        camera.toViewport(rotateAround(at, shipAnchor, displayedHeading));
      const pip = project(point);
      screen.save();
      screen.strokeStyle = '#a4dfb777';
      screen.lineWidth = 1;
      if (!state.reducedEffects) {
        screen.beginPath();
        firstTripTrail.forEach((at, index) => {
          const p = project(at);
          if (index) screen.lineTo(p.x, p.y);
          else screen.moveTo(p.x, p.y);
        });
        screen.stroke();
      }
      screen.beginPath();
      screen.arc(pip.x, pip.y - 10 * camera.zoom, 16 * camera.zoom, 0, Math.PI * 2);
      screen.stroke();
      screen.fillStyle = '#cbe5c2';
      screen.font = '10px monospace';
      screen.textAlign = 'center';
      screen.fillText(robot.name + ' · first delivery', pip.x, pip.y - 30 * camera.zoom);
      screen.restore();
    }
    feedbackEffects.paint(
      screen,
      state.feedback,
      time,
      !!state.reducedEffects,
      (event) => {
        const point = event.position ?? travel.feet;
        return camera.toViewport(
          event.exterior
            ? {
              x: point.x - (state.flightPosition?.x ?? 0) + shipAnchor.x,
              y: point.y - (state.flightPosition?.y ?? 0) + shipAnchor.y,
            }
            : rotateAround(point, shipAnchor, displayedHeading),
        );
      },
      camera.zoom,
    );
  }
  function signalAreas(state: SceneOptions) {
    if (camera.exteriorView) return [];
    return deckSignalAreas(world, state.deckSignals ?? [], (point) =>
      camera.toViewport(rotateAround(position(point), shipAnchor, displayedHeading)));
  }
  function frame(now: number): void {
    request = requestAnimationFrame(frame);
    try {
      if (renderer.begin()) {
        lighting = undefined;
        gpuLighting?.dispose();
        gpuLighting = undefined;
        lastPaint = 0;
        lastRegion = '';
        lastEvaState = '';
      }
      paintFrame(now);
      renderer.end();
    } catch (error) {
      if (!renderer.recover(error)) throw error;
    }
  }
  function hit(event: MouseEvent): Hotspot | undefined {
    const bounds = canvas.getBoundingClientRect();
    const { x, y } = actorFeet(travel.feet);
    if (bounds.width <= 0 || bounds.height <= 0) return undefined;
    const spacePoint = camera.toWorld(
      screenPoint({ x: event.clientX, y: event.clientY }, bounds, canvas),
    );
    const local = rotateAround(spacePoint, shipAnchor, -displayedHeading);
    const area = areas.find((entry) => contains(entry, local));
    const state = read();
    const signal = signalAreas(state).find((entry) =>
      contains(entry, screenPoint({ x: event.clientX, y: event.clientY }, bounds, canvas)));
    if (signal) return signal;
    const mining = state.mining?.visuals;
    if (mining) {
      const controls = miningRoomControls(world);
      for (const action of ['cannon', 'collector'] as const) {
        if (world.starterDeck && action === 'cannon') continue;
        const interior = controls?.[action];
        if (
          interior &&
          !(state.roofEnabled !== false && camera.exteriorView) &&
          contains(interior, local)
        )
          return { action, ...interior };
        const mount = mining[action];
        const bounds = miningExteriorBounds(
          { x: shipAnchor.x + mount.x, y: shipAnchor.y + mount.y },
          action,
          world.starterDeck,
          action === 'collector' ? mining.collector.scale : 1,
        );
        if (contains(bounds, local)) return { action, ...bounds };
      }
      for (const { id, muzzle, scale } of mining.bow) {
        const bounds = miningExteriorBounds(
          { x: shipAnchor.x + muzzle.x, y: shipAnchor.y + muzzle.y },
          'cannon',
          true,
          scale,
        );
        if (contains(bounds, local)) {
          if (isBowCannonId(id)) return { action: 'cannon', cannonId: id, ...bounds };
          const fixture = world.fixtures.find((entry) => entry.id === id);
          if (fixture) return { action: 'select', fixture, ...bounds };
        }
      }
    }
    const flight = renderedFlight ?? state.flightPosition;
    const overHull =
      flight &&
      collisionParts(world).some((part) =>
        contains(part, { x: local.x - shipAnchor.x, y: local.y - shipAnchor.y }));
    if (flight && !area && !overHull) {
      const location = {
        x: spacePoint.x - shipAnchor.x + flight.x,
        y: spacePoint.y - shipAnchor.y + flight.y,
      };
      const zoom = camera.zoom;
      const targets =
        state.universe?.around(location, spaceObjectPadding(zoom), renderedAt) ?? spaceTargets;
      let closest: Hotspot | undefined;
      let closestDistance = Infinity;
      for (const target of targets) {
        if (!world.starterDeck && state.universe && !state.universe.isKnown(target.id)) continue;
        const x = shipAnchor.x + target.position.x - flight.x;
        const y = shipAnchor.y + target.position.y - flight.y;
        const distance = Math.hypot(spacePoint.x - x, spacePoint.y - y);
        const radius = spaceObjectRadius(target, zoom) / zoom;
        if (distance <= radius && distance < closestDistance) {
          closestDistance = distance;
          closest = {
            action: 'space-target',
            targetId: target.id,
            x: x - radius,
            y: y - radius,
            width: radius * 2,
            height: radius * 2,
          };
        }
      }
      if (closest) return closest;
      for (const contact of renderedContacts) {
        if (contact.kind !== 'encounter' || !contact.visible) continue;
        const x = shipAnchor.x + contact.position.x - flight.x;
        const y = shipAnchor.y + contact.position.y - flight.y;
        const distance = Math.hypot(spacePoint.x - x, spacePoint.y - y);
        const radius = Math.max(contact.radius, 10 / zoom);
        if (distance > radius || distance >= closestDistance) continue;
        closestDistance = distance;
        closest = {
          action: 'anomaly',
          contactId: contact.id,
          x: x - radius,
          y: y - radius,
          width: 2 * radius,
          height: 2 * radius,
        };
      }
      if (closest) return closest;
    }
    if (state.roofEnabled !== false && camera.exteriorView)
      return area?.action === 'solar' || area?.action === 'expansion' ? area : undefined;
    const actors: Hotspot[] = [];
    if (
      !state.eva?.outside &&
      !state.pilotSeated &&
      (travel.state !== 'arrived' || travel.active?.id !== 'bed')
    ) {
      actors.push({
        action: 'actor',
        actorId: 'callum',
        x: x - 9,
        y: y - 31,
        width: 18,
        height: 31,
      });
    }
    if (state.ellieFeet && !state.ellieSleeping) {
      const child = elliePlayAnchor(world, state.ellieFeet, state.elliePlay);
      actors.push({
        action: 'actor',
        actorId: 'ellie',
        x: child.x - 7 + elliePlayShift(state.elliePlay, !!state.reducedEffects),
        y: child.y - 20 - elliePlayLift(state.elliePlay, !!state.reducedEffects),
        width: 14,
        height: 20,
      });
    }
    if (state.botFeet) {
      const bot = actorFeet(state.botFeet);
      actors.push({
        action: 'actor',
        actorId: 'pip',
        x: bot.x - 8,
        y: bot.y - 16,
        width: 16,
        height: 18,
      });
    }
    if (state.humanoid) {
      const feet = actorFeet(state.humanoid.travel.feet);
      const height = state.humanoidDamaged ? 23 : 34;
      actors.push({
        action: 'actor',
        actorId: 'humanoid',
        x: feet.x - 12,
        y: feet.y - height,
        width: 24,
        height,
      });
    }
    if (area?.action === 'hatch') return area;
    const actor = actors
      .sort((a, b) => b.y + b.height - a.y - a.height)
      .find((entry) => contains(entry, local));
    return actor ?? area;
  }
  request = requestAnimationFrame(frame);
  return {
    hit,
    tileAt: (event: MouseEvent) => {
      const bounds = canvas.getBoundingClientRect();
      const point = camera.toWorld(
        screenPoint({ x: event.clientX, y: event.clientY }, bounds, canvas),
      );
      const local = rotateAround(point, shipAnchor, -displayedHeading);
      const start = position({ x: 0, y: 0 });
      return {
        x: Math.floor((local.x - start.x) / tile),
        y: Math.floor((local.y - start.y) / tile),
      };
    },
    toggleSound: () => audio.toggle(),
    resetAudio: () => audio.reset(),
    zoom: (direction: number) => {
      camera.zoomBy(direction);
      notifyCamera();
    },
    resetCamera: () => {
      camera.reset();
      notifyCamera();
    },
    watchFirstDelivery: (id: string) => {
      if (!read().rewardPayoffs?.robots.some((robot) => robot.id === id && robot.firstTrip)) return;
      camera.reset();
      while (camera.zoom < 2) camera.zoomBy(1);
      notifyCamera();
      followingRobot = id;
    },
    focusRoom: (id: string) => {
      const room = world.rooms.find((room) => room.id === id);
      if (!room) return;
      const scale = Math.min(
        3,
        canvas.width / ((room.width + 4) * tile),
        (canvas.height - 120) / ((room.height + 4) * tile),
      );
      while (camera.zoom < Math.max(1, scale)) camera.zoomBy(1);
      const focus = camera.toViewport(
        position({ x: room.x + room.width / 2, y: room.y + room.height / 2 - 1 }),
      );
      camera.pan(camera.center.x - focus.x, camera.center.y - focus.y);
      notifyCamera();
    },
    stop: () => {
      cancelAnimationFrame(request);
      viewportObserver.disconnect();
      disconnectCamera();
      gpuLighting?.dispose();
      renderer.dispose();
      audio.dispose();
    },
  };
}
