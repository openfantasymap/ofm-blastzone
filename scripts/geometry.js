// Template shapes and wall cutting, from document data only (no canvas): a blast works on any
// scene, viewed or not. Pure functions, unit-tested with node --test.

const RAD = Math.PI / 180;

/**
 * The template's outline as a closed list of points [[x, y], …].
 * @param {object} t   template data: t (circle|cone|ray|rect), x, y, distance, direction, angle, width
 * @param {number} pxPerUnit  scene grid size / grid distance
 */
export function templatePolygon(t, pxPerUnit, segments = 48) {
    const r = Number(t.distance) * pxPerUnit;
    const dir = Number(t.direction ?? 0) * RAD;
    const x = Number(t.x), y = Number(t.y);
    const pts = [];
    switch (t.t) {
        case "circle":
            for (let i = 0; i < segments; i++) {
                const a = (i / segments) * 2 * Math.PI;
                pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
            }
            break;
        case "cone": {
            const half = (Number(t.angle ?? 53.13) * RAD) / 2;
            const steps = Math.max(4, Math.ceil(segments * (2 * half) / (2 * Math.PI)));
            pts.push([x, y]);
            for (let i = 0; i <= steps; i++) {
                const a = dir - half + (2 * half * i) / steps;
                pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
            }
            break;
        }
        case "rect": {
            // Foundry's rectangle: distance is the diagonal, direction its angle
            const dx = Math.cos(dir) * r, dy = Math.sin(dir) * r;
            pts.push([x, y], [x + dx, y], [x + dx, y + dy], [x, y + dy]);
            break;
        }
        case "ray": {
            const w = (Number(t.width ?? 5) * pxPerUnit) / 2;
            const ex = x + Math.cos(dir) * r, ey = y + Math.sin(dir) * r;
            const nx = -Math.sin(dir) * w, ny = Math.cos(dir) * w;
            pts.push([x + nx, y + ny], [ex + nx, ey + ny], [ex - nx, ey - ny], [x - nx, y - ny]);
            break;
        }
        default:
            return null;
    }
    pts.push([...pts[0]]);
    return pts;
}

/** Point in polygon (ray casting). */
export function contains(poly, px, py) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
}

function segmentHit([x1, y1, x2, y2], [x3, y3], [x4, y4]) {
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-12) return null;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return t;
}

/**
 * What is left of a wall c = [x1, y1, x2, y2] outside the polygon: [] when it is all inside,
 * [c] when untouched, else the outside pieces.
 */
export function cutWall(c, poly) {
    const ts = [0, 1];
    for (let i = 0; i < poly.length - 1; i++) {
        const t = segmentHit(c, poly[i], poly[i + 1]);
        if (t != null) ts.push(t);
    }
    ts.sort((a, b) => a - b);
    const at = (t) => [c[0] + (c[2] - c[0]) * t, c[1] + (c[3] - c[1]) * t];
    const pieces = [];
    for (let i = 0; i < ts.length - 1; i++) {
        const a = ts[i], b = ts[i + 1];
        if (b - a < 1e-9) continue;
        const [mx, my] = at((a + b) / 2);
        if (contains(poly, mx, my)) continue;
        const [ax, ay] = at(a), [bx, by] = at(b);
        if (Math.hypot(bx - ax, by - ay) < 0.5) continue;
        const last = pieces.at(-1);
        if (last && last[2] === ax && last[3] === ay) { last[2] = bx; last[3] = by; continue; }
        pieces.push([ax, ay, bx, by]);
    }
    if (pieces.length === 1 && pieces[0].every((v, i) => Math.abs(v - c[i]) < 1e-9)) return [c];
    return pieces;
}

/**
 * The blast plan for a scene's walls: ids to delete and wall data to create (each piece keeps
 * every property of its wall: doors stay doors, windows stay windows).
 * @param {Array<{id, c, data}>} walls
 */
export function planBlast(walls, poly) {
    const destroy = [], create = [];
    for (const w of walls) {
        const pieces = cutWall(w.c, poly);
        if (pieces.length === 1 && pieces[0] === w.c) continue;
        destroy.push(w.id);
        for (const c of pieces) create.push({ ...w.data, c });
    }
    return { destroy, create };
}
