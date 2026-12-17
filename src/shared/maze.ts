// Presentation-only maze geometry (seeded recursive backtracker). Not a game level.
export type Maze = { w: number; h: number; walls: boolean[][]; path: [number, number][] };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function makeMaze(cellsW: number, cellsH: number, seed = 7): Maze {
  const w = cellsW * 2 + 1, h = cellsH * 2 + 1, r = rng(seed);
  const walls = Array.from({ length: h }, () => Array(w).fill(true) as boolean[]);
  const stack: [number, number][] = [[1, 1]];
  walls[1][1] = false;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dy]) => {
      const nx = x + dx, ny = y + dy;
      return nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && walls[ny][nx];
    });
    if (!dirs.length) { stack.pop(); continue; }
    const [dx, dy] = dirs[Math.floor(r() * dirs.length)];
    walls[y + dy / 2][x + dx / 2] = false;
    walls[y + dy][x + dx] = false;
    stack.push([x + dx, y + dy]);
  }
  // BFS from start to the far corner
  const start: [number, number] = [1, 1], goal: [number, number] = [w - 2, h - 2];
  const prev = new Map<string, [number, number] | null>([[start.join(','), null]]);
  const q: [number, number][] = [start];
  while (q.length) {
    const [x, y] = q.shift()!;
    if (x === goal[0] && y === goal[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (!walls[ny]?.[nx] && !prev.has(k)) { prev.set(k, [x, y]); q.push([nx, ny]); }
    }
  }
  const path: [number, number][] = [];
  let cur: [number, number] | null = goal;
  while (cur) { path.unshift(cur); cur = prev.get(cur.join(',')) ?? null; }
  return { w, h, walls, path };
}
