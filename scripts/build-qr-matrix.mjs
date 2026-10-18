/* Turns assets/qr-card.svg into assets/qr-matrix.json (one string of 0s and 1s per row) for the bloom QR.
   Run again if the QR code ever changes: node scripts/build-qr-matrix.mjs */
import { readFile, writeFile } from 'node:fs/promises';

const svg = await readFile('assets/qr-card.svg', 'utf8');
const size = Number(svg.match(/viewBox="0 0 (\d+) \d+"/)[1]);
const grid = Array.from({ length: size }, () => Array(size).fill(0));
for (const [, x, y] of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) grid[+y][+x] = 1;
const rows = grid.map((r) => r.join(''));
await writeFile('assets/qr-matrix.json', JSON.stringify(rows) + '\n');
console.log(size + 'x' + size, rows.join('').split('1').length - 1, 'dark modules');
