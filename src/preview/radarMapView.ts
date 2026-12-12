import {
  type RadarMap,
  radarMapCenter,
  radarMapRadius,
  radarRows,
} from '../sim/radarMap.ts';
import type {
  SpaceTargetId,
} from '../sim/universe.ts';

function svg<K extends keyof SVGElementTagNameMap>(
  name: K,
  attributes: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function textNode(tag: 'div' | 'small' | 'strong' | 'p', text: string, className = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function action(label: string, accessibleName: string, handler: () => void) {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  node.setAttribute('aria-label', accessibleName);
  node.addEventListener('click', handler);
  return node;
}

/** Standalone adapter for the same known-target projection and explicit course action. */
export function renderRadarMap(
  map: RadarMap,
  inspect: (id: SpaceTargetId) => void,
  course: (id: SpaceTargetId) => void,
): HTMLElement {
  const region = document.createElement('section');
  region.className = 'radar-map';
  region.setAttribute('aria-label', 'Navigation map');
  const sector = map.sector ? map.sector.x + ':' + map.sector.y : 'Unknown';
  const range = map.range === null ? 'Unavailable' : map.range + ' px';
  const heading = map.heading === null ? 'Stationary' : (Math.round(map.heading) % 360) + '°';
  region.append(
    textNode('div', `Sector ${sector} · Range ${range} · Movement ${heading}`, 'summary'),
  );
  const diagram = svg('svg', { viewBox: '0 0 240 240', class: 'map', 'aria-hidden': 'true' });
  for (const radius of [radarMapRadius, radarMapRadius / 2]) {
    diagram.append(
      svg('circle', {
        cx: radarMapCenter,
        cy: radarMapCenter,
        r: radius,
        class: radius === radarMapRadius ? 'ring' : 'ring secondary',
      }),
    );
  }
  diagram.append(svg('path', { d: 'M120 20V220M20 120H220', class: 'crosshair' }));
  const north = svg('text', { x: 120, y: 14 });
  north.textContent = 'N';
  diagram.append(north);
  if (map.velocityTip) {
    diagram.append(
      svg('line', {
        x1: radarMapCenter,
        y1: radarMapCenter,
        x2: map.velocityTip.x,
        y2: map.velocityTip.y,
        class: 'velocity',
      }),
    );
  }
  if (map.position) {
    diagram.append(svg('circle', { cx: radarMapCenter, cy: radarMapCenter, r: 4, class: 'ship' }));
  }
  const rows = radarRows(map);
  const targets = textNode('div', '', 'targets');
  targets.dataset.scrollKey = 'radar-map';
  for (const target of rows) {
    const marker = svg('g', { class: 'marker' });
    marker.classList.toggle('outside', target.outsideRange);
    marker.classList.toggle('course', target.course);
    marker.classList.toggle('selected', target.selected);
    marker.append(svg('circle', { cx: target.point.x, cy: target.point.y, r: 8 }));
    const number = svg('text', { x: target.point.x, y: target.point.y, dy: '.35em' });
    number.textContent = String(target.number);
    marker.append(number);
    diagram.append(marker);
    const row = textNode('div', '', 'target-row');
    const view = action('', 'Inspect ' + target.name, () => inspect(target.id));
    view.setAttribute('aria-pressed', String(target.selected));
    view.append(
      textNode('strong', target.number + '. ' + target.label),
      textNode('small', target.state + (target.course ? ' · Current course' : '')),
    );
    row.append(
      view,
      action('Course', 'Course to ' + target.name, () => course(target.id)),
    );
    targets.append(row);
  }
  region.append(
    diagram,
    textNode(
      'small',
      'North up · range ring uses world pixels · distant targets stay on the rim. Green line: movement, not bow heading.',
    ),
    rows.length ? targets : textNode('p', 'No known targets to display.'),
  );
  if (map.omittedCount) {
    region.append(textNode('small', map.omittedCount + ' additional known targets not shown.'));
  }
  return region;
}
