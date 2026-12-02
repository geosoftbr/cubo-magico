const path = require('path');
const dir = path.join(__dirname, '..');
globalThis.window = globalThis;
require(path.join(dir, 'js/cube.js'));
require(path.join(dir, 'js/solver.js'));
const { Solver, Cube } = globalThis;
const solved = ['G','O','B','R','W','Y'].flatMap(c => Array(9).fill(c));
const eq = (a,b) => a.join('') === b.join('');
// sanity
for (const m of ['U','D','F','B','L','R']) {
  if (!eq(Solver.applyAll(solved, [m,m,m,m]), solved)) throw 'order4 ' + m;
}
let sexy = solved; for (let i=0;i<6;i++) sexy = Solver.applyAll(sexy, Solver.parse("R U R' U'"));
if (!eq(sexy, solved)) throw 'sexy6';
// a sticker check: R moves front-right column to top
const r = Solver.apply(solved, 'R');
console.log('after R, top right column:', r[4*9+2], r[4*9+5], r[4*9+8], '(expect G = front color)');
const u = Solver.apply(solved, 'U');
console.log('after U, front top row:', u.slice(0,3).join(''), '(expect R = right face color, which comes to front)');
let total = 0, max = 0, t0 = Date.now(); const N = +process.argv[2] || 300;
for (let n = 0; n < N; n++) {
  const scr = Array.from({length: 25}, () => Solver.ALL_MOVES[Math.floor(Math.random()*18)]);
  const s = Solver.applyAll(solved, scr);
  const faces = [0,1,2,3,4,5].map(f => s.slice(f*9, f*9+9));
  const val = Cube.validate(faces);
  if (!val.every(v => v.ok)) throw 'validate failed ' + JSON.stringify(val);
  const steps = Solver.solve(faces);
  const moves = steps.flatMap(x => x.moves);
  const end = Solver.applyAll(s, moves);
  if (!eq(end, solved)) throw 'not solved at ' + n;
  total += moves.length; max = Math.max(max, moves.length);
}
console.log(`${N} cubos resolvidos; média ${(total/N).toFixed(0)} movimentos, máx ${max}; ${((Date.now()-t0)/N).toFixed(0)} ms/cubo`);
// unsolvable: flip one edge
const bad = solved.slice(); const i1 = 0*9+1, i2 = 4*9+7; [bad[i1], bad[i2]] = [bad[i2], bad[i1]];
try { Solver.solve([0,1,2,3,4,5].map(f => bad.slice(f*9, f*9+9))); console.log('flip: NOT detected'); }
catch (e) { console.log('flip detected:', e.unsolvable, e.message); }
// twisted corner
const tw = solved.slice(); const c = [0*9+2, 3*9+0, 4*9+8]; const v = c.map(i=>tw[i]); tw[c[0]]=v[1]; tw[c[1]]=v[2]; tw[c[2]]=v[0];
try { Solver.solve([0,1,2,3,4,5].map(f => tw.slice(f*9, f*9+9))); console.log('twist: NOT detected'); }
catch (e) { console.log('twist detected:', e.unsolvable, e.message); }
