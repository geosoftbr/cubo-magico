/*
 * Modelo de movimentos e resolvedor pelo método de camadas (iniciante).
 *
 * Referência fixa durante toda a solução: Lado 1 de frente (F) e Topo para cima (U).
 * Notação: F = Lado 1, L = Lado 2, B = Lado 3, R = Lado 4, U = Topo, D = Base.
 * O estado é um array de 54 cores, na mesma ordem das faces registradas (face * 9 + k).
 */
(function (root) {
  const { stickerPos, COLORS } = root.Cube;

  const LETTERS = ['F', 'L', 'B', 'R', 'U', 'D'];
  const FACE_ID = { F: 0, L: 1, B: 2, R: 3, U: 4, D: 5 };
  const NORMALS = [[0, 0, 1], [-1, 0, 0], [0, 0, -1], [1, 0, 0], [0, 1, 0], [0, -1, 0]];
  const RING = [0, 3, 2, 1]; // F → R → B → L (da esquerda para a direita, olhando de cima)

  /* ---------- Adesivos e peças ---------- */
  const FACELETS = [];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 9; k++) {
      FACELETS.push({ face: f, k, pos: stickerPos(f, Math.floor(k / 3), k % 3), n: NORMALS[f] });
    }
  }
  const keyOf = (p, n) => p.join(',') + '|' + n.join(',');
  const INDEX = new Map(FACELETS.map((f, i) => [keyOf(f.pos, f.n), i]));

  const PIECES = (() => {
    const map = new Map();
    FACELETS.forEach((f, i) => {
      const k = f.pos.join(',');
      if (!map.has(k)) map.set(k, { pos: f.pos, facelets: [] });
      map.get(k).facelets.push(i);
    });
    return [...map.values()].filter((p) => p.facelets.length > 1);
  })();
  const pieceAt = (pos) => PIECES.find((p) => p.pos[0] === pos[0] && p.pos[1] === pos[1] && p.pos[2] === pos[2]);

  /* ---------- Movimentos ---------- */
  function rotQ(v, axis, q) {
    let [x, y, z] = v;
    q = ((q % 4) + 4) % 4;
    for (let i = 0; i < q; i++) {
      if (axis === 0) [x, y, z] = [x, -z, y];
      else if (axis === 1) [x, y, z] = [z, y, -x];
      else [x, y, z] = [-y, x, z];
    }
    return [x + 0, y + 0, z + 0];
  }

  // Destino de cada adesivo num quarto de volta horário (olhando a face de fora).
  const QUARTER = LETTERS.map((_, f) => {
    const n = NORMALS[f];
    const axis = n.findIndex((v) => v !== 0);
    const sign = n[axis];
    const q = sign > 0 ? -1 : 1;
    return FACELETS.map((fl) => {
      if (fl.pos[axis] !== sign) return INDEX.get(keyOf(fl.pos, fl.n)) ;
      return INDEX.get(keyOf(rotQ(fl.pos, axis, q), rotQ(fl.n, axis, q)));
    });
  });

  const MOVE_DEST = {};
  LETTERS.forEach((L, f) => {
    let d = QUARTER[f].slice();
    for (const [suffix, times] of [['', 1], ['2', 2], ["'", 3]]) {
      d = QUARTER[f].slice();
      for (let t = 1; t < times; t++) d = d.map((i) => QUARTER[f][i]);
      MOVE_DEST[L + suffix] = d;
    }
  });
  const ALL_MOVES = Object.keys(MOVE_DEST);

  function apply(s, move) {
    const dest = MOVE_DEST[move];
    const next = new Array(54);
    for (let i = 0; i < 54; i++) next[dest[i]] = s[i];
    return next;
  }
  const applyAll = (s, moves) => moves.reduce(apply, s);
  const parse = (alg) => alg.trim().split(/\s+/).filter(Boolean);

  function inverse(move) {
    if (move.endsWith('2')) return move;
    return move.endsWith("'") ? move[0] : move + "'";
  }

  // Junta movimentos seguidos da mesma face (U U → U2, U U' → nada).
  function simplify(moves) {
    const out = [];
    const amount = (m) => (m.endsWith('2') ? 2 : m.endsWith("'") ? 3 : 1);
    const name = (f, a) => (a === 1 ? f : a === 2 ? f + '2' : f + "'");
    for (const m of moves) {
      const last = out[out.length - 1];
      if (last && last[0] === m[0]) {
        const a = (amount(last) + amount(m)) % 4;
        out.pop();
        if (a) out.push(name(m[0], a));
      } else out.push(m);
    }
    return out;
  }

  // Traduz um algoritmo escrito com "frente = F" para outra face da frente (sem girar o cubo).
  const rightOf = (f) => RING[(RING.indexOf(f) + 1) % 4];
  const leftOf = (f) => RING[(RING.indexOf(f) + 3) % 4];
  const oppositeOf = (f) => RING[(RING.indexOf(f) + 2) % 4];
  function translate(alg, front) {
    const map = { F: front, R: rightOf(front), B: oppositeOf(front), L: leftOf(front), U: 4, D: 5 };
    return parse(alg).map((m) => LETTERS[map[m[0]]] + m.slice(1));
  }

  /* ---------- Consultas ---------- */
  function makeHelpers(s0) {
    const C = [0, 1, 2, 3, 4, 5].map((f) => s0[f * 9 + 4]);
    const solvedPiece = (s, piece) => piece.facelets.every((i) => s[i] === C[FACELETS[i].face]);
    const colorsOf = (s, piece) => piece.facelets.map((i) => s[i]).sort().join('');
    const findPiece = (s, colors) => {
      const sig = colors.slice().sort().join('');
      return PIECES.find((p) => colorsOf(s, p) === sig);
    };
    return { C, solvedPiece, findPiece };
  }

  function addPos(...vs) {
    return vs.reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]);
  }

  // Busca em largura usando sequências de "macros" (algoritmos conhecidos + giros do topo).
  function macroSearch(s, macros, goal, maxDepth) {
    if (goal(s)) return [];
    let frontier = [{ s, path: [] }];
    const seen = new Set([s.join('')]);
    for (let depth = 0; depth < maxDepth; depth++) {
      const next = [];
      for (const node of frontier) {
        for (const m of macros) {
          const ns = applyAll(node.s, m);
          const key = ns.join('');
          if (seen.has(key)) continue;
          seen.add(key);
          const path = node.path.concat(m);
          if (goal(ns)) return path;
          next.push({ s: ns, path });
        }
      }
      frontier = next;
      if (!frontier.length) break;
    }
    return null;
  }

  /* ---------- Etapa 1: cruz na base (busca ótima com tabela) ---------- */
  const EDGE_FACELETS = [];
  PIECES.filter((p) => p.facelets.length === 2).forEach((p) => EDGE_FACELETS.push(...p.facelets));
  const EDGE_IDX = new Map(EDGE_FACELETS.map((f, i) => [f, i]));
  const EDGE_MOVE = ALL_MOVES.map((m) => EDGE_FACELETS.map((f) => EDGE_IDX.get(MOVE_DEST[m][f])));

  let crossTable = null;
  const CROSS_TARGETS = RING.map((f) => pieceAt(addPos(NORMALS[f], NORMALS[5])));
  const crossGoalIdx = CROSS_TARGETS.map((p) => EDGE_IDX.get(p.facelets.find((i) => FACELETS[i].face === 5)));
  const enc = (a) => ((a[0] * 24 + a[1]) * 24 + a[2]) * 24 + a[3];

  function buildCrossTable() {
    const N = 24 ** 4;
    const dist = new Int8Array(N).fill(-1);
    const queue = new Int32Array(N);
    let head = 0, tail = 0;
    const start = enc(crossGoalIdx);
    dist[start] = 0;
    queue[tail++] = start;
    while (head < tail) {
      const code = queue[head++];
      const a = [Math.floor(code / 13824), Math.floor(code / 576) % 24, Math.floor(code / 24) % 24, code % 24];
      for (let m = 0; m < EDGE_MOVE.length; m++) {
        const t = EDGE_MOVE[m];
        const nc = enc([t[a[0]], t[a[1]], t[a[2]], t[a[3]]]);
        if (dist[nc] === -1) { dist[nc] = dist[code] + 1; queue[tail++] = nc; }
      }
    }
    return dist;
  }

  function solveCross(s, H) {
    crossTable = crossTable || buildCrossTable();
    const d = H.C[5];
    const track = RING.map((f) => {
      const piece = H.findPiece(s, [d, H.C[f]]);
      if (!piece) throw new Error('peça da cruz não encontrada');
      return EDGE_IDX.get(piece.facelets.find((i) => s[i] === d));
    });
    const moves = [];
    let cur = track;
    let dist = crossTable[enc(cur)];
    if (dist < 0) throw new Error('cruz impossível');
    while (dist > 0) {
      let found = false;
      for (let m = 0; m < ALL_MOVES.length && !found; m++) {
        const t = EDGE_MOVE[m];
        const nxt = cur.map((e) => t[e]);
        if (crossTable[enc(nxt)] === dist - 1) {
          moves.push(ALL_MOVES[m]);
          cur = nxt;
          dist--;
          found = true;
        }
      }
      if (!found) throw new Error('falha na cruz');
    }
    return moves;
  }

  /* ---------- Solução completa ---------- */
  function solve(faces) {
    let s = faces.flat();
    const H = makeHelpers(s);
    const { C } = H;
    const name = (f) => COLORS[C[f]].toLowerCase();
    const FEM = { W: 'branca', Y: 'amarela', R: 'vermelha', O: 'laranja', B: 'azul', G: 'verde' };
    const fem = (f) => FEM[C[f]];
    const steps = [];
    const push = (stage, title, text, moves) => {
      const m = simplify(moves);
      if (m.length) steps.push({ stage, title, text, moves: m });
    };
    const run = (moves) => { s = applyAll(s, moves); return moves; };
    const fail = (msg) => { const e = new Error(msg); e.unsolvable = true; throw e; };

    // 1. Cruz
    push(0, `Cruz ${fem(5)} na base`,
      `Forme uma cruz ${fem(5)} na base, com cada meio alinhado à cor do centro do lado dele.`,
      run(solveCross(s, H)));

    // 2. Cantos da base
    for (const X of RING) {
      const Y = rightOf(X);
      const slot = pieceAt(addPos(NORMALS[X], NORMALS[Y], NORMALS[5]));
      const colors = [C[5], C[X], C[Y]];
      if (H.solvedPiece(s, slot)) continue;
      const moves = [];
      const doAlg = (alg, front) => moves.push(...run(translate(alg, front)));
      let piece = H.findPiece(s, colors);
      if (!piece) fail('canto não encontrado');
      if (piece.pos[1] === -1) {
        const front = RING.find((f) => {
          const p = addPos(NORMALS[f], NORMALS[rightOf(f)], NORMALS[5]);
          return p.join() === piece.pos.join();
        });
        doAlg("R U R'", front);
      }
      for (let t = 0; t < 4; t++) {
        piece = H.findPiece(s, colors);
        if (piece.pos[0] === slot.pos[0] && piece.pos[2] === slot.pos[2]) break;
        doAlg('U', X);
      }
      for (let t = 0; t < 6 && !H.solvedPiece(s, slot); t++) doAlg("R U R' U'", X);
      if (!H.solvedPiece(s, slot)) fail('canto torcido');
      push(1, `Canto ${name(5)}, ${name(X)} e ${name(Y)}`,
        `Leve o canto para cima do lugar dele (entre os centros ${name(X)} e ${name(Y)}) e repita R U R' U' até ele encaixar.`,
        moves);
    }

    // 3. Segunda camada
    const firstLayer = PIECES.filter((p) => p.pos[1] === -1);
    const middleDone = [];
    const macrosMid = [['U'], ["U'"], ['U2']];
    for (const F of RING) {
      macrosMid.push(translate("U R U' R' U' F' U F", F));
      macrosMid.push(translate("U' L' U L U F U' F'", rightOf(F)));
    }
    for (const X of RING) {
      const Y = rightOf(X);
      const slot = pieceAt(addPos(NORMALS[X], NORMALS[Y]));
      const keep = [...firstLayer, ...middleDone, slot];
      const path = macroSearch(s, macrosMid, (st) => keep.every((p) => H.solvedPiece(st, p)), 5);
      if (!path) fail('segunda camada');
      push(2, `Meio ${name(X)} e ${name(Y)}`,
        `Encaixe o meio ${name(X)}-${name(Y)} na segunda camada. Alinhe a peça com o centro da cor dela e use o algoritmo para a direita ou para a esquerda.`,
        run(path));
      middleDone.push(slot);
    }

    // 4–7. Última camada
    const top = (k) => 4 * 9 + k;
    const u = C[4];
    const Us = [['U'], ["U'"], ['U2']];
    const lastLayer = [
      {
        title: `Cruz ${fem(4)} no topo`,
        text: `Use F R U R' U' F' (girando o topo antes, se preciso) até formar uma cruz ${fem(4)} no topo.`,
        macros: [...Us, parse("F R U R' U' F'")],
        goal: (st) => [1, 3, 5, 7].every((k) => st[top(k)] === u),
      },
      {
        title: `Topo todo ${name(4)}`,
        text: `Use R U R' U R U2 R' (o "Sune") para virar os cantos até o topo ficar todo ${name(4)}.`,
        macros: [...Us, parse("R U R' U R U2 R'")],
        goal: (st) => [0, 1, 2, 3, 4, 5, 6, 7, 8].every((k) => st[top(k)] === u),
      },
      {
        title: 'Posicionar os cantos do topo',
        text: "Use R' F R' B2 R F' R' B2 R2 para trocar os cantos de lugar até cada um combinar com as cores dos lados.",
        macros: [...Us, parse("R' F R' B2 R F' R' B2 R2")],
        goal: (st) => PIECES.filter((p) => p.pos[1] === 1 && p.facelets.length === 3).every((p) => H.solvedPiece(st, p)),
      },
      {
        title: 'Posicionar os meios do topo',
        text: "Use R U' R U R U R U' R' U' R2 para girar os meios do topo até o cubo ficar resolvido.",
        macros: [...Us, parse("R U' R U R U R U' R' U' R2"), parse("R2 U R U R' U' R' U' R' U R'")],
        goal: (st) => PIECES.every((p) => H.solvedPiece(st, p)),
      },
    ];
    lastLayer.forEach((stage, i) => {
      const path = macroSearch(s, stage.macros, stage.goal, 9);
      if (!path) fail(stage.title);
      push(3 + i, stage.title, stage.text, run(path));
    });

    return steps;
  }

  const STAGES = [
    'Cruz na base',
    'Cantos da base',
    'Segunda camada',
    'Cruz no topo',
    'Topo de uma cor',
    'Cantos do topo',
    'Meios do topo',
  ];

  root.Solver = {
    LETTERS, FACE_ID, FACELETS, STAGES, ALL_MOVES,
    apply, applyAll, parse, inverse, simplify, solve,
  };
})(typeof window !== 'undefined' ? window : globalThis);
