export function makeMap() {
  // 0 = empty, 1 = wall
  // small sample map: surrounded by walls with a simple corridor layout
  return [
    [1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 1, 0, 1],
    [1, 0, 1, 0, 0, 0, 1],
    [1, 0, 1, 0, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1],
  ];
}

export function isBlocked(map, x, z) {
  if (z < 0 || z >= map.length) return true;
  if (x < 0 || x >= map[0].length) return true;
  return map[z][x] === 1;
}
