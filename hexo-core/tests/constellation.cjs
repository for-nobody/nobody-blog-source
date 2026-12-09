const assert = require('node:assert/strict');

function intersects([a, b], [c, d]) {
  const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return ['x', 'y'].every(axis =>
    Math.max(Math.min(a[axis], b[axis]), Math.min(c[axis], d[axis])) <=
      Math.min(Math.max(a[axis], b[axis]), Math.max(c[axis], d[axis]))) &&
    cross(a, b, c) * cross(a, b, d) <= 0 && cross(c, d, a) * cross(c, d, b) <= 0;
}

async function checkConstellation(evaluate, showPolygon, label) {
  const { bounds, nodes, leakedWidth, outlineVisible, polygon } = await evaluate(() => {
    const map = document.querySelector('.constellation-map');
    const outline = map.querySelector('.constellation-lines');
    const outlineVisible = getComputedStyle(outline).display !== 'none';
    const shape = outline.querySelector('polygon');
    let polygon;
    if (outlineVisible) {
      const matrix = shape.getScreenCTM();
      const lastPoint = shape.getPointAtLength(shape.getTotalLength());
      polygon = {
        points: Array.from(shape.points, ({ x, y }) => ({ x, y })),
        lastPoint: { x: lastPoint.x, y: lastPoint.y },
        screenPoints: Array.from(shape.points, point => {
          const { x, y } = point.matrixTransform(matrix);
          return { x, y };
        }),
        stroke: getComputedStyle(shape).stroke
      };
    }
    const nodes = [...map.querySelectorAll('.skill-node')].map(node => {
      const core = node.querySelector('.node-core');
      const text = node.querySelector('.node-label');
      return {
        icon: core.getBoundingClientRect().toJSON(),
        size: [core.offsetWidth, core.offsetHeight],
        text: text.getBoundingClientRect().toJSON(),
        label: text.textContent
      };
    });
    const root = document.documentElement;
    return { bounds: map.getBoundingClientRect().toJSON(), nodes, outlineVisible, polygon,
      leakedWidth: root.scrollWidth - root.clientWidth };
  });

  assert.equal(outlineVisible, showPolygon, label);
  assert.ok(leakedWidth <= 1, `${label} horizontal overflow: ${leakedWidth}px`);
  assert.equal(nodes.length, 7, label);
  const rectangles = nodes.flatMap(node => [[node.label, node.icon], [node.label, node.text]]);
  for (const [index, [name, rect]] of rectangles.entries()) {
    assert.ok(rect.width > 0 && rect.height > 0 && rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 &&
      rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1, `${label}: ${name} clipped`);
    for (const [otherName, other] of rectangles.slice(index + 1)) {
      assert.ok(rect.right <= other.left || other.right <= rect.left || rect.bottom <= other.top || other.bottom <= rect.top,
        `${label}: ${name} overlaps ${otherName}`);
    }
  }
  for (const node of nodes) assert.deepEqual(node.size, nodes[0].size, label);
  if (!showPolygon) return;

  const { points, lastPoint, screenPoints, stroke } = polygon;
  assert.notEqual(stroke, 'none', label);
  assert.equal(points.length, 7, label);
  assert.equal(new Set(points.map(({ x, y }) => `${x},${y}`)).size, 7, label);
  assert.ok(Math.hypot(lastPoint.x - points[0].x, lastPoint.y - points[0].y) < 0.05, `${label}: open outline`);
  const edges = points.map((point, index) => [point, points[(index + 1) % points.length]]);
  const lengths = edges.map(([a, b]) => Math.hypot(a.x - b.x, a.y - b.y));
  assert.ok(Math.max(...lengths) - Math.min(...lengths) > 1, `${label}: expected irregular sides`);
  for (const [index, edge] of edges.entries()) {
    for (const other of edges.slice(index + 2, index === 0 ? -1 : edges.length)) {
      assert.ok(!intersects(edge, other), `${label}: crossed edges`);
    }
  }
  const renderedEdges = screenPoints.map((point, index) => [point, screenPoints[(index + 1) % screenPoints.length]]);
  for (const { label: name, text } of nodes) {
    const corners = [
      { x: text.left, y: text.top }, { x: text.right, y: text.top },
      { x: text.right, y: text.bottom }, { x: text.left, y: text.bottom }
    ];
    const textEdges = corners.map((point, index) => [point, corners[(index + 1) % corners.length]]);
    assert.ok(!renderedEdges.some(edge => textEdges.some(border => intersects(edge, border))),
      `${label}: outline crosses the ${name} label`);
  }

  const maxOffset = Math.max(...nodes.map(({ icon }, index) => {
    const { x, y } = screenPoints[index];
    return Math.hypot(x - (icon.left + icon.width / 2), y - (icon.top + icon.height / 2));
  }));
  assert.ok(maxOffset <= 2, `${label}: largest center offset ${maxOffset.toFixed(3)}px`);
  return maxOffset;
}

async function checkSkillMatrix(evaluate, label) {
  const result = await evaluate(() => {
    const plate = document.querySelector('[data-skill-matrix]');
    const box = plate.getBoundingClientRect();
    const nodes = [...plate.querySelectorAll('[data-skill]')].map(item => {
      const rect = item.getBoundingClientRect();
      return {
        id: item.dataset.skill, left: rect.left - box.left, top: rect.top - box.top,
        right: rect.right - box.left, bottom: rect.bottom - box.top,
        x: parseFloat(item.style.getPropertyValue('--mark-x')), y: parseFloat(item.style.getPropertyValue('--mark-y'))
      };
    });
    return { width: box.width, height: box.height, nodes, surfaces: plate.querySelectorAll('canvas[aria-hidden="true"]').length };
  });
  assert.equal(result.surfaces, 1, label + ' single skill surface');
  assert.equal(result.nodes.length, 7, label);
  for (const [index, node] of result.nodes.entries()) {
    assert.ok(node.left >= 0 && node.top >= 0 && node.right <= result.width && node.bottom <= result.height,
      label + ' skill outside plate: ' + JSON.stringify(node));
    assert.ok(Math.hypot((node.left + node.right) / 2 - node.x, (node.top + node.bottom) / 2 - node.y) < 1, label + ' engraved anchor');
    assert.ok(!result.nodes.slice(index + 1).some(other => node.left < other.right && node.right > other.left &&
      node.top < other.bottom && node.bottom > other.top), label + ' overlapping skill ' + node.id);
  }
  return result.nodes;
}

module.exports = { checkConstellation, checkSkillMatrix };
