import { getLevel, isSolidTile } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/level';
const lv = getLevel('full');
const bad: string[] = [];
for (const [id, pts] of Object.entries(lv.patrolRoutes as Record<string, Array<{x:number;y:number}>>)) {
  pts.forEach((p, i) => { if (isSolidTile(lv, null, p.x, p.y)) bad.push(`${id}[${i}]=(${p.x},${p.y}) '${lv.grid[p.y]?.[p.x]}'`); });
  // straight segment check
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)); for (let k = 1; k < n; k++) { const x = Math.round(a.x + (b.x - a.x) * k / n), y = Math.round(a.y + (b.y - a.y) * k / n); if (isSolidTile(lv, null, x, y)) { bad.push(`${id} seg ${i}->${(i+1)%pts.length} crosses solid (${x},${y}) '${lv.grid[y]?.[x]}'`); break; } } }
}
console.log(bad.join('\n'));
