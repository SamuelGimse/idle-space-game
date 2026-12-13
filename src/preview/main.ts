import {
  createSelectedHome,
  roomNames,
  type Station,
  stationFor as findStation,
  stationsFor,
} from '../content/home.ts';
import {
  starterEquipmentRestoration,
} from '../content/restorationCatalog.ts';
import type {
  ShipCamera,
} from '../render/camera.ts';
import {
  loadSprites,
} from '../render/crew.ts';
import {
  type Hotspot,
  lightControls,
  type Power,
} from '../render/fixtures.ts';
import {
  type SceneOptions,
  startScene,
} from '../render/scene.ts';
import {
  paintSpace,
} from '../render/space.ts';
import {
  BlueprintEditor,
} from '../sim/blueprintEditor.ts';
import type {
  OrderPriority,
} from '../sim/crewDirector.ts';
import {
  inventoryPage,
  slotDescription,
  slotsPerPage,
} from '../sim/inventoryGrid.ts';
import {
  type MaterialCost,
  materialCostDescription,
  materialShortage,
} from '../sim/materialCost.ts';
import {
  cometSearchLabels,
  furnitureName,
  type Panel,
  type SettingsTab,
  settingsTabs,
  targetAction,
  type WorkTab,
  workTabs,
} from '../sim/panels.ts';
import {
  machinePriorities,
} from '../sim/production.ts';
import {
  readRadarMap,
} from '../sim/radarMap.ts';
import {
  downloadCheckpoint,
  importCheckpoint,
  SessionPersistence,
} from '../sim/saveSlot.ts';
import {
  CrewSession,
  demoTimes,
  doorNames,
  stationPanelFor,
} from '../sim/session.ts';
import {
  contains,
  type Door,
  tileKey,
} from '../sim/ship.ts';
import {
  transportModeLabels,
  transportModes,
} from '../sim/transportPolicy.ts';
import {
  capabilityReason,
  type WorkCapabilities,
} from '../sim/workCapabilities.ts';
import {
  renderRadarPlot,
} from './radarPlot.ts';

// Standalone test adapter. It deliberately reuses the Vue game's model and renderer.
function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error('Missing element: ' + id);
  return found as T;
}

function button(label: string, action: () => void): HTMLButtonElement {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  node.addEventListener('click', action);
  return node;
}

function block(tag: string, text = '', className = ''): HTMLElement {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

async function start(): Promise<void> {
  const canvas = element<HTMLCanvasElement>('deck');
  const backdrop = element<HTMLCanvasElement>('space');
  const details = element('details');
  const note = element('note');
  const zoomIn = element<HTMLButtonElement>('zoom-in');
  const zoomOut = element<HTMLButtonElement>('zoom-out');
  const fit = element<HTMLButtonElement>('fit');
  const art = await loadSprites();
  const world = createSelectedHome();
  const stations = stationsFor(world);
  const stationFor = (id: Station['id']) => findStation(id, world);
  const mealsEnabled = new URLSearchParams(window.location.search).get('meals') === '1';
  const miningEnabled = new URLSearchParams(window.location.search).get('mining') === '1';
  const evaEnabled = new URLSearchParams(window.location.search).get('eva') === '1';
  const session = new CrewSession(world, undefined, 20, mealsEnabled, miningEnabled, evaEnabled);
  session.setTransportPolicy('auto');
  const persistence = new SessionPersistence(session);
  const resumed = await persistence.open();
  const editor = new BlueprintEditor(session);
  const { travel, director, ellie } = session;
  const abort = new AbortController();
  const { signal } = abort;
  const power: Power = {
    ceiling: true,
    torch: true,
    bed: true,
    terminal: true,
    bridge: true,
    furnace: true,
    coffin: true,
    reactor: true,
  };
  let panel: Panel = '';
  let workTab: WorkTab = 'work';
  let settingsTab: SettingsTab = 'game';
  let selected: Station | undefined;
  let selectedSpaceTarget: string | null = null;
  let radarSelection: string | null = null;
  let selectedFurniture = '';
  let selectedRoomId = '';
  let selectedPort = '';
  let hovered: Hotspot | undefined;
  let visible = true;
  let soundOn = false;
  let grid = false;
  let routeMode = false;
  let ambient = 44;
  let reducedEffects = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastQueue = '';
  let lastProduction = '';
  let noteTimer: number | undefined;
  let stopSimulation: (() => void) | undefined;
  let saving = false;
  let draggingBuild: string | null = null;
  let panelPointerDown = false;
  details.addEventListener(
    'pointerdown',
    () => {
      panelPointerDown = true;
    },
    { signal },
  );
  window.addEventListener(
    'pointerup',
    () => {
      panelPointerDown = false;
    },
    { signal },
  );
  window.addEventListener(
    'pointercancel',
    () => {
      panelPointerDown = false;
    },
    { signal },
  );
  window.addEventListener(
    'blur',
    () => {
      panelPointerDown = false;
    },
    { signal },
  );
  let inventoryPageIndex = 0;
  let selectedSlot = 0;
  const itemIcons = {
    ironOre: art.equipment.stockIronOre?.toDataURL() ?? '',
    ironBar: art.equipment.stockIronIngot?.toDataURL() ?? '',
    copperOre: art.equipment.stockIronOre?.toDataURL() ?? '',
    copperBar: art.equipment.stockIronIngot?.toDataURL() ?? '',
    titaniumOre: art.equipment.stockIronOre?.toDataURL() ?? '',
    titaniumBar: art.equipment.stockIronIngot?.toDataURL() ?? '',
    scrap: art.equipment.stockIronOre?.toDataURL() ?? '',
    metalPlate: art.equipment.stockMetalPlate?.toDataURL() ?? '',
    mechanicalPart: art.equipment.stockMechanicalPart?.toDataURL() ?? '',
    metalRod: art.equipment.stockMetalRod?.toDataURL() ?? '',
    frozenSeeds: art.equipment.stockFrozenSeeds?.toDataURL() ?? '',
  };
  function materialImage(material: MaterialCost['material']): HTMLImageElement {
    const image = document.createElement('img');
    image.src = Object.hasOwn(itemIcons, material)
      ? itemIcons[material as keyof typeof itemIcons]
      : itemIcons.mechanicalPart;
    image.className = 'material-icon ' + material;
    image.alt = '';
    image.setAttribute('aria-hidden', 'true');
    return image;
  }

  function resourceBadge(cost: MaterialCost): HTMLElement {
    const missing = materialShortage(cost);
    const badge = block('span', '', 'resource-cost');
    badge.classList.toggle('missing', missing);
    badge.classList.toggle('secured', cost.committed);
    badge.dataset.material = cost.material;
    badge.dataset.quantity = String(cost.quantity);
    badge.setAttribute('role', 'img');
    badge.setAttribute('aria-label', materialCostDescription(cost));
    badge.title = materialCostDescription(cost);
    if (cost.quantity) {
      badge.append(materialImage(cost.material), block('b', String(cost.quantity)));
      if (missing) badge.append(block('small', cost.available + '/' + cost.quantity, 'shortage'));
      if (cost.committed) badge.append(block('span', '✓'));
    } else badge.append(block('small', 'Free'));
    return badge;
  }

  function attachCost(action: HTMLButtonElement, cost: MaterialCost | null): void {
    if (!cost) return;
    action.classList.add('resource-action');
    action.setAttribute('aria-label', action.textContent ?? '');
    action.setAttribute('aria-description', materialCostDescription(cost));
    action.title = materialCostDescription(cost);
    action.append(resourceBadge(cost));
  }

  element<HTMLImageElement>('callum').src = art.callum;
  element<HTMLImageElement>('ellie').src = art.ellie;

  function inform(message: string): void {
    note.textContent = message;
    window.clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => {
      note.textContent = '';
    }, 2400);
  }

  function setText(id: string, value: string): void {
    const node = element(id);
    if (node.textContent !== value) node.textContent = value;
  }

  function updateStatus(): void {
    setText('clock', director.clock);
    setText('callum-status', session.status);
    setText('ellie-status', session.childStatus);
    setText('pip-status', session.botAvailable ? session.bot.status : 'Not installed');
    setText('queue-status', `${session.usedCapacity}/${director.capacity} queued`);
    const flight = session.flightReadout;
    element('flight-hud').hidden = !visible || (flight.mode === 'Idle' && panel !== 'cockpit');
    setText('flight-mode', flight.mode);
    setText('flight-speed', `${flight.speed.toFixed(1)} px/s`);
    setText('flight-direction', flight.direction);
    setText('flight-thrust', `${flight.thrust.toFixed(1)} px/s²`);
    setText('flight-engines', flight.enginesOn ? 'Thrust on' : 'Engines off');
    setText(
      'flight-target',
      flight.distance === null
        ? flight.target
        : `${flight.target} · ${Math.round(flight.distance)} px`,
    );
    element<HTMLProgressElement>('flight-speed-meter').value = flight.speed;
    element('flight-probe').hidden = !flight.probe;
    if (flight.probe) {
      setText('probe-time', `${flight.probe.remaining} s remaining`);
      element<HTMLProgressElement>('probe-progress').value = flight.probe.elapsed;
    }
  }

  function updateCamera(camera: ShipCamera): void {
    fit.textContent = camera.zoomLabel;
    zoomIn.disabled = !camera.canZoomIn;
    zoomOut.disabled = !camera.canZoomOut;
    hovered = undefined;
  }

  function close(): void {
    editor.cancel();
    panel = '';
    session.setComputerOpen(false);
    selected = undefined;
    selectedSpaceTarget = null;
    renderPanel();
  }

  function choose(station: Station | undefined): void {
    if (!station) return;
    if (
      station.id === 'makerBench' ||
      station.id === 'craftBench' ||
      station.id === 'advancedWorkbench'
    ) {
      const room = world.rooms.find((entry) =>
        station.tiles.some((point) => contains(entry, point)));
      openRoom(room?.id ?? 'makerLab');
      return;
    }
    const room = world.rooms.find(
      (entry) =>
        world.lockedRooms?.has(entry.id) &&
        station.tiles.some(
          (point) =>
            point.x >= entry.x &&
            point.x < entry.x + entry.width &&
            point.y >= entry.y &&
            point.y < entry.y + entry.height,
        ),
    );
    if (room) {
      openRoom(room.id);
      return;
    }
    const equipment = world.starterDeck && starterEquipmentRestoration(station.id);
    if (equipment) {
      openRoom(equipment);
      return;
    }
    if (
      station.id === 'coffin' &&
      world.layoutId === 'home-v4' &&
      !session.exploration.coffinFound
    ) {
      openRoom('storage');
      return;
    }
    editor.cancel();
    selected = station;
    selectedSpaceTarget = null;
    panel = stationPanelFor(station.id);
    if (panel === 'computer') workTab = 'work';
    session.setComputerOpen(panel === 'computer');
    renderPanel();
  }

  function openRoom(id: string): void {
    editor.cancel();
    selected = undefined;
    selectedSpaceTarget = null;
    selectedRoomId = id;
    panel = 'room';
    session.setComputerOpen(false);
    renderPanel();
  }

  function openTarget(id: string): void {
    editor.cancel();
    selected = undefined;
    selectedSpaceTarget = id;
    panel = 'target';
    session.systems.universe.observe(id);
    session.setComputerOpen(false);
    renderPanel();
  }

  function show(view: Panel): void {
    if (panel === view) {
      close();
      return;
    }
    editor.cancel();
    selected = undefined;
    selectedSpaceTarget = null;
    panel = view;
    session.setComputerOpen(false);
    renderPanel();
  }

  function toggleDoor(door: Door): void {
    if (!session.toggleDoor(door)) {
      inform('An actor is in or approaching the doorway');
      return;
    }
    if (panel === 'doors') renderPanel();
  }

  function toggleVisibility(): void {
    visible = !visible;
    for (const id of ['crew', 'camera', 'dock']) element(id).hidden = !visible;
    details.hidden = !visible || panel === '';
    updateStatus();
    hovered = undefined;
  }

  function queueOrder(station: Station): void {
    if (director.enqueue(station.id)) {
      inform('Added to the work queue');
      close();
    } else inform('Computer queue full. Upgrade the PC for more slots.');
    updateStatus();
  }

  function storageControls(container: HTMLElement): void {
    const page = inventoryPage(
      {
        ironOre: session.ironOre,
        ironBar: session.ironBars,
        scrap: session.scrap,
        frozenSeeds: session.frozenSeeds,
        ...session.components,
      },
      inventoryPageIndex,
    );
    inventoryPageIndex = page.page;
    const title = block('div', '', 'line');
    title.append(
      block(
        'strong',
        session.exploration.coffinFound
          ? 'Black Hole Storage Coffin'
          : 'Cargo hold · salvage crates',
      ),
      block(
        'small',
        `${session.exploration.coffinFound ? 'Unlimited' : 'Temporary storage'} · ${page.used} stacks`,
      ),
    );
    container.append(title);
    const grid = block('div', '', 'inventory-grid');
    const description = block('small', 'Select an inventory slot', 'slot-info');
    for (const slot of page.slots) {
      const label = slotDescription(slot);
      const cell = button('', () => {
        selectedSlot = slot.index;
        grid
          .querySelectorAll('button')
          .forEach((entry) => entry.setAttribute('aria-pressed', 'false'));
        cell.setAttribute('aria-pressed', 'true');
        description.textContent = label;
      });
      cell.className =
        'inventory-slot' + (slot.material ? '' : ' empty') + (slot.reserved ? ' reserved' : '');
      cell.title = label;
      cell.setAttribute('aria-label', label);
      cell.setAttribute('aria-pressed', String(selectedSlot === slot.index));
      if (selectedSlot === slot.index) description.textContent = label;
      if (slot.material) {
        cell.append(materialImage(slot.material), block('span', String(slot.quantity), 'quantity'));
        if (slot.reserved) cell.append(block('span', `R${slot.reserved}`, 'reservation'));
      }
      grid.append(cell);
    }
    const pager = block('div', '', 'line');
    const previous = button('Previous', () => {
      inventoryPageIndex = page.page - 1;
      selectedSlot = inventoryPageIndex * slotsPerPage;
      renderPanel();
    });
    const next = button('Next', () => {
      inventoryPageIndex = page.page + 1;
      selectedSlot = inventoryPageIndex * slotsPerPage;
      renderPanel();
    });
    previous.disabled = page.page === 0;
    next.disabled = page.page + 1 >= page.pages;
    pager.append(previous, block('small', `Page ${page.page + 1} / ${page.pages}`), next);
    container.append(grid, pager, description);
  }

  function meter(label: string, value: number, maximum: number, description: string): HTMLElement {
    const item = block('div', '', 'gauge');
    const heading = block('div', '', 'line');
    heading.append(block('small', label), block('strong', description));
    const bar = document.createElement('progress');
    bar.max = Math.max(1, maximum);
    bar.value = Math.max(0, Math.min(maximum, value));
    bar.setAttribute('aria-label', label);
    item.append(heading, bar);
    return item;
  }

  function optionSelect<T extends string>(
    label: string,
    values: readonly { id: T; label: string }[],
    current: T,
    change: (value: T) => void,
    disabled = false,
  ): HTMLSelectElement {
    const control = document.createElement('select');
    control.setAttribute('aria-label', label);
    control.disabled = disabled;
    for (const item of values) {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.label;
      control.append(option);
    }
    control.value = current;
    control.addEventListener('change', () => {
      const chosen = values.find((entry) => entry.id === control.value);
      if (chosen) change(chosen.id);
    });
    return control;
  }

  function tabBar<T extends string>(
    entries: readonly { id: T; label: string }[],
    active: T,
    change: (value: T) => void,
  ): HTMLElement {
    const tabs = block('div', '', 'tabs');
    for (const entry of entries) {
      const control = button(entry.label, () => change(entry.id));
      control.setAttribute('aria-pressed', String(entry.id === active));
      tabs.append(control);
    }
    return tabs;
  }

  function orderPriorityControls(
    id: string,
    priority: OrderPriority,
    capabilities: WorkCapabilities,
    cycle: (id: string) => boolean,
    move: (id: string, displacement: number) => boolean,
  ): HTMLElement {
    const controls = block('div', '', 'row-controls');
    const change = button(priority, () => {
      cycle(id);
      renderPanel();
    });
    change.setAttribute('aria-label', 'Priority of ' + id);
    change.disabled = !capabilities.actions.priority.allowed;
    change.title = capabilityReason(capabilities.actions.priority) || 'Change priority';
    const up = button('↑', () => {
      move(id, -1);
      renderPanel();
    });
    up.setAttribute('aria-label', 'Move ' + id + ' up within priority');
    up.disabled = !capabilities.actions.moveUp.allowed;
    up.title = capabilityReason(capabilities.actions.moveUp);
    const down = button('↓', () => {
      move(id, 1);
      renderPanel();
    });
    down.setAttribute('aria-label', 'Move ' + id + ' down within priority');
    down.disabled = !capabilities.actions.moveDown.allowed;
    down.title = capabilityReason(capabilities.actions.moveDown);
    controls.append(change, up, down);
    return controls;
  }

  function productionControls(
    container: HTMLElement,
    mode: 'production' | 'inventory' | 'computer' | 'robot',
  ): void {
    if (mode === 'inventory') {
      if (world.layoutId === 'home-v4' ? session.cargoRestored : session.exploration.coffinFound)
        storageControls(container);
      else container.append(block('small', 'Storage not recovered. Navigate to Svale wreck.'));
      return;
    }
    if (mode === 'production') {
      const furnace = session.furnaceReadout;
      container.append(block('small', `${furnace.condition} · ${furnace.state}`));
      const gauges = block('div', '', 'gauges');
      gauges.append(
        meter('Process', furnace.progress, 1, `${Math.floor(furnace.progress * 100)}%`),
        meter('Power', furnace.supplied, 60, `${furnace.supplied}/${furnace.demand} W`),
        meter('Input', furnace.ore, 1, `${furnace.ore}/1 ore`),
        meter('Output', furnace.bars, 1, `${furnace.bars}/1 bar`),
      );
      if (session.systems.furnaceDamaged)
        gauges.append(meter('Repair', furnace.repair, 1, `${Math.floor(furnace.repair * 100)}%`));
      container.append(
        gauges,
        block(
          'small',
          `Recipe: 1 Iron ore → 1 Iron bar · ${session.ironOre.available} ore available`,
        ),
      );
      const actions = block('div', '', 'actions');
      const order = button('Smelt iron', () => {
        if (session.requestSmeltIron()) inform('Production order added');
        else if (session.smeltIronRequirement) inform(session.smeltIronRequirement);
        renderPanel();
        updateStatus();
      });
      order.disabled = furnace.orderRequirement !== null;
      attachCost(order, furnace.recipes.find((recipe) => recipe.id === 'smeltIron')?.cost ?? null);
      const inspection = button('Inspect furnace', () => {
        const station = stationFor('furnace');
        if (station) queueOrder(station);
      });
      inspection.disabled = !session.canOrder;
      actions.append(order, inspection);
      container.append(actions);
      const priorities = block('label', 'Automatic priority', 'line');
      priorities.append(
        optionSelect(
          'Automatic machine priority',
          machinePriorities.map((id) => ({ id, label: id })),
          session.machinePriority,
          (priority) => {
            session.setMachinePriority(priority);
            renderPanel();
          },
        ),
      );
      container.append(
        priorities,
        block('small', 'Automatic orders reserve available ore without using manual queue slots.'),
      );
      if (furnace.orderRequirement) container.append(block('small', furnace.orderRequirement));
    }
    container.append(
      block('strong', `Production queue · ${session.productionRows.length}`),
      block('small', 'Priority first · arrows reorder waiting orders within the same priority.'),
    );
    const list = block('div', '', 'queue-list');
    list.dataset.scrollKey = 'production';
    if (!session.productionRows.length) list.append(block('small', 'No production orders'));
    for (const order of session.productionRows) {
      const row = block('div', '', 'queue-row');
      const label = block('span', order.label);
      label.append(block('small', `${order.status} · ${order.worker} · ${order.id}`));
      const assignment = optionSelect(
        `Assign ${order.id}`,
        [
          { id: 'default', label: 'Default' },
          ...transportModes.map((id) => ({ id, label: transportModeLabels[id] })),
        ],
        order.assignment,
        (mode) => {
          if (!session.assignTransport(order.id, mode))
            inform('Current cargo must be delivered first');
          renderPanel();
        },
        order.locked,
      );
      const resume = order.capabilities.actions.resume.allowed;
      const pause = button(resume ? 'Resume' : 'Pause', () => {
        session.setProductionPaused(order.id, !resume);
        renderPanel();
      });
      const pauseAction = order.capabilities.actions[resume ? 'resume' : 'pause'];
      pause.disabled = !pauseAction.allowed;
      pause.title = capabilityReason(pauseAction);
      for (const option of assignment.options) {
        if (option.value === 'pip') option.disabled = !order.capabilities.assignments.pip.allowed;
      }
      const cancel = button('Cancel', () => {
        if (session.cancelProduction(order.id)) inform('Production order cancelled');
        renderPanel();
        updateStatus();
      });
      cancel.setAttribute('aria-label', `Cancel ${order.id}`);
      cancel.disabled = !order.capabilities.actions.cancel.allowed;
      cancel.title = capabilityReason(order.capabilities.actions.cancel);
      const controls = block('div', '', 'row-controls');
      controls.append(
        orderPriorityControls(
          order.id,
          order.priority,
          order.capabilities,
          (id) => session.cycleProductionPriority(id),
          (id, displacement) => session.moveProduction(id, displacement),
        ),
        assignment,
        pause,
        cancel,
      );
      row.append(label, controls);
      list.append(row);
    }
    container.append(list);
    if (mode === 'production') container.append(block('small', session.productionSummary));
  }

  function buildControls(container: HTMLElement, manageOnly = false): void {
    container.append(block('strong', `Build queue · ${session.buildRows.length}`));
    if (!manageOnly) {
      container.append(
        block('small', 'Place an outline before construction. Red costs wait for materials.'),
      );
    }
    const actions = block('div', '', 'actions');
    for (const [kind, label] of [
      ['workshop', 'Queue workshop module'],
      ['storage', 'Queue storage module'],
      ['robotBay', 'Queue Robot Bay'],
      ['droneDock', 'Queue Drone Dock'],
      ['corridor-straight', 'Queue Straight corridor'],
      ['corridor-corner', 'Queue Corner corridor'],
      ['corridor-tee', 'Queue T-junction corridor'],
      ['corridor-cross', 'Queue Cross corridor'],
    ] as const) {
      if (session.layoutId !== 'home-v4' && kind.startsWith('corridor-')) continue;
      if ((kind === 'droneDock' || kind === 'robotBay') && !session.starterDeck) continue;
      const order = button(label, () => {
        if (session.requestBuild(kind)) inform('Blueprint queued');
        else inform('Storage unavailable or computer queue full.');
        renderPanel();
      });
      order.disabled = !session.canOrder || !session.storageReady || !session.furnaceRestored;
      attachCost(order, session.buildCosts[kind]);
      if (kind === 'droneDock')
        order.setAttribute('aria-label', 'Queue Drone Dock · 2 mechanical parts');
      actions.append(order);
    }
    if (!manageOnly) container.append(actions);
    const list = block('div', '', 'queue-list');
    list.dataset.scrollKey = 'construction';
    if (!session.buildRows.length) list.append(block('small', 'No build orders'));
    for (const [index, order] of session.buildRows.entries()) {
      const row = block('div', '', 'queue-row build-order');
      row.draggable = !order.locked;
      row.addEventListener('dragstart', (event) => {
        draggingBuild = order.id;
        event.dataTransfer?.setData('text/plain', order.id);
      });
      row.addEventListener('dragover', (event) => event.preventDefault());
      row.addEventListener('drop', (event) => {
        event.preventDefault();
        if (draggingBuild) session.moveBuild(draggingBuild, index);
        draggingBuild = null;
        renderPanel();
      });
      row.addEventListener('dragend', () => {
        draggingBuild = null;
        renderPanel();
      });
      const title = block('span', `${index + 1}. ${order.label} · ${order.id}`);
      title.append(block('small', order.status), resourceBadge(order.cost));
      const up = button('↑', () => {
        session.moveBuild(order.id, index - 1);
        renderPanel();
      });
      const down = button('↓', () => {
        session.moveBuild(order.id, index + 1);
        renderPanel();
      });
      up.setAttribute('aria-label', 'Move ' + order.id + ' up');
      down.setAttribute('aria-label', 'Move ' + order.id + ' down');
      up.disabled = !order.capabilities.actions.moveUp.allowed;
      down.disabled = !order.capabilities.actions.moveDown.allowed;
      up.title = capabilityReason(order.capabilities.actions.moveUp);
      down.title = capabilityReason(order.capabilities.actions.moveDown);
      const place = button((order.placed ? 'Move blueprint ' : 'Place ') + order.id, () => {
        if (!editor.begin(order.id)) inform('No valid blueprint placement');
        renderPanel();
      });
      place.disabled = order.locked;
      const cancel = button('Cancel ' + order.id, () => {
        if (session.cancelBuild(order.id) && editor.id === order.id) editor.cancel();
        renderPanel();
      });
      cancel.disabled = !order.capabilities.actions.cancel.allowed;
      cancel.title = capabilityReason(order.capabilities.actions.cancel);
      const controls = block('div', '', 'row-controls');
      controls.append(up, down);
      if (!manageOnly) controls.append(place);
      const resume = order.capabilities.actions.resume.allowed;
      const pause = button(resume ? 'Resume' : 'Pause', () => {
        session.setBuildPaused(order.id, !resume);
        renderPanel();
      });
      const pauseAction = order.capabilities.actions[resume ? 'resume' : 'pause'];
      pause.disabled = !pauseAction.allowed;
      pause.title = capabilityReason(pauseAction);
      controls.append(pause, cancel);
      row.append(title, controls);
      if (order.progress !== null) {
        row.append(
          meter(
            `Construction progress · ${order.label}`,
            order.progress,
            1,
            `${Math.floor(order.progress * 100)}%`,
          ),
        );
      }
      list.append(row);
    }
    container.append(list);
    if (manageOnly)
      container.append(button('Open Construction PC', () => choose(stationFor('constructionPc'))));
  }

  function blueprintControls(container: HTMLElement): void {
    if (!editor.active) return;
    container.append(block('strong', 'Place blueprint · ' + editor.id));
    container.append(block('small', editor.description));
    container.append(
      block(
        'small',
        editor.corridor
          ? 'Select an expansion hatch or use the arrows. Gold marks the entrance.'
          : 'Click a floor-grid position or use the arrows. Gold square marks the new hatch.',
      ),
    );
    const actions = block('div', '', 'actions');
    const edit = (action: () => void) => {
      action();
      renderPanel();
    };
    for (const [label, dx, dy] of [
      ['←', -1, 0],
      ['↑', 0, -1],
      ['↓', 0, 1],
      ['→', 1, 0],
    ] as const) {
      const nudge = button(label, () => edit(() => editor.nudge(dx, dy)));
      nudge.setAttribute('aria-label', 'Move blueprint ' + label);
      actions.append(nudge);
    }
    actions.append(
      button('Rotate 90°', () => edit(() => editor.rotate())),
      button('Mirror', () => edit(() => editor.mirror())),
    );
    if (editor.corridor) actions.append(button('Swap lane', () => edit(() => editor.swapLane())));
    const confirm = button('Confirm blueprint', () => {
      const relocating = panel === 'room';
      if (editor.confirm()) inform(relocating ? 'Section relocated' : 'Construction site placed');
      else inform(relocating ? 'Invalid section position' : 'Invalid construction site');
      renderPanel();
    });
    confirm.disabled = !editor.preview?.valid;
    actions.append(
      confirm,
      button('Cancel placement', () => edit(() => editor.cancel())),
    );
    container.append(actions);
  }

  function robotControls(container: HTMLElement): void {
    container.append(block('strong', 'Pip · DK-01 · Cargo Bot'));
    container.append(block('small', session.bot.status));
    container.append(block('small', session.transportSummary));
    container.append(block('strong', 'Default transport worker'));
    const building = session.builderAssignment?.assigned;
    const modes = optionSelect(
      'Default transport worker',
      transportModes
        .filter((id) => id !== 'pip' || !building)
        .map((id) => ({ id, label: transportModeLabels[id] })),
      session.transportPolicy,
      (mode) => {
        session.setTransportPolicy(mode);
        renderPanel();
      },
    );
    container.append(
      modes,
      block(
        'small',
        building
          ? 'Pip is assigned to construction.'
          : 'Auto prefers Pip. Individual orders can override. Cargo stays with its carrier.',
      ),
    );
    productionControls(container, 'robot');
  }

  async function storeCheckpoint(): Promise<void> {
    if (saving) return;
    saving = true;
    try {
      await persistence.save();
      inform('Game saved locally');
    } catch (error: unknown) {
      inform('Local save locked or unavailable. Use Save file in Settings.');
      console.warn(error);
    } finally {
      saving = false;
    }
  }

  async function loadCheckpoint(): Promise<void> {
    if (saving) return;
    saving = true;
    try {
      if (!(await persistence.load())) {
        inform('No valid saved game');
        return;
      }
      scene.resetAudio();
      stopSimulation?.();
      stopSimulation = session.start(update);
      close();
      update();
      inform('Saved game loaded');
    } catch (error: unknown) {
      inform('Local load unavailable. Use Load file in Settings.');
      console.warn(error);
    } finally {
      saving = false;
    }
  }

  function computerControls(container: HTMLElement): void {
    container.append(
      meter(
        'Manual queue',
        session.usedCapacity,
        director.capacity,
        `${session.usedCapacity}/${director.capacity}`,
      ),
    );
    container.append(
      tabBar(workTabs.filter((tab) => tab.id !== 'industry'), workTab, (tab) => {
        workTab = tab;
        renderPanel();
      }),
    );
    if (workTab === 'production') {
      productionControls(container, 'computer');
      return;
    }
    if (workTab === 'construction') {
      buildControls(container, true);
      return;
    }
    if (workTab === 'upgrade') {
      container.append(
        block(
          'small',
          'Work PC level ' + director.level + ' / 5 · Each upgrade adds two manual slots.',
        ),
      );
      if (session.layoutId === 'home-v4') {
        localUpgrades(container, ['desk']);
      } else {
        const upgrade = button(session.upgradeLabel, () => {
          session.requestUpgrade('computer');
          renderPanel();
          updateStatus();
        });
        upgrade.disabled = !session.canUpgrade;
        container.append(upgrade, block('small', 'Prototype upgrade · no material cost yet.'));
      }
      return;
    }
    container.append(block('small', session.queueSummary));
    for (const order of session.restorationRows) {
      const row = block('div', '', 'queue-row');
      row.append(meter(order.label, order.progress, 1, `${Math.floor(order.progress * 100)}%`));
      row.append(block('small', order.status + ' · Callum'));
      const cancel = button('Cancel restoration', () => {
        if (!session.cancelRestoration(order.id)) inform('Materials already collected');
        renderPanel();
      });
      cancel.disabled = !order.capabilities.actions.cancel.allowed;
      cancel.title = capabilityReason(order.capabilities.actions.cancel);
      const resume = order.capabilities.actions.resume.allowed;
      const pause = button(resume ? 'Resume' : 'Pause', () => {
        session.setRestorationPaused(order.id, !resume);
        renderPanel();
      });
      const pauseAction = order.capabilities.actions[resume ? 'resume' : 'pause'];
      pause.disabled = !pauseAction.allowed;
      pause.title = capabilityReason(pauseAction);
      row.append(
        orderPriorityControls(
          order.id,
          order.priority,
          order.capabilities,
          (id) => session.cycleRestorationPriority(id),
          (id, displacement) => session.moveRestoration(id, displacement),
        ),
        pause,
        cancel,
      );
      container.append(row);
    }
    const active = director.activeOrder;
    const capability = session.activeWorkCapability;
    if (active && capability) {
      const activeRow = block('div', '', 'queue-row');
      activeRow.append(
        meter(
          'Active · ' + (stationFor(active.stationId)?.action ?? active.stationId),
          director.progress,
          1,
          `${Math.round(director.progress * 100)}%`,
        ),
      );
      const cancel = button('Cancel active order', () => {
        director.cancel(active.id);
        renderPanel();
      });
      cancel.disabled = !capability.actions.cancel.allowed;
      cancel.title = capabilityReason(capability.actions.cancel);
      const pause = button('Pause active order', () => {
        director.setPaused(active.id, true);
        renderPanel();
      });
      pause.disabled = !capability.actions.pause.allowed;
      pause.title = capabilityReason(capability.actions.pause);
      activeRow.append(cancel, pause);
      container.append(activeRow);
    }
    const list = block('div', '', 'queue-list');
    list.dataset.scrollKey = 'work';
    if (!session.queueRows.length) list.append(block('small', 'No waiting work orders'));
    for (const [index, order] of session.queueRows.entries()) {
      const row = block('div', '', 'queue-row');
      row.append(meter(`${index + 1}. ${order.label}`, order.progress, 100, `${order.progress}%`));
      row.append(block('small', order.status + ' · Callum'));
      const up = button('↑', () => {
        director.moveOrder(order.id, -1);
        renderPanel();
      });
      const down = button('↓', () => {
        director.moveOrder(order.id, 1);
        renderPanel();
      });
      up.setAttribute('aria-label', `Move work ${order.id} up`);
      down.setAttribute('aria-label', `Move work ${order.id} down`);
      up.disabled = !order.capabilities.actions.moveUp.allowed;
      down.disabled = !order.capabilities.actions.moveDown.allowed;
      up.title = capabilityReason(order.capabilities.actions.moveUp);
      down.title = capabilityReason(order.capabilities.actions.moveDown);
      const priority = optionSelect(
        `Priority of work ${order.id}`,
        ['low', 'normal', 'high'].map((id) => ({ id: id as 'low' | 'normal' | 'high', label: id })),
        order.priority,
        (value) => {
          director.setPriority(order.id, value);
          renderPanel();
        },
      );
      const cancel = button('Cancel', () => {
        director.cancel(order.id);
        renderPanel();
      });
      cancel.setAttribute('aria-label', `Cancel work ${order.id}`);
      cancel.disabled = !order.capabilities.actions.cancel.allowed;
      cancel.title = capabilityReason(order.capabilities.actions.cancel);
      const resume = order.capabilities.actions.resume.allowed;
      const pause = button(resume ? 'Resume' : 'Pause', () => {
        director.setPaused(order.id, !resume);
        renderPanel();
      });
      const pauseAction = order.capabilities.actions[resume ? 'resume' : 'pause'];
      pause.disabled = !pauseAction.allowed;
      pause.title = capabilityReason(pauseAction);
      const controls = block('div', '', 'row-controls');
      controls.append(up, down, priority, pause, cancel);
      row.append(controls);
      list.append(row);
    }
    container.append(list);
  }

  function settingsControls(container: HTMLElement): void {
    container.append(
      tabBar(settingsTabs, settingsTab, (tab) => {
        settingsTab = tab;
        renderPanel();
      }),
    );
    const actions = block('div', '', 'actions');
    if (settingsTab === 'game') {
      container.append(
        block(
          'small',
          persistence.writable
            ? 'Local autosave: enabled'
            : 'Local save unavailable · portable file saves available',
        ),
      );
      actions.append(
        button('Save', () => {
          void storeCheckpoint();
        }),
        button('Load', () => {
          void loadCheckpoint();
        }),
        button('Save file', () => downloadCheckpoint(session)),
        button('Load file', () => element<HTMLInputElement>('load-file').click()),
      );
    } else if (settingsTab === 'display') {
      actions.append(
        button('Sound: ' + (soundOn ? 'On' : 'Off'), () => {
          soundOn = scene.toggleSound();
          renderPanel();
        }),
        button('Light effects: ' + (reducedEffects ? 'Off' : 'On'), () => {
          reducedEffects = !reducedEffects;
          renderPanel();
        }),
        button('Route: ' + (routeMode ? 'On' : 'Off'), () => {
          toggleRoute();
          renderPanel();
        }),
        button('Grid / hitbox: ' + (grid ? 'On' : 'Off'), () => {
          toggleGrid();
          renderPanel();
        }),
        button('Doors', () => show('doors')),
        button('Lighting', () => show('lights')),
      );
    } else {
      container.append(block('small', 'Prototype clock and reset controls.'));
      for (const { minute, label } of demoTimes)
        actions.append(
          button(label, () => {
            director.setClock(minute);
            updateStatus();
            renderPanel();
          }),
        );
      actions.append(
        button('New expedition (reset)', () => {
          if (!window.confirm('Start a new expedition? This resets the current unsaved session.'))
            return;
          session.beginExpedition();
          scene.resetAudio();
          scene.resetCamera();
          stopSimulation?.();
          stopSimulation = session.start(update);
          close();
          updateStatus();
        }),
      );
    }
    container.append(actions);
  }

  function cockpitControls(container: HTMLElement): void {
    const flight = session.flightReadout;
    container.append(
      block('small', `${flight.mode} · ${flight.enginesOn ? 'Thrust active' : 'Engines off'}`),
    );
    if (flight.propulsion) {
      container.append(
        block(
          'small',
          `${flight.propulsion.electricDrives} electric drive(s) · Mass ${flight.propulsion.mass}`,
        ),
      );
    }
    if (flight.driveEquipment?.tankInstalled) {
      const drive = flight.driveEquipment;
      container.append(block('small', `Drive fuel: ${drive.fuel.toFixed(2)}`));
      if (drive.pipeInstalled) {
        const pipe = button(
          drive.pipeConnected ? 'Disconnect fuel pipe' : 'Connect fuel pipe',
          () => {
            session.toggleDrivePipe();
            renderPanel();
          },
        );
        const boost = button(
          drive.boostRequested ? 'Disable drive boost' : 'Enable drive boost',
          () => {
            session.toggleDriveBoost();
            renderPanel();
          },
        );
        pipe.disabled = !!session.eva?.active || !!session.probe?.active;
        boost.disabled =
          pipe.disabled || (!drive.boostRequested && (!drive.pipeConnected || drive.fuel <= 0));
        container.append(pipe, boost);
      }
    }
    const gauges = block('div', '', 'gauges');
    gauges.append(
      meter('Speed', flight.speed, flight.maxSpeed, `${flight.speed.toFixed(1)} px/s`),
      meter('Acceleration', flight.thrust, flight.maxThrust, `${flight.thrust.toFixed(1)} px/s²`),
    );
    container.append(gauges);
    const readout = block('div', '', 'readout');
    readout.append(
      block('small', 'Heading'),
      block('strong', flight.direction),
      block('small', 'Velocity X/Y'),
      block('strong', `${flight.velocity.x.toFixed(1)} / ${flight.velocity.y.toFixed(1)}`),
      block('small', 'Destination'),
      block('strong', flight.target),
      block('small', 'Hull distance'),
      block('strong', flight.distance === null ? '—' : `${Math.round(flight.distance)} px`),
      block('small', 'Position'),
      block('strong', `${Math.round(flight.position.x)}, ${Math.round(flight.position.y)}`),
    );
    container.append(readout);
    const actions = block('div', '', 'actions');
    const manual = button(
      session.systems.manualRequested ? 'Stop manual flight' : 'Start manual flight',
      () => {
        session.toggleManualFlight();
        renderPanel();
      },
    );
    const brake = button(
      flight.mode === 'Orbit mode' ? 'Exit orbit' : 'Brake / stop (Space)',
      () => {
        session.brakeFlight();
        renderPanel();
      },
    );
    manual.disabled = flight.driveLocked;
    brake.disabled = flight.driveLocked;
    actions.append(
      manual,
      brake,
      button('Open radar', () => show('radar')),
    );
    container.append(
      actions,
      block('small', 'WASD thrust · Release to coast · Space brakes · Escape releases control.'),
    );
  }

  function upgradeControl(option: CrewSession['upgradeOptions'][number]): HTMLButtonElement {
    const upgrade = button(option.label, () => {
      if (!session.requestUpgrade(option.id))
        inform('Upgrade unavailable or insufficient materials');
      renderPanel();
      updateStatus();
    });
    upgrade.disabled = !option.canOrder;
    attachCost(upgrade, option.cost);
    return upgrade;
  }

  function localUpgrades(container: HTMLElement, stations: readonly Station['id'][]): void {
    for (const station of stations) {
      const equipment = session.equipmentAt(station);
      if (equipment) container.append(upgradeControl(equipment));
      for (const option of session.installationsAt(station))
        container.append(upgradeControl(option));
    }
  }

  function radarControls(container: HTMLElement): void {
    const universe = session.systems.universe;
    container.append(
      block(
        'small',
        `Radar L${universe.radarLevel} · ${universe.radarRange} px · ${universe.knownIds.length} discoveries`,
      ),
    );
    if (session.layoutId === 'home-v4') {
      localUpgrades(container, ['pilotSeat']);
    } else {
      const upgrade = button('Upgrade radar', () => {
        session.upgradeRadar();
        renderPanel();
      });
      upgrade.disabled = universe.radarLevel >= 3;
      container.append(upgrade, block('small', 'Prototype upgrade · no material cost yet.'));
    }
    const map = readRadarMap(session.systems, radarSelection);
    const region = block('section', '', 'radar-map');
    region.setAttribute('aria-label', 'Navigation map');
    const inspect = (id: string) => {
      if (!session.targetReadout(id)) return;
      radarSelection = id;
      openTarget(id);
    };
    const drone = session.droneReadout;
    if (drone?.queued || drone?.active) {
      container.append(
        block(
          'small',
          drone.queued
            ? 'Mining drone waiting for a processor slot'
            : 'Mining drone · ' + drone.phase,
        ),
      );
      if (drone.queued || drone.phase === 'outbound' || drone.phase === 'mining') {
        container.append(
          button(drone.queued ? 'Cancel drone launch' : 'Recall mining drone', () => {
            session.recallMiningDrone();
            renderPanel();
          }),
        );
      }
    }
    const svaleLog = session.svaleLog;
    if (svaleLog) {
      const unread = svaleLog.find((entry) => entry.available && !entry.read);
      if (unread) container.append(block('small', unread.title + ' · Svale'));
      container.append(button('Open Svale log', () => inspect('wreck')));
    }
    const sector = map.sector ? map.sector.x + ':' + map.sector.y : 'Unknown';
    const heading = map.heading === null ? 'Stationary' : (Math.round(map.heading) % 360) + '°';
    region.append(
      block(
        'small',
        `Sector ${sector} · Range ${map.range ?? 'Unavailable'} px · Movement ${heading}`,
      ),
      renderRadarPlot(map, inspect),
      block('small', 'North up · distant targets on rim · green line: movement, not bow heading.'),
    );
    const list = block('div', '', 'queue-list');
    list.dataset.scrollKey = 'radar';
    for (const [index, target] of map.targets.entries()) {
      const readout = session.targetReadout(target.id);
      if (!readout) continue;
      const row = block('div', '', 'queue-row');
      const name = block('span', index + 1 + '. ' + target.name);
      const availability = readout.cometSearch
        ? readout.cometSearch.result
          ? 'Searched'
          : 'Unsearched'
        : readout.remaining + ' resources';
      name.append(
        block(
          'small',
          `${Math.round(target.distance)} px from center · ${target.outsideRange ? 'Outside radar range' : 'Within radar range'}` +
            (target.course ? ' · Current course' : ''),
        ),
        block('small', readout.distance + ' px from hull · ' + availability),
      );
      const open = button('Inspect', () => inspect(target.id));
      open.setAttribute('aria-label', `Inspect ${target.name}`);
      open.setAttribute('aria-pressed', String(target.selected));
      const course = button('Course', () => {
        const current = session.targetReadout(target.id);
        if (current?.canSetCourse) session.setCourse(target.id);
        renderPanel();
      });
      course.disabled = !readout.canSetCourse;
      course.setAttribute('aria-label', `Course to ${target.name}`);
      const controls = block('div', '', 'row-controls');
      controls.append(open, course);
      row.append(name, controls);
      list.append(row);
    }
    if (!list.childElementCount) list.append(block('small', 'No known targets to display.'));
    region.append(list);
    if (map.omittedCount)
      region.append(block('small', `${map.omittedCount} additional known targets not shown.`));
    container.append(
      region,
      button('Open collector', () => show('collector')),
    );
    if (session.miningEnabled) container.append(button('Open Mining Cannon', () => show('cannon')));
  }

  function targetControls(container: HTMLElement): void {
    const target = selectedSpaceTarget ? session.targetReadout(selectedSpaceTarget) : undefined;
    if (!target) {
      container.append(block('small', 'Target is no longer available.'));
      return;
    }
    const status = target.orbit?.active
      ? 'Orbit mode'
      : target.remaining === 0
        ? target.cometSearch
          ? 'Searched'
          : 'Exhausted'
        : !target.inRange
          ? 'Approach target'
          : !target.stopped
            ? target.kind === 'wreck' && session.evaEnabled
              ? 'In EVA range · automatic braking'
              : 'Brake before operation'
            : 'In range';
    container.append(block('small', `${target.kind} · ${status}`));
    const readout = block('div', '', 'readout');
    readout.append(
      block('small', 'Distance from hull'),
      block('strong', `${target.distance} px`),
      block('small', target.cometSearch ? 'Search status' : 'Resources remaining'),
      block(
        'strong',
        target.cometSearch
          ? target.cometSearch.result
            ? cometSearchLabels[target.cometSearch.result]
            : 'Unsearched'
          : String(target.remaining),
      ),
    );
    container.append(readout);
    const course = button('Set course', () => {
      session.setCourse(target.id);
      renderPanel();
    });
    course.disabled = !target.canSetCourse;
    const probe = target.kind === 'planet' ? session.probeReadout : null;
    const collect = button(
      session.evaEnabled && target.kind === 'wreck'
        ? 'Order EVA salvage'
        : probe
          ? 'Launch mining probe'
          : targetAction(target.kind),
      () => {
        if (target.kind === 'comet') {
          const result = session.searchComet(target.id);
          if (result) inform(cometSearchLabels[result]);
        } else if (target.kind === 'wreck' && session.evaEnabled) {
          if (!session.requestEvaSalvage(target.id))
            inform('EVA unavailable: check route, Airlock and Callum');
          else inform('EVA ordered');
        } else if (target.kind === 'wreck') {
          const result = session.salvageTarget(target.id);
          if (result)
            inform(result === 'coffin' ? 'Storage Coffin recovered' : 'Recovered 1 iron ore');
        } else if (session.mineTarget(target.id)) {
          if (target.kind === 'planet') inform(probe ? 'Probe launch ordered' : 'Probe launched');
        } else if (probe) {
          inform('Probe unavailable: check the launch path and the chamber door');
        }
        renderPanel();
      },
    );
    collect.disabled = target.cometSearch
      ? !!(target.cometSearch.result || target.cometSearch.requirement)
      : target.kind === 'wreck'
        ? !target.canSalvage
        : !target.canMine;
    if (target.miningRequirement) {
      container.append(block('small', target.miningRequirement));
    }
    if (probe) {
      container.append(block('small', probe.status + ' · Probe cargo: ' + probe.cargo + ' ore'));
      if (probe.active) {
        container.append(
          meter(
            'Launch chamber pressure',
            probe.pressure,
            1,
            Math.round(probe.pressure * 100) + '%',
          ),
          button('Recall mining probe', () => {
            session.probe?.recall();
            renderPanel();
          }),
        );
      }
    }
    const actions = block('div', '', 'actions');
    actions.append(course);
    if (target.orbit) {
      const orbit = button(target.orbit.active ? 'Exit orbit' : 'Enter orbit', () => {
        if (target.orbit?.active) session.brakeFlight();
        else session.enterOrbit(target.id);
        renderPanel();
      });
      orbit.disabled = !!target.orbit.requirement;
      actions.append(orbit);
      if (target.orbit.requirement) container.append(block('small', target.orbit.requirement));
      if (target.orbit.probe)
        container.append(block('small', 'Stay in orbit until the probe returns.'));
    }
    if (session.miningEnabled && target.kind === 'asteroid') {
      readout.append(block('small', 'Asteroid health'), block('strong', String(target.health)));
      actions.append(button('Mining Cannon', () => show('cannon')));
    } else actions.append(collect);
    if (target.cometSearch) {
      container.append(actions);
      if (!target.cometSearch.result)
        container.append(
          block(
            'small',
            target.cometSearch.requirement ?? 'Search the ice for a frozen seed sample.',
          ),
        );
      container.append(button('Back to radar', () => show('radar')));
      return;
    }
    container.append(actions);
    const drone = session.droneReadout;
    if (drone && target.kind === 'asteroid' && !drone.active && !drone.queued) {
      const launch = button('Launch mining drone', () => {
        if (!session.requestMiningDrone(target.id)) inform('No clear route from the Drone Dock');
        renderPanel();
      });
      launch.disabled = !!target.droneRequirement;
      container.append(launch);
      if (target.droneRequirement) container.append(block('small', target.droneRequirement));
    }
    if (target.svaleLog) {
      const log = block('section', '');
      log.setAttribute('aria-label', 'Svale log');
      for (const entry of target.svaleLog) {
        if (entry.read) log.append(block('strong', entry.title), block('p', entry.text));
        else if (entry.available)
          log.append(
            button(entry.title, () => {
              if (session.readSvaleLog(entry.id)) renderPanel();
            }),
          );
      }
      container.append(log);
    }
    if (session.miningEnabled && target.kind === 'asteroid')
      container.append(
        block('small', 'Automatic physical mining. Set course and stop within cannon range.'),
      );
    if (session.evaEnabled && target.kind === 'wreck')
      container.append(
        block(
          'small',
          'Physical EVA · restore Airlock and approach within 240 px. The ship brakes automatically.',
        ),
      );
    container.append(button('Back to radar', () => show('radar')));
  }

  function renderPanel(): void {
    lastProduction = `${session.productionRevision}:${session.canOrder}:${session.transportPolicy}:${session.machinePriority}:${session.exploration.coffinFound}:${JSON.stringify(session.productionRows)}`;
    const panelKey =
      panel +
      (panel === 'computer'
        ? ':' + workTab
        : panel === 'settings'
          ? ':' + settingsTab
          : panel === 'target'
            ? ':' + selectedSpaceTarget
            : '');
    const samePanel = details.dataset.panel === panelKey;
    const savedScroll = new Map(
      Array.from(details.querySelectorAll<HTMLElement>('[data-scroll-key]')).map((item) => [
        item.dataset.scrollKey,
        item.scrollTop,
      ]),
    );
    const scrollTop = samePanel ? details.scrollTop : 0;
    const focused =
      samePanel &&
      details.contains(document.activeElement) &&
      document.activeElement instanceof HTMLButtonElement
        ? (document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent)
        : null;
    details.dataset.panel = panelKey;
    details.hidden = !visible || panel === '';
    details.replaceChildren();
    if (!panel) return;
    const heading = block('div', '', 'heading');
    const titles: Record<Exclude<Panel, ''>, string> = {
      furniture: selectedFurniture,
      tasks: 'Equipment directory',
      doors: 'Doors',
      lights: 'Lighting',
      computer: 'Work PC',
      construction: 'Construction PC',
      station: selected?.name ?? 'Equipment',
      production: 'Smelter',
      inventory: 'Black Hole Storage Coffin',
      robot: 'Pip · Cargo Bot',
      cockpit: 'Cockpit',
      radar: 'Radar',
      target: selectedSpaceTarget
        ? (session.targetReadout(selectedSpaceTarget)?.name ?? 'Target')
        : 'Target',
      cannon: 'Mining Cannon',
      collector: 'Magnetic Collector',
      solar: selected?.id === 'batteryBank' ? 'Battery bank' : 'Solar array',
      settings: 'Settings',
      room: roomNames[selectedRoomId] ?? 'Room',
      expansion: 'Expansion hatch',
    };
    const title =
      panel === 'computer'
        ? `${titles.computer} · Lv. ${director.level} · ${director.capacity} slots`
        : titles[panel];
    heading.append(block('strong', title), button('Close', close));
    details.append(heading);
    const content = block('div', '', 'stack');
    blueprintControls(content);
    const eva = session.evaReadout;
    if (eva?.failure) content.append(block('small', eva.failure));
    if (eva?.active) {
      content.append(
        block('strong', 'EVA · ' + eva.phase),
        block('small', 'Drive locked · ' + Math.round(eva.cableLength) + ' px tether'),
        meter('Airlock pressure', eva.pressure, 1, Math.round(eva.pressure * 100) + '%'),
        meter('Exterior work', eva.progress, 1, Math.round(eva.progress * 100) + '%'),
        block(
          'small',
          eva.holdingCargo ? 'Cargo secured · deliver to storage' : 'No recovered cargo',
        ),
      );
      const recall = button('Recall EVA', () => {
        session.recallEva();
        renderPanel();
      });
      recall.disabled = eva.recalling;
      content.append(recall);
    }
    if (panel === 'computer') {
      if (session.workPcAvailable) computerControls(content);
      else
        content.append(
          block(
            'small',
            'Work PC is offline. Restore Cargo hold to bring it online. Room repairs do not require a computer.',
          ),
        );
    }
    if (panel === 'construction') {
      if (session.constructionAvailable) {
        const assignment = session.builderAssignment;
        if (assignment) {
          const assign = button(
            assignment.assigned ? 'Return construction to Callum' : 'Assign Pip to construction',
            () => {
              session.setBuilderAssignment(!assignment.assigned);
              renderPanel();
            },
          );
          assign.disabled = !assignment.canChange;
          content.append(assign);
        }
        buildControls(content);
      } else
        content.append(
          block(
            'small',
            'Construction PC is offline. Restore Workshop to bring it online. Existing rooms are restored from their own menus.',
          ),
        );
    }
    if (panel === 'expansion') {
      content.append(
        block('small', selectedPort + ' · Sealed hull connection'),
        block('small', 'Attach future tunnels and modules here. Construction PC is required.'),
      );
      if (session.constructionAvailable)
        content.append(button('Open Construction PC', () => choose(stationFor('constructionPc'))));
    }
    if (panel === 'room') {
      const room = session.roomReadout(selectedRoomId);
      content.append(
        block('small', room.locked ? 'Offline · restoration required' : 'Operational'),
      );
      if (!room.locked && !editor.active) {
        localUpgrades(content, session.roomUpgradeStations(room.roomId));
        const section = session.builtSections.find(({ id }) => 'module-' + id === room.roomId);
        if (section && session.constructionAvailable) {
          content.append(
            button('Relocate section', () => {
              if (!editor.begin(section.id)) inform('Section unavailable');
              renderPanel();
            }),
          );
        }
      }
      if (room.locked) {
        if (room.supported) {
          content.append(
            meter('Restoration', room.progress, 1, `${Math.floor(room.progress * 100)}%`),
            block('small', `${room.seconds} s active work`),
          );
          if (room.prerequisites.length) {
            content.append(block('small', 'Restore first: ' + room.prerequisites.join(', ')));
          }
          content.append(block('small', room.service));
          if (room.queueRequirement) content.append(block('small', room.queueRequirement));
          const restore = button(room.queued ? 'Restoration queued' : 'Restore Room', () => {
            if (!session.requestRestoration(room.roomId)) inform('Missing materials or queue full');
            renderPanel();
          });
          restore.disabled = !room.canOrder || !session.canOrder;
          attachCost(restore, room.cost);
          content.append(restore);
        } else
          content.append(
            block(
              'small',
              'Restoration requirements and equipment are planned for a later system.',
            ),
          );
      } else if (room.roomId === 'makerLab') {
        content.append(block('small', 'Crafting workshop · Workbench and Fabricator'));
        content.append(
          block('small', `Iron bars available: ${session.ironBars.available}`),
          block('small', session.craftPowerSummary),
        );
        for (const recipe of session.craftingRecipes) {
          const order = button(recipe.label, () => {
            if (!session.requestCraft(recipe.id))
              inform('Missing materials, prerequisites or queue full');
            renderPanel();
          });
          order.disabled = !recipe.canOrder;
          attachCost(order, recipe.cost);
          content.append(block('small', recipe.detail), order);
        }
        content.append(
          block(
            'small',
            `Metal plates: ${session.components.metalPlate.total} · Mechanical parts: ${session.components.mechanicalPart.total}`,
          ),
          block('small', 'Components are delivered to storage. Manage orders at the Work PC.'),
        );
      } else if (room.roomId === 'storage') {
        if (session.miningEnabled)
          content.append(button('Open collector', () => show('collector')));
        if (room.canRecoverScrap)
          content.append(
            button('Recover scrap from cargo', () => {
              session.recoverRoomScrap();
              renderPanel();
            }),
          );
        storageControls(content);
      } else if (room.roomId === 'collection' && session.miningEnabled) {
        content.append(
          button('Mining Cannon', () => show('cannon')),
          button('Magnetic Collector', () => show('collector')),
        );
      }
    }
    if (panel === 'cockpit') cockpitControls(content);
    if (panel === 'radar') radarControls(content);
    if (panel === 'target') targetControls(content);
    if (panel === 'settings') settingsControls(content);
    if (panel === 'furniture')
      content.append(block('small', 'No storage or equipment installed in this furniture yet.'));
    if (panel === 'solar') {
      const solar = session.solarReadout;
      content.append(
        meter('Generation', solar.generation, solar.capacity, `${solar.generation} W`),
        meter('Demand', solar.demand, solar.capacity, `${solar.demand} W`),
      );
      if (solar.battery) {
        content.append(meter('Battery charge', solar.battery.percent, 100, solar.battery.status));
      }
      if (solar.powerPriority) {
        content.append(
          button(`Power priority · ${solar.powerPriority}`, () => {
            session.togglePowerPriority();
            renderPanel();
          }),
        );
      }
      content.append(
        button(session.systems.solarEnabled ? 'Solar: On' : 'Solar: Off', () => {
          session.systems.solarEnabled = !session.systems.solarEnabled;
          renderPanel();
        }),
      );
      if (eva) {
        content.append(
          block('small', eva.solarDamaged ? 'Solar array damaged' : 'Solar array operational'),
        );
        const repair = button(
          eva.solarDamaged ? 'Order exterior repair' : 'Test solar fault (EVA)',
          () => {
            const ok = eva.solarDamaged ? session.requestEvaRepair() : session.testEvaSolarFault();
            if (!ok) inform('EVA repair unavailable');
            renderPanel();
          },
        );
        repair.disabled = !(eva.solarDamaged ? eva.canRepair : eva.canStart);
        content.append(repair);
      }
    }
    if ((panel === 'cannon' || panel === 'collector') && session.mining) {
      const mining = session.mining;
      const info = session.miningReadout;
      if (info) {
        const cannon = panel === 'cannon';
        const equipment = cannon ? info.cannon : info.collector;
        content.append(
          block(
            'small',
            `Level ${equipment.level} / ${cannon ? 10 : 3} · ${info.ready ? 'Operational' : 'Offline'}`,
          ),
          block(
            'small',
            `Range ${equipment.range} px · Power ${cannon ? info.power.cannon : info.power.collector} / ${equipment.watts} W`,
          ),
        );
        if (!info.ready)
          content.append(button('Restore Collection Room', () => openRoom('collection')));
        if (cannon) {
          content.append(
            block(
              'small',
              `Interval ${info.cannon.cooldownSeconds} s · Spread ±${info.cannon.spreadDegrees}°`,
            ),
            button(info.automatic ? 'Automatic: On' : 'Automatic: Off', () => {
              mining.cannon.setAutomatic(!mining.cannon.automaticEnabled);
              renderPanel();
            }),
          );
        } else {
          content.append(
            block('small', `Field: ${info.collectorActive ? 'Active' : 'Inactive'}`),
            block('small', `Caught total: ${info.captured} ore`),
            block(
              'small',
              `Buffer ${info.buffered} / ${info.collector.capacity} · Incoming ${info.incoming} · Delivered ${info.delivered}`,
            ),
            block('small', `Carrier: ${info.carrierLabel}`),
            button(info.collectorEnabled ? 'Magnet: On' : 'Magnet: Off', () => {
              mining.collectorEnabled = !mining.collectorEnabled;
              renderPanel();
            }),
          );
        }
        if (!cannon && info.debrisSites.length) {
          content.append(block('strong', 'Outstanding debris sites'));
          for (const site of info.debrisSites)
            content.append(
              button(`Return to ${site.name} · ${site.count} fragments`, () => {
                session.setCourse(site.id);
                renderPanel();
              }),
            );
          if (info.omittedDebrisSites)
            content.append(block('small', `${info.omittedDebrisSites} more sites`));
        }
        const next = cannon ? info.next : info.collectorNext;
        const upgrade = cannon ? info.upgrade : info.collectorUpgrade;
        if (next && !upgrade) {
          const option = session.upgradeOptions.find(({ id }) => id === panel);
          if (option) content.append(upgradeControl(option));
        }
        if (upgrade) {
          const cancel = button('Cancel upgrade', () => {
            if (cannon) mining.cannon.cancelUpgrade();
            else mining.cancelCollector();
            renderPanel();
          });
          cancel.disabled = upgrade.stage !== 'reserved';
          content.append(
            block(
              'small',
              `Upgrade: ${upgrade.stage} · ${Math.floor(upgrade.progressSeconds)} s worked`,
            ),
            cancel,
          );
        }
      }
    } else if (panel === 'collector') {
      const level = session.systems.universe.collectorLevel;
      if (!session.collectorAvailable) {
        content.append(button('Restore Collection Room', () => openRoom('collection')));
      }
      content.append(
        block('small', `Collector level ${level} / 3`),
        block('small', 'Prototype upgrade. Physical collector and magnet are planned.'),
      );
      if (session.layoutId === 'home-v4') {
        localUpgrades(content, ['collectorIntake']);
      } else {
        const upgrade = button('Upgrade collector', () => {
          session.upgradeCollector();
          renderPanel();
        });
        upgrade.disabled = level >= 3 || !session.collectorAvailable;
        content.append(upgrade);
      }
    }
    if (panel === 'robot') {
      if (session.botAvailable) {
        robotControls(content);
        if (selected) localUpgrades(content, [selected.id]);
        const capacity = session.robotCapacity;
        if (capacity)
          content.append(block('small', `Processor slots ${capacity.active}/${capacity.maximum}`));
      } else {
        const pip = session.roomReadout('pip');
        content.append(
          block('small', `${pip.seconds} s active work`),
          meter('Pip commissioning', pip.progress, 1, `${Math.floor(pip.progress * 100)}%`),
        );
        if (pip.prerequisites.length) {
          content.append(block('small', 'Restore first: ' + pip.prerequisites.join(', ')));
        }
        const commission = button(pip.queued ? 'Commissioning queued' : 'Commission Pip', () => {
          if (!session.requestRestoration('pip'))
            inform('Missing materials, prerequisites or queue full');
          renderPanel();
        });
        commission.disabled = !pip.canOrder || !session.canOrder;
        attachCost(commission, pip.cost);
        content.append(commission);
      }
    }
    if (panel === 'production' || panel === 'inventory') productionControls(content, panel);
    if (panel === 'production') localUpgrades(content, ['furnace']);
    if (panel === 'tasks') {
      const actions = block('div', '', 'actions');
      for (const station of stations) actions.append(button(station.action, () => choose(station)));
      for (const room of world.rooms.filter((entry) => world.lockedRooms?.has(entry.id)))
        actions.append(
          button('Restore ' + (roomNames[room.id] ?? room.id), () => openRoom(room.id)),
        );
      content.append(actions);
    }
    if (panel === 'station' && selected) {
      const station = selected;
      localUpgrades(content, [station.id]);
      content.append(block('div', 'Callum will handle this order automatically.', 'muted'));
      if (station.id === 'reactor') {
        content.append(block('small', session.powerSummary));
        content.append(button('Open solar array', () => show('solar')));
      }
      const food = session.foodReadout;
      if (food.meal && (station.id === 'foodFridge' || station.id === 'foodCultivator')) {
        content.append(
          block('small', food.meal.state),
          block(
            'small',
            `Reserved: ${food.meal.heldTomatoes} tomatoes · ${food.meal.heldCultured} cultured`,
          ),
          block(
            'small',
            `Meals: Ellie ${food.meal.consumed.ellie} · Callum ${food.meal.consumed.callum}`,
          ),
          block(
            'small',
            `Meal bonus: Ellie +${food.meal.ellieBonusPercent}% · Callum +${food.meal.callumBonusPercent}%`,
          ),
        );
      }
      if (food.active && station.id === 'foodFridge') {
        content.append(
          meter(
            'Refrigerator',
            food.tomatoes,
            food.fridgeCapacity,
            `${food.tomatoes}/${food.fridgeCapacity} tomato portions`,
          ),
        );
        const slots = block('div', '', 'inventory-grid');
        slots.setAttribute('aria-label', 'Refrigerator slots');
        for (const slot of food.slots) {
          const cell = block(
            'div',
            slot.filled ? '1' : '',
            'inventory-slot' + (slot.filled ? '' : ' empty'),
          );
          cell.setAttribute('aria-label', slot.filled ? 'Tomato portion' : 'Empty slot');
          slots.append(cell);
        }
        content.append(slots);
        if (food.carrying) content.append(block('small', 'A tomato is reserved for delivery.'));
      } else if (food.active && station.id === 'foodCultivator') {
        content.append(
          meter(
            'Culture tray',
            food.cultured,
            food.cultureCapacity,
            `${food.cultured}/${food.cultureCapacity} portions`,
          ),
          meter('Cultivation', food.progress, 1, food.state),
          block('small', food.demand + ' W demand'),
          button(food.enabled ? 'Turn off' : 'Turn on', () => {
            session.food.toggle();
            renderPanel();
          }),
        );
      } else if (station.id === 'foodFridge' || station.id === 'foodCultivator') {
        content.append(
          block('small', 'Legacy furniture · food production is not active in this layout.'),
        );
      }
      if (station.id === 'garden') {
        const status = !director.plantsReady
          ? 'Growing'
          : !session.food.canHarvest
            ? 'Waiting for refrigerator space or delivery'
            : 'Ready to harvest';
        content.append(
          block(
            'div',
            status +
              (food.active
                ? ` · Tomatoes delivered: ${food.tomatoes}`
                : ` · Herbs: ${director.herbCount}`),
          ),
        );
        content.append(
          button('Auto Harvest ' + (director.harvestAutomatically ? 'ON' : 'OFF'), () => {
            director.toggleAutoHarvest();
            renderPanel();
          }),
        );
      }
      content.append(button('Queue ' + station.action, () => queueOrder(station)));
    }
    if (panel === 'doors') {
      const actions = block('div', '', 'actions');
      for (const [index, door] of world.doors.entries()) {
        if (door.passage) continue;
        const name =
          world.layoutId === 'home-v4'
            ? door.roomIds
              .filter((id) => id !== 'main-corridor')
              .map((id) => roomNames[id] ?? id)
              .join(' / ')
            : (doorNames[index] ?? door.roomIds.join(' / '));
        actions.append(button(`${name} · ${door.open ? 'Open' : 'Shut'}`, () => toggleDoor(door)));
      }
      content.append(actions);
    }
    if (panel === 'lights') {
      const label = block('label', 'Ambient light: ');
      const input = document.createElement('input');
      input.type = 'range';
      input.min = '14';
      input.max = '75';
      input.value = String(ambient);
      const output = block('output', ambient + '%');
      input.addEventListener('input', () => {
        ambient = Number(input.value);
        output.textContent = ambient + '%';
      });
      label.append(input, output);
      content.append(label);
      const actions = block('div', '', 'actions');
      for (const light of lightControls) {
        const control = button(light.label + ' · ' + light.key, () => {
          power[light.id] = !power[light.id];
          renderPanel();
        });
        control.setAttribute('aria-pressed', String(power[light.id]));
        actions.append(control);
      }
      content.append(actions);
    }
    details.append(content);
    details.scrollTop = scrollTop;
    if (samePanel)
      for (const list of Array.from(details.querySelectorAll<HTMLElement>('[data-scroll-key]'))) {
        list.scrollTop = savedScroll.get(list.dataset.scrollKey) ?? 0;
      }
    if (focused) {
      Array.from(details.querySelectorAll('button'))
        .find((entry) => (entry.getAttribute('aria-label') ?? entry.textContent) === focused)
        ?.focus({ preventScroll: true });
    }
  }

  function routeForSelection() {
    if (!selected) return travel.route;
    return travel.findRoute(new Set(selected.tiles.map(tileKey)));
  }

  function read(): SceneOptions {
    const { buildingProgress, restorationWeld, damagedPip } = session;
    const { accessRoom } = session.restoration;
    const probe = session.probeReadout;
    const probePosition = session.probePosition;
    const dronePosition = session.droneReadout?.position;
    const highlight =
      hovered?.action === 'select'
        ? hovered.fixture
        : world.fixtures.find((fixture) => fixture.id === selected?.id);
    return {
      power,
      battery: session.systems.batteryGauges,
      ambient: ambient / 100,
      reducedEffects,
      route: routeForSelection(),
      showRoute: visible && (routeMode || panel === 'station'),
      grid: visible && grid,
      highlight: visible ? highlight : undefined,
      selected: panel === 'station',
      ellieFeet: ellie.feet,
      ellieSleeping: director.childSleeping,
      ellieDirection: ellie.travel.direction,
      elliePlay: ellie.play,
      pcLevel: director.level,
      plantsReady: director.plantsReady,
      carriedMaterial: session.callumCargo,
      ...(session.food.active ? { carriedFood: session.food.carryingHarvest } : {}),
      ...(session.botAvailable
        ? { botFeet: session.bot.travel.feet, botCharging: session.bot.charging }
        : damagedPip
          ? { botFeet: damagedPip.position, botDamaged: true, botCarried: damagedPip.carried }
          : {}),
      botDirection: session.bot.travel.direction,
      botCargo: session.botCargo,
      botActivity: session.bot.pose,
      furnaceWorking: session.furnaceWorking,
      televisionActive: session.televisionActive,
      ...(buildingProgress !== null ? { buildingProgress } : {}),
      ...(restorationWeld ? { restorationWeld } : {}),
      ...(accessRoom ? { restorationAccess: accessRoom } : {}),
      blueprints: [
        ...session.blueprints.filter((entry) => entry.room.id !== 'module-' + editor.id),
        ...(editor.preview ? [editor.preview] : []),
      ],
      solarEnabled: session.systems.solarEnabled,
      flightPosition: session.systems.position,
      flightOrbit: session.systems.orbitPath,
      flightThrust: session.systems.thrust,
      universe: session.systems.universe,
      ...(session.miningVisuals
        ? { mining: session.miningVisuals, collectorBlocked: session.collectorBlocked }
        : {}),
      evaMode: session.evaEnabled,
      evaSolarDamaged: session.evaReadout?.solarDamaged ?? false,
      ...(session.evaVisuals ? { eva: session.evaVisuals } : {}),
      ...(probe?.bayId ? { probeCradle: probe.bayId, probeFloorOpen: probe.floorOpen } : {}),
      ...(probePosition ? { probePosition } : {}),
      ...(dronePosition ? { dronePosition } : {}),
      pilotSeated: session.pilotSeated,
      coffinFound: session.exploration.coffinFound,
      coffinItems: session.storedMaterialUnits,
      asteroidOre: session.exploration.asteroidOre,
      wreckSalvaged: session.exploration.wreckSalvaged,
      salvageReady: session.canSalvageWreck,
    };
  }

  function update(): void {
    updateStatus();
    if (
      panelPointerDown ||
      draggingBuild ||
      (details.contains(document.activeElement) &&
        document.activeElement instanceof HTMLSelectElement)
    )
      return;
    const productionKey = `${session.productionRevision}:${session.canOrder}:${session.transportPolicy}:${session.machinePriority}:${session.exploration.coffinFound}:${JSON.stringify(session.productionRows)}`;
    if (productionKey !== lastProduction) {
      lastProduction = productionKey;
      if (panel === 'production' || panel === 'inventory') renderPanel();
    }
    const key = session.queueRevision;
    if (key !== lastQueue) {
      lastQueue = key;
      if (
        [
          'computer',
          'construction',
          'robot',
          'cockpit',
          'radar',
          'target',
          'solar',
          'cannon',
          'collector',
          'room',
        ].includes(panel) ||
        (panel === 'station' &&
          ['garden', 'reactor', 'foodFridge', 'foodCultivator'].includes(selected?.id ?? ''))
      )
        renderPanel();
    }
  }

  function toggleGrid(): void {
    grid = !grid;
    document.getElementById('grid')?.setAttribute('aria-pressed', String(grid));
  }
  function toggleRoute(): void {
    routeMode = !routeMode;
    document.getElementById('route')?.setAttribute('aria-pressed', String(routeMode));
  }

  function resize(): void {
    paintSpace(backdrop);
  }
  resize();
  window.addEventListener('resize', resize, { signal });
  const scene = startScene(canvas, world, art, travel, read, updateCamera);
  stopSimulation = session.start(update);
  canvas.addEventListener(
    'mousemove',
    (event) => {
      hovered = visible ? scene.hit(event) : undefined;
      canvas.classList.toggle('active', !!hovered);
    },
    { signal },
  );
  canvas.addEventListener(
    'mouseleave',
    () => {
      hovered = undefined;
    },
    { signal },
  );
  canvas.addEventListener(
    'click',
    (event) => {
      if (!visible) {
        toggleVisibility();
        return;
      }
      if (editor.active) {
        editor.point(scene.tileAt(event));
        renderPanel();
        return;
      }
      const hit = scene.hit(event);
      if (!hit) {
        close();
        return;
      }
      if (hit.action === 'solar' || hit.action === 'cannon' || hit.action === 'collector')
        show(hit.action);
      else if (hit.action === 'hatch') toggleDoor(hit.door);
      else if (hit.action === 'room') openRoom(hit.roomId);
      else if (hit.action === 'expansion') {
        selectedPort = hit.portId;
        show('expansion');
      } else if (hit.action === 'select') {
        const station = stationFor(hit.fixture.id);
        if (station) choose(station);
        else {
          close();
          selectedFurniture = furnitureName(hit.fixture.id);
          panel = 'furniture';
          renderPanel();
        }
      } else if (hit.action === 'space-target') {
        openTarget(hit.targetId);
      } else if (hit.action === 'actor') {
        if (hit.actorId === 'ellie') choose(stationFor('ellie'));
        else if (hit.actorId === 'pip') show('robot');
        else choose(stationFor('desk'));
      } else if (hit.action !== 'anomaly') power[hit.action] = !power[hit.action];
    },
    { signal },
  );
  const controls: Record<string, () => void> = {
    'zoom-in': () => scene.zoom(1),
    'zoom-out': () => scene.zoom(-1),
    fit: () => scene.resetCamera(),
    pc: () => choose(stationFor('desk')),
    construction: () => choose(stationFor('constructionPc')),
    pip: () => show('robot'),
    inventory: () => choose(stationFor('coffin')),
    navigation: () => choose(stationFor('pilotSeat')),
    radar: () => show('radar'),
    settings: () => show('settings'),
    hide: toggleVisibility,
  };
  for (const [id, action] of Object.entries(controls))
    element(id).addEventListener('click', action, { signal });
  window.addEventListener(
    'keydown',
    (event) => {
      if (
        event.code === 'Space' &&
        event.target instanceof HTMLButtonElement &&
        event.target.closest('.radar-map')
      )
        return;
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      )
        return;
      if (session.setFlightKey(event.code, true)) {
        event.preventDefault();
        return;
      }
      if (event.code === 'Escape' && session.systems.manualRequested) {
        session.toggleManualFlight();
        renderPanel();
        return;
      }
      if (event.repeat) return;
      const light = lightControls.find((entry) => 'Key' + entry.key === event.code);
      if (light) {
        power[light.id] = !power[light.id];
        return;
      }
      const keys: Record<string, () => void> = {
        Equal: () => scene.zoom(1),
        Minus: () => scene.zoom(-1),
        Digit0: () => scene.resetCamera(),
        KeyA: () => choose(stationFor('desk')),
        KeyR: toggleRoute,
        KeyG: toggleGrid,
        KeyO: () => show('doors'),
        KeyL: () => show('lights'),
        KeyH: toggleVisibility,
        KeyS: () => choose(stationFor('bed')),
        KeyJ: () => choose(stationFor('ellie')),
        Escape: () => {
          if (!visible) toggleVisibility();
          else close();
        },
      };
      keys[event.code]?.();
    },
    { signal },
  );
  window.addEventListener(
    'keyup',
    (event) => {
      session.setFlightKey(event.code, false);
    },
    { signal },
  );
  window.addEventListener('blur', () => session.systems.releaseKeys(), { signal });
  const fileInput = element<HTMLInputElement>('load-file');
  fileInput.addEventListener(
    'change',
    () => {
      const file = fileInput.files?.[0];
      fileInput.value = '';
      if (!file || saving) return;
      saving = true;
      void importCheckpoint(session, file)
        .then(() => {
          scene.resetAudio();
          stopSimulation?.();
          stopSimulation = session.start(update);
          close();
          update();
          inform('Save file loaded');
        })
        .catch((error: unknown) => {
          inform('Invalid save file: ' + String(error));
        })
        .finally(() => {
          saving = false;
        });
    },
    { signal },
  );
  window.addEventListener(
    'pagehide',
    () => {
      scene.stop();
      stopSimulation?.();
      persistence.dispose();
      window.clearTimeout(noteTimer);
      abort.abort();
    },
    { signal, once: true },
  );
  updateStatus();
  if (resumed) inform('Saved game resumed');
  else if (!persistence.writable)
    inform('Local saves unavailable or another tab owns this slot. Save file is available.');
}

void start().catch((error: unknown) => {
  const failure = element('error');
  failure.hidden = false;
  failure.textContent = 'Could not start the ship: ' + String(error);
});
