import { createSelectedHome, roomNames, stationFor as findStation, stationsFor, } from '@game/content/home.ts';
import { equipmentRoom, } from '@game/content/restoredEquipment.ts';
import { loadSprites, } from '@game/render/crew.ts';
import { lightControls, } from '@game/render/fixtures.ts';
import { startScene, } from '@game/render/scene.ts';
import { paintSpace, } from '@game/render/space.ts';
import { BlueprintEditor, } from '@game/sim/blueprintEditor.ts';
import { inventoryPage, slotDescription, slotsPerPage, } from '@game/sim/inventoryGrid.ts';
import { furnitureName, settingsTabs, targetAction, workTabs, } from '@game/sim/panels.ts';
import { shortestRoute, } from '@game/sim/path.ts';
import { machinePriorities, } from '@game/sim/production.ts';
import { downloadCheckpoint, importCheckpoint, SessionPersistence, } from '@game/sim/saveSlot.ts';
import { CrewSession, demoTimes, doorNames, stationPanelFor, } from '@game/sim/session.ts';
import { tileKey, } from '@game/sim/ship.ts';
import { transportModeLabels, transportModes, } from '@game/sim/transportPolicy.ts';
// Standalone test adapter. It deliberately reuses the Vue game's model and renderer.
function element(id) {
    const found = document.getElementById(id);
    if (!found)
        throw new Error('Missing element: ' + id);
    return found;
}
function button(label, action) {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    node.addEventListener('click', action);
    return node;
}
function block(tag, text = '', className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = className;
    return node;
}
async function start() {
    const canvas = element('deck');
    const backdrop = element('space');
    const details = element('details');
    const note = element('note');
    const zoomIn = element('zoom-in');
    const zoomOut = element('zoom-out');
    const fit = element('fit');
    const art = await loadSprites();
    const world = createSelectedHome();
    const stations = stationsFor(world);
    const stationFor = (id) => findStation(id, world);
    const session = new CrewSession(world, undefined, 20);
    session.setTransportPolicy('auto');
    const persistence = new SessionPersistence(session);
    const resumed = await persistence.open();
    const editor = new BlueprintEditor(session);
    const { travel, director, ellie } = session;
    const abort = new AbortController();
    const { signal } = abort;
    const power = {
        ceiling: true,
        torch: true,
        bed: true,
        terminal: true,
        bridge: true,
        furnace: true,
        coffin: true,
        reactor: true,
    };
    let panel = '';
    let workTab = 'work';
    let settingsTab = 'game';
    let selected;
    let selectedSpaceTarget = null;
    let selectedFurniture = '';
    let selectedRoomId = '';
    let selectedPort = '';
    let hovered;
    let visible = true;
    let soundOn = false;
    let grid = false;
    let routeMode = false;
    let ambient = 44;
    let reducedEffects = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastQueue = '';
    let lastProduction = '';
    let noteTimer;
    let scene;
    let stopSimulation;
    let saving = false;
    let draggingBuild = null;
    let panelPointerDown = false;
    details.addEventListener('pointerdown', () => { panelPointerDown = true; }, { signal });
    window.addEventListener('pointerup', () => { panelPointerDown = false; }, { signal });
    window.addEventListener('pointercancel', () => { panelPointerDown = false; }, { signal });
    window.addEventListener('blur', () => { panelPointerDown = false; }, { signal });
    let inventoryPageIndex = 0;
    let selectedSlot = 0;
    const itemIcons = {
        ironOre: art.equipment.stockIronOre?.toDataURL() ?? '',
        ironBar: art.equipment.stockIronIngot?.toDataURL() ?? '',
        scrap: art.equipment.stockIronOre?.toDataURL() ?? '',
    };
    element('callum').src = art.callum;
    element('ellie').src = art.ellie;
    function inform(message) {
        note.textContent = message;
        window.clearTimeout(noteTimer);
        noteTimer = window.setTimeout(() => { note.textContent = ''; }, 2400);
    }
    function setText(id, value) {
        const node = element(id);
        if (node.textContent !== value)
            node.textContent = value;
    }
    function updateStatus() {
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
        setText('flight-target', flight.distance === null ? flight.target : `${flight.target} · ${Math.round(flight.distance)} px`);
        element('flight-speed-meter').value = flight.speed;
    }
    function updateCamera(camera) {
        fit.textContent = camera.zoomLabel;
        zoomIn.disabled = !camera.canZoomIn;
        zoomOut.disabled = !camera.canZoomOut;
        hovered = undefined;
    }
    function close() {
        editor.cancel();
        panel = '';
        session.setComputerOpen(false);
        selected = undefined;
        selectedSpaceTarget = null;
        renderPanel();
    }
    function choose(station) {
        if (!station)
            return;
        const room = world.rooms.find((entry) => world.lockedRooms?.has(entry.id) && station.tiles.some((point) => point.x >= entry.x && point.x < entry.x + entry.width && point.y >= entry.y && point.y < entry.y + entry.height));
        if (room) {
            openRoom(room.id);
            return;
        }
        const restoredRoom = equipmentRoom(station.id);
        if (restoredRoom) {
            openRoom(restoredRoom);
            return;
        }
        if (station.id === 'coffin' && world.layoutId === 'home-v4' && !session.exploration.coffinFound) {
            openRoom('storage');
            return;
        }
        editor.cancel();
        selected = station;
        selectedSpaceTarget = null;
        panel = stationPanelFor(station.id);
        if (panel === 'computer')
            workTab = 'work';
        session.setComputerOpen(panel === 'computer');
        renderPanel();
    }
    function openRoom(id) {
        editor.cancel();
        selected = undefined;
        selectedSpaceTarget = null;
        selectedRoomId = id;
        panel = 'room';
        session.setComputerOpen(false);
        renderPanel();
    }
    function openTarget(id) {
        editor.cancel();
        selected = undefined;
        selectedSpaceTarget = id;
        panel = 'target';
        session.systems.universe.observe(id);
        session.setComputerOpen(false);
        renderPanel();
    }
    function show(view) {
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
    function toggleDoor(door) {
        if (!session.toggleDoor(door)) {
            inform('An actor is in or approaching the doorway');
            return;
        }
        if (panel === 'doors')
            renderPanel();
    }
    function toggleVisibility() {
        visible = !visible;
        for (const id of ['crew', 'camera', 'dock'])
            element(id).hidden = !visible;
        details.hidden = !visible || panel === '';
        updateStatus();
        hovered = undefined;
    }
    function queueOrder(station) {
        if (director.enqueue(station.id)) {
            inform('Added to the work queue');
            close();
        }
        else
            inform('Computer queue full. Upgrade the PC for more slots.');
        updateStatus();
    }
    function storageControls(container) {
        const page = inventoryPage({ ironOre: session.ironOre, ironBar: session.ironBars, scrap: session.scrap }, inventoryPageIndex);
        inventoryPageIndex = page.page;
        const title = block('div', '', 'line');
        title.append(block('strong', session.exploration.coffinFound ? 'Black Hole Storage Coffin' : 'Cargo hold · salvage crates'), block('small', `${session.exploration.coffinFound ? 'Unlimited' : 'Temporary storage'} · ${page.used} stacks`));
        container.append(title);
        const grid = block('div', '', 'inventory-grid');
        const description = block('small', 'Select an inventory slot', 'slot-info');
        for (const slot of page.slots) {
            const label = slotDescription(slot);
            const cell = button('', () => {
                selectedSlot = slot.index;
                grid.querySelectorAll('button').forEach((entry) => entry.setAttribute('aria-pressed', 'false'));
                cell.setAttribute('aria-pressed', 'true');
                description.textContent = label;
            });
            cell.className = 'inventory-slot' + (slot.material ? '' : ' empty') + (slot.reserved ? ' reserved' : '');
            cell.title = label;
            cell.setAttribute('aria-label', label);
            cell.setAttribute('aria-pressed', String(selectedSlot === slot.index));
            if (selectedSlot === slot.index)
                description.textContent = label;
            if (slot.material) {
                const image = document.createElement('img');
                image.src = itemIcons[slot.material];
                image.alt = '';
                cell.append(image, block('span', String(slot.quantity), 'quantity'));
                if (slot.reserved)
                    cell.append(block('span', `R${slot.reserved}`, 'reservation'));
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
    function meter(label, value, maximum, description) {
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
    function optionSelect(label, values, current, change, disabled = false) {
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
            if (chosen)
                change(chosen.id);
        });
        return control;
    }
    function tabBar(entries, active, change) {
        const tabs = block('div', '', 'tabs');
        for (const entry of entries) {
            const control = button(entry.label, () => change(entry.id));
            control.setAttribute('aria-pressed', String(entry.id === active));
            tabs.append(control);
        }
        return tabs;
    }
    function productionControls(container, mode) {
        if (mode === 'inventory') {
            if (world.layoutId === 'home-v4' ? session.cargoRestored : session.exploration.coffinFound)
                storageControls(container);
            else
                container.append(block('small', 'Storage not recovered. Navigate to Svale wreck.'));
            return;
        }
        if (mode === 'production') {
            const furnace = session.furnaceReadout;
            container.append(block('small', `${furnace.condition} · ${furnace.state}`));
            const gauges = block('div', '', 'gauges');
            gauges.append(meter('Process', furnace.progress, 1, `${Math.floor(furnace.progress * 100)}%`), meter('Power', furnace.supplied, 60, `${furnace.supplied}/${furnace.demand} W`), meter('Input', furnace.ore, 1, `${furnace.ore}/1 ore`), meter('Output', furnace.bars, 1, `${furnace.bars}/1 bar`));
            if (session.systems.furnaceDamaged)
                gauges.append(meter('Repair', furnace.repair, 1, `${Math.floor(furnace.repair * 100)}%`));
            container.append(gauges, block('small', `Recipe: 1 Iron ore → 1 Iron bar · ${session.ironOre.available} ore available`));
            const actions = block('div', '', 'actions');
            const order = button('Smelt iron', () => {
                if (session.requestSmeltIron())
                    inform('Production order added');
                else
                    inform('Storage unavailable or computer queue full.');
                renderPanel();
                updateStatus();
            });
            order.disabled = !session.canOrder || !session.exploration.coffinFound || !session.furnaceRestored;
            const inspection = button('Inspect furnace', () => {
                const station = stationFor('furnace');
                if (station)
                    queueOrder(station);
            });
            inspection.disabled = !session.canOrder;
            actions.append(order, inspection);
            container.append(actions);
            const priorities = block('label', 'Automatic priority', 'line');
            priorities.append(optionSelect('Automatic machine priority', machinePriorities.map((id) => ({ id, label: id })), session.machinePriority, (priority) => {
                session.setMachinePriority(priority);
                renderPanel();
            }));
            container.append(priorities, block('small', 'Automatic orders reserve available ore without using manual queue slots.'));
            if (!session.exploration.coffinFound)
                container.append(block('small', 'Waiting for storage recovery.'));
            if (!session.canOrder)
                container.append(block('small', 'Manual queue full.'));
        }
        container.append(block('strong', `Production queue · ${session.productionRows.length}`));
        const list = block('div', '', 'queue-list');
        list.dataset.scrollKey = 'production';
        if (!session.productionRows.length)
            list.append(block('small', 'No production orders'));
        for (const order of session.productionRows) {
            const row = block('div', '', 'queue-row');
            const label = block('span', order.label);
            label.append(block('small', `${order.status} · ${order.worker} · ${order.id}`));
            const assignment = optionSelect(`Assign ${order.id}`, [
                { id: 'default', label: 'Default' },
                ...transportModes.map((id) => ({ id, label: transportModeLabels[id] })),
            ], order.assignment, (mode) => {
                if (!session.assignTransport(order.id, mode))
                    inform('Current cargo must be delivered first');
                renderPanel();
            }, order.locked);
            const cancel = button('Cancel', () => {
                if (session.cancelProduction(order.id))
                    inform('Production order cancelled');
                renderPanel();
                updateStatus();
            });
            cancel.setAttribute('aria-label', `Cancel ${order.id}`);
            cancel.disabled = !order.canCancel;
            const controls = block('div', '', 'row-controls');
            controls.append(assignment, cancel);
            row.append(label, controls);
            list.append(row);
        }
        container.append(list);
        if (mode === 'production')
            container.append(block('small', session.productionSummary));
    }
    function buildControls(container, manageOnly = false) {
        container.append(block('strong', `Build queue · ${session.buildRows.length}`));
        if (!manageOnly) {
            container.append(block('small', '1 Iron bar per prototype room · place an outline before construction.'));
        }
        const actions = block('div', '', 'actions');
        for (const [kind, label] of [['workshop', 'Queue workshop module'], ['storage', 'Queue storage module']]) {
            const order = button(label, () => {
                if (session.requestBuild(kind))
                    inform('Blueprint queued');
                else
                    inform('Storage unavailable or computer queue full.');
                renderPanel();
            });
            order.disabled = !session.canOrder || !session.exploration.coffinFound || !session.furnaceRestored;
            actions.append(order);
        }
        if (!manageOnly)
            container.append(actions);
        const list = block('div', '', 'queue-list');
        list.dataset.scrollKey = 'construction';
        if (!session.buildRows.length)
            list.append(block('small', 'No build orders'));
        for (const [index, order] of session.buildRows.entries()) {
            const row = block('div', '', 'queue-row build-order');
            row.draggable = true;
            row.addEventListener('dragstart', (event) => {
                draggingBuild = order.id;
                event.dataTransfer?.setData('text/plain', order.id);
            });
            row.addEventListener('dragover', (event) => event.preventDefault());
            row.addEventListener('drop', (event) => {
                event.preventDefault();
                if (draggingBuild)
                    session.moveBuild(draggingBuild, index);
                draggingBuild = null;
                renderPanel();
            });
            row.addEventListener('dragend', () => { draggingBuild = null; renderPanel(); });
            const title = block('span', `${index + 1}. ${order.label} · ${order.id}`);
            title.append(block('small', order.status));
            const up = button('↑', () => { session.moveBuild(order.id, index - 1); renderPanel(); });
            const down = button('↓', () => { session.moveBuild(order.id, index + 1); renderPanel(); });
            up.setAttribute('aria-label', 'Move ' + order.id + ' up');
            down.setAttribute('aria-label', 'Move ' + order.id + ' down');
            up.disabled = index === 0;
            down.disabled = index === session.buildRows.length - 1;
            const place = button((order.placed ? 'Move blueprint ' : 'Place ') + order.id, () => {
                if (!editor.begin(order.id))
                    inform('No valid blueprint placement');
                renderPanel();
            });
            place.disabled = order.locked;
            const cancel = button('Cancel ' + order.id, () => {
                if (session.cancelBuild(order.id) && editor.id === order.id)
                    editor.cancel();
                renderPanel();
            });
            cancel.disabled = order.locked;
            const controls = block('div', '', 'row-controls');
            controls.append(up, down);
            if (!manageOnly)
                controls.append(place);
            controls.append(cancel);
            row.append(title, controls);
            list.append(row);
        }
        container.append(list);
        if (manageOnly)
            container.append(button('Open Construction PC', () => choose(stationFor('constructionPc'))));
    }
    function blueprintControls(container) {
        if (!editor.active)
            return;
        container.append(block('strong', 'Place blueprint · ' + editor.id));
        container.append(block('small', editor.description));
        container.append(block('small', 'Click a floor-grid position or use the arrows. Gold square marks the new hatch.'));
        const actions = block('div', '', 'actions');
        const edit = (action) => { action(); renderPanel(); };
        for (const [label, dx, dy] of [['←', -1, 0], ['↑', 0, -1], ['↓', 0, 1], ['→', 1, 0]]) {
            const nudge = button(label, () => edit(() => editor.nudge(dx, dy)));
            nudge.setAttribute('aria-label', 'Move blueprint ' + label);
            actions.append(nudge);
        }
        actions.append(button('Rotate 90°', () => edit(() => editor.rotate())), button('Mirror', () => edit(() => editor.mirror())));
        const confirm = button('Confirm blueprint', () => {
            if (editor.confirm())
                inform('Construction site placed');
            else
                inform('Invalid construction site');
            renderPanel();
        });
        confirm.disabled = !editor.preview?.valid;
        actions.append(confirm, button('Cancel placement', () => edit(() => editor.cancel())));
        container.append(actions);
    }
    function robotControls(container) {
        container.append(block('strong', 'Pip · DK-01 · Cargo Bot'));
        container.append(block('small', session.bot.status));
        container.append(block('small', session.transportSummary));
        container.append(block('strong', 'Default transport worker'));
        const modes = optionSelect('Default transport worker', transportModes.map((id) => ({ id, label: transportModeLabels[id] })), session.transportPolicy, (mode) => {
            session.setTransportPolicy(mode);
            renderPanel();
        });
        container.append(modes, block('small', 'Auto prefers Pip. Individual orders can override. Cargo stays with its carrier.'));
        productionControls(container, 'robot');
    }
    async function storeCheckpoint() {
        if (saving)
            return;
        saving = true;
        try {
            await persistence.save();
            inform('Game saved locally');
        }
        catch (error) {
            inform('Local save locked or unavailable. Use Save file in Settings.');
            console.warn(error);
        }
        finally {
            saving = false;
        }
    }
    async function loadCheckpoint() {
        if (saving)
            return;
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
        }
        catch (error) {
            inform('Local load unavailable. Use Load file in Settings.');
            console.warn(error);
        }
        finally {
            saving = false;
        }
    }
    function computerControls(container) {
        container.append(meter('Manual queue', session.usedCapacity, director.capacity, `${session.usedCapacity}/${director.capacity}`));
        container.append(tabBar(workTabs, workTab, (tab) => { workTab = tab; renderPanel(); }));
        if (workTab === 'production') {
            productionControls(container, 'computer');
            return;
        }
        if (workTab === 'construction') {
            buildControls(container, true);
            return;
        }
        if (workTab === 'upgrade') {
            container.append(block('small', 'Work PC level ' + director.level + ' / 5 · Each upgrade adds two manual slots.'));
            const upgrade = button(session.upgradeLabel, () => {
                director.upgradeComputer();
                renderPanel();
                updateStatus();
            });
            upgrade.disabled = !session.canUpgrade;
            container.append(upgrade, block('small', 'Prototype upgrade: costs are not implemented yet.'));
            return;
        }
        container.append(block('small', session.queueSummary));
        const list = block('div', '', 'queue-list');
        list.dataset.scrollKey = 'work';
        for (const order of session.restoration.rows) {
            const row = block('div', '', 'queue-row');
            row.append(meter(order.label, order.progress, 1, `${Math.floor(order.progress * 100)}%`));
            row.append(block('small', order.status + ' · Callum'));
            const cancel = button('Cancel restoration', () => { if (!session.cancelRestoration(order.id))
                inform('Materials already collected'); renderPanel(); });
            cancel.disabled = !order.canCancel;
            row.append(cancel);
            list.append(row);
        }
        const active = director.activeOrder;
        if (active) {
            const activeRow = block('div', '', 'queue-row');
            activeRow.append(meter('Active · ' + (stationFor(active.stationId)?.action ?? active.stationId), director.progress, 1, `${Math.round(director.progress * 100)}%`));
            activeRow.append(button('Cancel active order', () => { director.cancel(active.id); renderPanel(); }));
            list.append(activeRow);
        }
        if (!session.queueRows.length)
            list.append(block('small', 'No waiting work orders'));
        for (const [index, order] of session.queueRows.entries()) {
            const row = block('div', '', 'queue-row');
            row.append(meter(`${index + 1}. ${order.label}`, order.progress, 100, `${order.progress}%`));
            row.append(block('small', order.status + ' · Callum'));
            const up = button('↑', () => { director.moveOrder(order.id, -1); renderPanel(); });
            const down = button('↓', () => { director.moveOrder(order.id, 1); renderPanel(); });
            up.setAttribute('aria-label', `Move work ${order.id} up`);
            down.setAttribute('aria-label', `Move work ${order.id} down`);
            up.disabled = index === 0;
            down.disabled = index === director.queue.length - 1;
            const priority = optionSelect(`Priority of work ${order.id}`, ['low', 'normal', 'high'].map((id) => ({ id: id, label: id })), order.priority, (value) => {
                director.setPriority(order.id, value);
                renderPanel();
            });
            const cancel = button('Cancel', () => { director.cancel(order.id); renderPanel(); });
            cancel.setAttribute('aria-label', `Cancel work ${order.id}`);
            const controls = block('div', '', 'row-controls');
            controls.append(up, down, priority, cancel);
            row.append(controls);
            list.append(row);
        }
        container.append(list);
    }
    function foodControls(container, stationId) {
        const food = session.foodReadout;
        if (!food.active) {
            container.append(block('small', 'Domestic food is available on the modular starter ship.'));
            return;
        }
        if (stationId === 'foodFridge') {
            container.append(meter('Food storage', food.tomatoes, food.fridgeCapacity, `${food.tomatoes}/${food.fridgeCapacity} portions`));
            const grid = block('div', '', 'inventory-grid');
            grid.setAttribute('aria-label', 'Refrigerator inventory');
            for (const slot of food.slots) {
                const cell = block('div', '', 'inventory-slot' + (slot.filled ? '' : ' empty'));
                cell.title = slot.filled ? 'Tomato · Garden · 1 portion' : 'Empty';
                cell.setAttribute('aria-label', cell.title);
                if (slot.filled)
                    cell.append(block('span', '', 'food-icon'), block('span', '1', 'quantity'));
                grid.append(cell);
            }
            container.append(grid, block('small', `Tomato · Garden: ${food.tomatoes} portions`));
            if (food.carrying)
                container.append(block('small', 'One tomato reserved for delivery.'));
        }
        else {
            container.append(meter('Culture tray', food.cultured, food.cultureCapacity, `${food.cultured}/${food.cultureCapacity} portions`), meter('Growing', food.progress, 1, food.state), block('small', `Power demand: ${food.demand} W`), button(food.enabled ? 'Pause cultures' : 'Resume cultures', () => {
                session.food.toggle();
                renderPanel();
            }));
        }
        const meals = food.meals;
        container.append(
            block('div', meals.state),
            block('small', `Served: Callum ${meals.consumed.callum} · Ellie ${meals.consumed.ellie}`),
            block('small', `Held for meals: ${meals.heldTomatoes} garden / ${meals.heldCultured} cultured`),
            block('small', `Callum work bonus: +${Math.round((meals.callumBonus - 1) * 100)}% · Ellie activity bonus: +${Math.round((meals.ellieBonus - 1) * 100)}%`),
        );
    }
    function settingsControls(container) {
        container.append(tabBar(settingsTabs, settingsTab, (tab) => { settingsTab = tab; renderPanel(); }));
        const actions = block('div', '', 'actions');
        if (settingsTab === 'game') {
            container.append(block('small', persistence.writable ? 'Local autosave: enabled' : 'Local save unavailable · portable file saves available'));
            actions.append(button('Save', () => { void storeCheckpoint(); }), button('Load', () => { void loadCheckpoint(); }), button('Save file', () => downloadCheckpoint(session)), button('Load file', () => element('load-file').click()));
        }
        else if (settingsTab === 'display') {
            actions.append(button('Sound: ' + (soundOn ? 'On' : 'Off'), () => { soundOn = scene.toggleSound(); renderPanel(); }), button('Light effects: ' + (reducedEffects ? 'Off' : 'On'), () => { reducedEffects = !reducedEffects; renderPanel(); }), button('Route: ' + (routeMode ? 'On' : 'Off'), () => { toggleRoute(); renderPanel(); }), button('Grid / hitbox: ' + (grid ? 'On' : 'Off'), () => { toggleGrid(); renderPanel(); }), button('Doors', () => show('doors')), button('Lighting', () => show('lights')));
        }
        else {
            container.append(block('small', 'Prototype clock and reset controls.'));
            for (const { minute, label } of demoTimes)
                actions.append(button(label, () => { director.setClock(minute); updateStatus(); renderPanel(); }));
            actions.append(button('New expedition (reset)', () => {
                if (!window.confirm('Start a new expedition? This resets the current unsaved session.'))
                    return;
                session.beginExpedition();
                scene.resetAudio();
                scene.resetCamera();
                stopSimulation?.();
                stopSimulation = session.start(update);
                close();
                updateStatus();
            }));
        }
        container.append(actions);
    }
    function cockpitControls(container) {
        const flight = session.flightReadout;
        container.append(block('small', `${flight.mode} · ${flight.enginesOn ? 'Thrust active' : 'Engines off'}`));
        const gauges = block('div', '', 'gauges');
        gauges.append(meter('Speed', flight.speed, flight.maxSpeed, `${flight.speed.toFixed(1)} px/s`), meter('Acceleration', flight.thrust, flight.maxThrust, `${flight.thrust.toFixed(1)} px/s²`));
        container.append(gauges);
        const readout = block('div', '', 'readout');
        readout.append(block('small', 'Heading'), block('strong', flight.direction), block('small', 'Velocity X/Y'), block('strong', `${flight.velocity.x.toFixed(1)} / ${flight.velocity.y.toFixed(1)}`), block('small', 'Destination'), block('strong', flight.target), block('small', 'Hull distance'), block('strong', flight.distance === null ? '—' : `${Math.round(flight.distance)} px`), block('small', 'Position'), block('strong', `${Math.round(flight.position.x)}, ${Math.round(flight.position.y)}`));
        container.append(readout);
        const actions = block('div', '', 'actions');
        actions.append(button(session.systems.manualRequested ? 'Stop manual flight' : 'Start manual flight', () => {
            session.toggleManualFlight();
            renderPanel();
        }), button('Brake / stop (Space)', () => { session.brakeFlight(); renderPanel(); }), button('Open radar', () => show('radar')));
        container.append(actions, block('small', 'WASD thrust · Release to coast · Space brakes · Escape releases control.'));
    }
    function radarControls(container) {
        const universe = session.systems.universe;
        container.append(block('small', `Radar L${universe.radarLevel} · ${universe.radarRange} px · ${universe.knownIds.length} discoveries`));
        const upgrade = button('Upgrade radar', () => { session.upgradeRadar(); renderPanel(); });
        upgrade.disabled = universe.radarLevel >= 3;
        container.append(upgrade, block('small', 'Prototype upgrade · no material cost yet.'));
        const list = block('div', '', 'queue-list');
        list.dataset.scrollKey = 'radar';
        for (const target of session.radarTargets.slice(0, 30)) {
            const row = block('div', '', 'queue-row');
            const name = block('span', target.name);
            const readout = session.targetReadout(target.id);
            name.append(block('small', `${target.kind} · ${readout?.distance ?? target.distance} px from hull · ${target.remaining} resources`));
            const open = button('Inspect', () => openTarget(target.id));
            open.setAttribute('aria-label', `Inspect ${target.name}`);
            const course = button('Course', () => { session.setCourse(target.id); renderPanel(); });
            course.setAttribute('aria-label', `Course to ${target.name}`);
            const controls = block('div', '', 'row-controls');
            controls.append(open, course);
            row.append(name, controls);
            list.append(row);
        }
        if (!list.childElementCount)
            list.append(block('small', 'No discoveries yet'));
        container.append(list, button('Open collector', () => show('collector')));
    }
    function targetControls(container) {
        const target = selectedSpaceTarget ? session.targetReadout(selectedSpaceTarget) : undefined;
        if (!target) {
            container.append(block('small', 'Target is no longer available.'));
            return;
        }
        const status = target.remaining === 0 ? 'Exhausted' : !target.inRange ? 'Approach target' : !target.stopped ? 'Brake before operation' : 'In range';
        container.append(block('small', `${target.kind} · ${status}`));
        const readout = block('div', '', 'readout');
        readout.append(block('small', 'Distance from hull'), block('strong', `${target.distance} px`), block('small', 'Resources remaining'), block('strong', String(target.remaining)));
        container.append(readout);
        const course = button('Set course', () => { session.setCourse(target.id); renderPanel(); });
        course.disabled = target.remaining === 0;
        const collect = button(targetAction(target.kind), () => {
            if (target.kind === 'wreck') {
                const result = session.salvageTarget(target.id);
                if (result)
                    inform(result === 'coffin' ? 'Storage Coffin recovered' : 'Recovered 1 iron ore');
            }
            else
                session.mineTarget(target.id);
            renderPanel();
        });
        collect.disabled = target.kind === 'wreck' ? !target.canSalvage : !target.canMine;
        if (target.miningRequirement)
            container.append(block('small', target.miningRequirement));
        const actions = block('div', '', 'actions');
        actions.append(course, collect);
        container.append(actions, block('small', 'Prototype resource operation. Physical mining, EVA and probes are planned replacements.'));
    }
    function renderPanel() {
        lastProduction = `${session.productionRevision}:${session.canOrder}:${session.transportPolicy}:${session.machinePriority}:${session.exploration.coffinFound}:${JSON.stringify(session.productionRows)}`;
        const panelKey = panel + (panel === 'room' ? ':' + selectedRoomId : '') + (panel === 'computer' ? ':' + workTab : panel === 'settings' ? ':' + settingsTab : panel === 'target' ? ':' + selectedSpaceTarget : '');
        const samePanel = details.dataset.panel === panelKey;
        const savedScroll = new Map(Array.from(details.querySelectorAll('[data-scroll-key]')).map((item) => [item.dataset.scrollKey, item.scrollTop]));
        const scrollTop = samePanel ? details.scrollTop : 0;
        const focused = samePanel && details.contains(document.activeElement) &&
            document.activeElement instanceof HTMLButtonElement ?
            document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent : null;
        details.dataset.panel = panelKey;
        details.hidden = !visible || panel === '';
        details.replaceChildren();
        if (!panel)
            return;
        const heading = block('div', '', 'heading');
        const titles = {
            furniture: selectedFurniture, tasks: 'Equipment directory', doors: 'Doors', lights: 'Lighting', computer: 'Work PC',
            food: selected?.name ?? 'Food', construction: 'Construction PC', station: selected?.name ?? 'Equipment', production: 'Smelter',
            inventory: 'Black Hole Storage Coffin', robot: 'Pip · Cargo Bot', cockpit: 'Cockpit',
            radar: 'Radar', target: selectedSpaceTarget ? session.targetReadout(selectedSpaceTarget)?.name ?? 'Target' : 'Target',
            collector: 'Collector', solar: 'Solar array', settings: 'Settings',
            room: roomNames[selectedRoomId] ?? 'Room', expansion: 'Expansion hatch',
        };
        const title = panel === 'computer' ? `${titles.computer} · Lv. ${director.level} · ${director.capacity} slots` : titles[panel];
        heading.append(block('strong', title), button('Close', close));
        details.append(heading);
        const content = block('div', '', 'stack');
        if (panel === 'computer')
            computerControls(content);
        if (panel === 'construction') {
            if (session.constructionAvailable) {
                blueprintControls(content);
                buildControls(content);
            }
            else
                content.append(block('small', 'Construction PC is offline. Existing rooms are restored from their own menus.'));
        }
        if (panel === 'expansion') {
            content.append(block('small', selectedPort + ' · Sealed hull connection'), block('small', 'Attach future tunnels and modules here. Construction PC is required.'));
            if (session.constructionAvailable)
                content.append(button('Open Construction PC', () => choose(stationFor('constructionPc'))));
        }
        if (panel === 'room') {
            const room = session.roomReadout(selectedRoomId);
            content.append(block('small', room.locked ? 'Offline · restoration required' : 'Operational'));
            if (room.locked) {
                if (room.supported) {
                    content.append(meter('Restoration', room.progress, 1, `${Math.floor(room.progress * 100)}%`), block('small', `${room.requirements} · ${room.seconds} s active work`));
                    if (room.prerequisites.length)
                        content.append(block('small', 'Requires: ' + room.prerequisites.join(', ')));
                    const restore = button(room.queued ? 'Restoration queued' : 'Restore Room', () => { if (!session.requestRestoration(room.roomId))
                        inform('Missing materials or queue full'); renderPanel(); });
                    restore.disabled = !room.canOrder || !session.canOrder;
                    content.append(restore);
                }
                else
                    content.append(block('small', 'Restoration requirements and equipment are planned for a later system.'));
            }
            else if (room.roomId === 'storage') {
                if (room.canRecoverScrap)
                    content.append(button('Recover scrap from cargo', () => { session.recoverRoomScrap(); renderPanel(); }));
                storageControls(content);
            }
            else if (!room.locked) {
                if (room.service)
                    content.append(block('small', room.service));
                if (room.roomId === 'makerLab' && session.constructionAvailable) {
                    content.append(button('Open Construction PC', () => choose(stationFor('constructionPc'))));
                }
                if (room.roomId === 'collection')
                    content.append(button('Open collector', () => show('collector')));
                if (room.roomId === 'robotBay') {
                    const pip = session.roomReadout('pip');
                    if (session.botAvailable)
                        content.append(button('Open Pip', () => show('robot')));
                    else {
                        content.append(meter('Commission Pip', pip.progress, 1, `${Math.floor(pip.progress * 100)}%`), block('small', `${pip.requirements} · ${pip.seconds} s active work`));
                        const commission = button(pip.queued ? 'Commissioning queued' : 'Commission Pip', () => { session.requestRestoration('pip'); renderPanel(); });
                        commission.disabled = !pip.canOrder || !session.canOrder;
                        content.append(commission);
                    }
                }
            }
        }
        if (panel === 'cockpit')
            cockpitControls(content);
        if (panel === 'radar')
            radarControls(content);
        if (panel === 'target')
            targetControls(content);
        if (panel === 'settings')
            settingsControls(content);
        if (panel === 'furniture')
            content.append(block('small', 'No storage or equipment installed in this furniture yet.'));
        if (panel === 'solar') {
            const solar = session.solarReadout;
            content.append(meter('Generation', solar.generation, solar.capacity, `${solar.generation} W`), meter('Demand', solar.demand, solar.capacity, `${solar.demand} W`), button(session.systems.solarEnabled ? 'Solar: On' : 'Solar: Off', () => { session.systems.solarEnabled = !session.systems.solarEnabled; renderPanel(); }));
        }
        if (panel === 'collector') {
            const level = session.systems.universe.collectorLevel;
            const upgrade = button('Upgrade collector', () => { session.upgradeCollector(); renderPanel(); });
            upgrade.disabled = level >= 3 || !session.collectorAvailable;
            if (!session.collectorAvailable)
                content.append(button('Restore Collection Room', () => openRoom('collection')));
            content.append(block('small', `Collector level ${level} / 3`), upgrade, block('small', 'Prototype upgrade. Physical collector and magnet are planned.'));
        }
        if (panel === 'robot') {
            if (session.botAvailable)
                robotControls(content);
            else {
                content.append(block('small', 'No robot installed · restore the Robot Bay and commission Pip.'));
                content.append(button('Open Robot Bay', () => openRoom('robotBay')));
            }
        }
        if (panel === 'production' || panel === 'inventory')
            productionControls(content, panel);
        if (panel === 'tasks') {
            const actions = block('div', '', 'actions');
            for (const station of stations)
                actions.append(button(station.action, () => choose(station)));
            for (const room of world.rooms.filter((entry) => world.lockedRooms?.has(entry.id)))
                actions.append(button('Restore ' + (roomNames[room.id] ?? room.id), () => openRoom(room.id)));
            content.append(actions);
        }
        if (panel === 'food' && selected)
            foodControls(content, selected.id);
        if (panel === 'station' && selected) {
            const station = selected;
            content.append(block('div', 'Callum will handle this order automatically.', 'muted'));
            if (station.id === 'reactor') {
                content.append(block('small', session.powerSummary));
                content.append(button('Open solar array', () => show('solar')));
            }
            if (station.id === 'garden') {
                content.append(block('div', (director.plantsReady ? 'Ready to harvest' : 'Growing') + ` · ${session.food.active ? 'Tomatoes harvested' : 'Herbs'}: ${director.herbCount}`));
                content.append(button('Auto Harvest ' + (director.harvestAutomatically ? 'ON' : 'OFF'), () => {
                    director.toggleAutoHarvest();
                    renderPanel();
                }));
            }
            content.append(button('Queue ' + station.action, () => queueOrder(station)));
        }
        if (panel === 'doors') {
            const actions = block('div', '', 'actions');
            for (const [index, door] of world.doors.entries()) {
                if (door.passage)
                    continue;
                const name = world.layoutId === 'home-v4' ? door.roomIds.filter((id) => id !== 'main-corridor').map((id) => roomNames[id] ?? id).join(' / ') : doorNames[index] ?? door.roomIds.join(' / ');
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
            input.addEventListener('input', () => { ambient = Number(input.value); output.textContent = ambient + '%'; });
            label.append(input, output);
            content.append(label);
            const actions = block('div', '', 'actions');
            for (const light of lightControls) {
                const control = button(light.label + ' · ' + light.key, () => { power[light.id] = !power[light.id]; renderPanel(); });
                control.setAttribute('aria-pressed', String(power[light.id]));
                actions.append(control);
            }
            content.append(actions);
        }
        details.append(content);
        details.scrollTop = scrollTop;
        if (samePanel)
            for (const list of Array.from(details.querySelectorAll('[data-scroll-key]'))) {
                list.scrollTop = savedScroll.get(list.dataset.scrollKey) ?? 0;
            }
        if (focused) {
            Array.from(details.querySelectorAll('button')).find((entry) => (entry.getAttribute('aria-label') ?? entry.textContent) === focused)?.focus({ preventScroll: true });
        }
    }
    function routeForSelection() {
        if (!selected)
            return travel.route;
        return shortestRoute(world, world.astronaut.position, new Set(selected.tiles.map(tileKey)));
    }
    function read() {
        const highlight = hovered?.action === 'select'
            ? hovered.fixture
            : world.fixtures.find((fixture) => fixture.id === selected?.id);
        return {
            power,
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
            pcLevel: director.level,
            plantsReady: director.plantsReady,
            domesticFoodActive: session.food.active,
            foodCargo: session.food.carryingHarvest,
            carriedMaterial: session.callumCargo,
            ...(session.botAvailable ? { botFeet: session.bot.travel.feet } : {}),
            botDirection: session.bot.travel.direction,
            botCargo: session.botCargo,
            botActivity: session.bot.pose,
            furnaceWorking: session.furnaceWorking,
            televisionActive: session.televisionActive,
            blueprints: [...session.blueprints.filter((entry) => entry.room.id !== 'module-' + editor.id), ...(editor.preview ? [editor.preview] : [])],
            solarEnabled: session.systems.solarEnabled,
            flightPosition: session.systems.position,
            flightThrust: session.systems.thrust,
            universe: session.systems.universe,
            pilotSeated: session.pilotSeated,
            coffinFound: session.exploration.coffinFound,
            asteroidOre: session.exploration.asteroidOre,
            wreckSalvaged: session.exploration.wreckSalvaged,
            salvageReady: session.canSalvageWreck,
        };
    }
    function update() {
        updateStatus();
        if (panelPointerDown || draggingBuild || (details.contains(document.activeElement) && document.activeElement instanceof HTMLSelectElement))
            return;
        const productionKey = `${session.productionRevision}:${session.canOrder}:${session.transportPolicy}:${session.machinePriority}:${session.exploration.coffinFound}:${JSON.stringify(session.productionRows)}`;
        if (productionKey !== lastProduction) {
            lastProduction = productionKey;
            if (panel === 'production' || panel === 'inventory')
                renderPanel();
        }
        const key = session.queueRevision;
        if (key !== lastQueue) {
            lastQueue = key;
            if (['computer', 'construction', 'robot', 'cockpit', 'radar', 'target', 'solar', 'collector', 'room', 'food'].includes(panel) || (panel === 'station' && ['garden', 'reactor'].includes(selected?.id ?? '')))
                renderPanel();
        }
    }
    function toggleGrid() {
        grid = !grid;
        document.getElementById('grid')?.setAttribute('aria-pressed', String(grid));
    }
    function toggleRoute() {
        routeMode = !routeMode;
        document.getElementById('route')?.setAttribute('aria-pressed', String(routeMode));
    }
    function resize() { paintSpace(backdrop); }
    resize();
    window.addEventListener('resize', resize, { signal });
    scene = startScene(canvas, world, art, travel, read, updateCamera);
    stopSimulation = session.start(update);
    canvas.addEventListener('mousemove', (event) => {
        hovered = visible ? scene.hit(event) : undefined;
        canvas.classList.toggle('active', !!hovered);
    }, { signal });
    canvas.addEventListener('mouseleave', () => { hovered = undefined; }, { signal });
    canvas.addEventListener('click', (event) => {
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
        if (hit.action === 'solar')
            show('solar');
        else if (hit.action === 'hatch')
            toggleDoor(hit.door);
        else if (hit.action === 'room')
            openRoom(hit.roomId);
        else if (hit.action === 'expansion') {
            selectedPort = hit.portId;
            show('expansion');
        }
        else if (hit.action === 'select') {
            const station = stationFor(hit.fixture.id);
            if (station)
                choose(station);
            else {
                close();
                selectedFurniture = furnitureName(hit.fixture.id);
                panel = 'furniture';
                renderPanel();
            }
        }
        else if (hit.action === 'space-target') {
            openTarget(hit.targetId);
        }
        else if (hit.action === 'actor') {
            if (hit.actorId === 'ellie')
                choose(stationFor('ellie'));
            else if (hit.actorId === 'pip')
                show('robot');
            else
                choose(stationFor('desk'));
        }
        else
            power[hit.action] = !power[hit.action];
    }, { signal });
    const controls = {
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
    window.addEventListener('keydown', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement)
            return;
        if (session.systems.setKey(event.code, true)) {
            event.preventDefault();
            return;
        }
        if (event.code === 'Escape' && session.systems.manualRequested) {
            session.toggleManualFlight();
            renderPanel();
            return;
        }
        if (event.repeat)
            return;
        const light = lightControls.find((entry) => 'Key' + entry.key === event.code);
        if (light) {
            power[light.id] = !power[light.id];
            return;
        }
        const keys = {
            Equal: () => scene.zoom(1), Minus: () => scene.zoom(-1), Digit0: () => scene.resetCamera(),
            KeyA: () => choose(stationFor('desk')), KeyR: toggleRoute, KeyG: toggleGrid,
            KeyO: () => show('doors'), KeyL: () => show('lights'), KeyH: toggleVisibility,
            KeyS: () => choose(stationFor('bed')), KeyJ: () => choose(stationFor('ellie')),
            Escape: () => { if (!visible)
                toggleVisibility();
            else
                close(); },
        };
        keys[event.code]?.();
    }, { signal });
    window.addEventListener('keyup', (event) => { session.systems.setKey(event.code, false); }, { signal });
    window.addEventListener('blur', () => session.systems.releaseKeys(), { signal });
    const fileInput = element('load-file');
    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        fileInput.value = '';
        if (!file || saving)
            return;
        saving = true;
        void importCheckpoint(session, file).then(() => {
            scene.resetAudio();
            stopSimulation?.();
            stopSimulation = session.start(update);
            close();
            update();
            inform('Save file loaded');
        }).catch((error) => {
            inform('Invalid save file: ' + String(error));
        }).finally(() => { saving = false; });
    }, { signal });
    window.addEventListener('pagehide', () => {
        scene.stop();
        stopSimulation?.();
        persistence.dispose();
        window.clearTimeout(noteTimer);
        abort.abort();
    }, { signal, once: true });
    updateStatus();
    if (resumed)
        inform('Saved game resumed');
    else if (!persistence.writable)
        inform('Local saves unavailable or another tab owns this slot. Save file is available.');
}
void start().catch((error) => {
    const failure = element('error');
    failure.hidden = false;
    failure.textContent = 'Could not start the ship: ' + String(error);
});
