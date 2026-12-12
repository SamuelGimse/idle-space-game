import {
  type RadarMap,
  radarMapCenter,
  radarMapRadius,
} from '../sim/radarMap.ts';

function svgNode<K extends keyof SVGElementTagNameMap>(
  name: K,
  attributes: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }
  return element;
}

/** Uses the same projected coordinates as the Vue radar, with no flight commands. */
export function renderRadarPlot(map: RadarMap, inspect: (id: string) => void): SVGSVGElement {
  const svg = svgNode('svg', {
    viewBox: '0 0 240 240',
    class: 'radar-plot',
    'aria-hidden': 'true',
  });
  for (const radius of [radarMapRadius, radarMapRadius / 2]) {
    svg.append(
      svgNode('circle', {
        cx: radarMapCenter,
        cy: radarMapCenter,
        r: radius,
        class: 'radar-ring',
      }),
    );
  }
  svg.append(svgNode('path', { d: 'M120 20V220M20 120H220', class: 'radar-ring' }));
  const north = svgNode('text', { x: radarMapCenter, y: 14 });
  north.textContent = 'N';
  svg.append(north);
  if (map.velocityTip) {
    svg.append(
      svgNode('line', {
        x1: radarMapCenter,
        y1: radarMapCenter,
        x2: map.velocityTip.x,
        y2: map.velocityTip.y,
        class: 'radar-velocity',
      }),
    );
  }
  if (map.position) {
    svg.append(
      svgNode('circle', { cx: radarMapCenter, cy: radarMapCenter, r: 4, class: 'radar-ship' }),
    );
  }
  for (const [index, target] of map.targets.entries()) {
    const group = svgNode('g', { class: 'radar-marker' });
    group.classList.toggle('outside', target.outsideRange);
    group.classList.toggle('course', target.course);
    group.classList.toggle('selected', target.selected);
    const title = svgNode('title', {});
    title.textContent = target.name;
    const label = svgNode('text', { x: target.point.x, y: target.point.y, dy: '.35em' });
    label.textContent = String(index + 1);
    group.append(title, svgNode('circle', { cx: target.point.x, cy: target.point.y, r: 8 }), label);
    group.addEventListener('click', () => inspect(target.id));
    svg.append(group);
  }
  return svg;
}
