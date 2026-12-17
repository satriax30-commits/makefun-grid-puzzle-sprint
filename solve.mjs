import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';

// Popcount table for 9-bit candidate masks.
const POP = new Uint8Array(512);
for (let i = 1; i < 512; i++) POP[i] = POP[i >> 1] + (i & 1);

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const names = readdirSync(inDir);
const inName = names[0];
const id = inName.endsWith('.in') ? inName.slice(0, -3) : inName;
const text = readFileSync(inDir + '/' + inName, 'utf8');
const tok = text.split(/\s+/);
let p = 0;
const out = [];

while (p < tok.length) {
  const t0 = tok[p];
  if (t0 === '' || t0 === undefined) break;
  const W = +t0;
  const H = +tok[p + 1];
  p += 2;
  if (W !== H) {
    // Non-square grids can never have a Latin completion.
    p += H;
    out.push('NONE');
    continue;
  }
  const N = W;
  const NN = N * N;
  const grid = new Int8Array(NN);
  const rowM = new Int16Array(N);
  const colM = new Int16Array(N);
  let bad = false;
  let empt = 0;
  for (let r = 0; r < N; r++) {
    const row = tok[p++];
    if (row === undefined || row.length !== N) { bad = true; continue; } // malformed row: no completion
    for (let c = 0; c < N; c++) {
      const ch = row.charCodeAt(c);
      if (ch === 46) { empt++; continue; } // '.'
      const d = ch - 48;
      if (d < 1 || d > N) { bad = true; continue; }
      const bit = 1 << (d - 1);
      if ((rowM[r] & bit) || (colM[c] & bit)) { bad = true; continue; }
      rowM[r] |= bit;
      colM[c] |= bit;
      grid[r * N + c] = d;
    }
  }
  if (bad) { out.push('NONE'); continue; }
  if (empt === 0) {
    for (let r = 0; r < N; r++) {
      let s = '';
      for (let c = 0; c < N; c++) s += String.fromCharCode(48 + grid[r * N + c]);
      out.push(s);
    }
    continue;
  }
  const full = (1 << N) - 1;
  const rowOf = new Int8Array(NN);
  const colOf = new Int8Array(NN);
  for (let i = 0; i < NN; i++) { rowOf[i] = (i / N) | 0; colOf[i] = i % N; }
  let count = 0;
  const first = new Int8Array(NN);
  const dfs = () => {
    let best = -1;
    let bestCand = 0;
    let bestPc = 10;
    for (let i = 0; i < NN; i++) {
      if (grid[i] !== 0) continue;
      const cand = full & ~(rowM[rowOf[i]] | colM[colOf[i]]);
      const pc = POP[cand];
      if (pc === 0) return;
      if (pc < bestPc) {
        bestPc = pc;
        best = i;
        bestCand = cand;
        if (pc === 1) break;
      }
    }
    if (best < 0) {
      count++;
      if (count === 1) first.set(grid);
      return;
    }
    const r = rowOf[best];
    const c = colOf[best];
    let m = bestCand;
    while (m) {
      const b = m & -m;
      m ^= b;
      const d = 32 - Math.clz32(b);
      grid[best] = d;
      rowM[r] |= b;
      colM[c] |= b;
      dfs();
      grid[best] = 0;
      rowM[r] &= ~b;
      colM[c] &= ~b;
      if (count >= 2) return;
    }
  };
  dfs();
  if (count === 1) {
    for (let r = 0; r < N; r++) {
      let s = '';
      for (let c = 0; c < N; c++) s += String.fromCharCode(48 + first[r * N + c]);
      out.push(s);
    }
  } else {
    out.push('NONE');
  }
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + '/' + id + '.out', out.join('\n') + '\n');
