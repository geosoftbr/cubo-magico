/* Modelo do cubo: cores, faces, renderização 3D e validação. */
(function () {
  const COLORS = {
    W: 'Branco',
    Y: 'Amarelo',
    R: 'Vermelho',
    O: 'Laranja',
    B: 'Azul',
    G: 'Verde',
  };
  const COLOR_KEYS = Object.keys(COLORS);

  /*
   * Faces, na ordem em que o usuário as registra.
   * O usuário começa por um lado qualquer (Lado 1) e gira o cubo para a direita:
   * o lado que estava à esquerda vem para frente.
   *   0 = Lado 1 (frente)   1 = Lado 2 (esquerda)   2 = Lado 3 (trás)
   *   3 = Lado 4 (direita)  4 = Topo                5 = Base
   */
  const FACES = [
    { name: 'Lado 1', short: 'L1', notation: 'F', css: 'rotateY(0deg)' },
    { name: 'Lado 2', short: 'L2', notation: 'L', css: 'rotateY(-90deg)' },
    { name: 'Lado 3', short: 'L3', notation: 'B', css: 'rotateY(-180deg)' },
    { name: 'Lado 4', short: 'L4', notation: 'R', css: 'rotateY(-270deg)' },
    { name: 'Topo', short: 'Topo', notation: 'U', css: 'rotateX(90deg)' },
    { name: 'Base', short: 'Base', notation: 'D', css: 'rotateX(-90deg)' },
  ];
  const OPPOSITE = [2, 3, 0, 1, 5, 4];

  /*
   * Posição 3D (x direita, y cima, z para o usuário) de cada adesivo,
   * a partir de linha/coluna como o usuário vê a face no momento em que a registra.
   */
  function stickerPos(face, r, c) {
    switch (face) {
      case 0: return [c - 1, 1 - r, 1];
      case 1: return [-1, 1 - r, c - 1];
      case 2: return [1 - c, 1 - r, -1];
      case 3: return [1, 1 - r, 1 - c];
      case 4: return [c - 1, 1, r - 1];
      case 5: return [c - 1, -1, 1 - r];
    }
  }

  function emptyFaces() {
    return FACES.map(() => Array(9).fill(null));
  }

  /* ---------- Renderização 3D (CSS) ---------- */
  function createCube3D() {
    const tilt = document.createElement('div');
    tilt.className = 'cube-tilt';
    const cube = document.createElement('div');
    cube.className = 'cube';
    FACES.forEach((f, i) => {
      const face = document.createElement('div');
      face.className = 'face';
      face.dataset.face = i;
      face.style.transform = `${f.css} translateZ(calc(var(--cube) / 2))`;
      for (let k = 0; k < 9; k++) {
        const s = document.createElement('div');
        s.className = 's';
        face.appendChild(s);
      }
      cube.appendChild(face);
    });
    tilt.appendChild(cube);
    return {
      el: tilt,
      cube,
      paint(faces, active) {
        cube.querySelectorAll('.face').forEach((faceEl, i) => {
          faceEl.classList.toggle('active', i === active);
          faceEl.querySelectorAll('.s').forEach((s, k) => {
            const c = faces[i][k];
            if (c) s.dataset.c = c; else delete s.dataset.c;
          });
        });
      },
      rotate(rot, animate = true) {
        if (!animate) cube.style.transition = 'none';
        cube.style.transform = `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`;
        if (!animate) {
          void cube.offsetWidth;
          cube.style.transition = '';
        }
      },
    };
  }

  /* ---------- Validação ---------- */
  function validate(faces) {
    const results = [];
    const all = faces.flat();

    const missing = all.filter((c) => !c).length;
    if (missing) {
      results.push({ ok: false, text: `Faltam ${missing} adesivos para preencher.` });
      return results;
    }

    const counts = countColors(faces);
    const wrong = COLOR_KEYS.filter((k) => counts[k] !== 9);
    if (wrong.length) {
      results.push({
        ok: false,
        text: 'Cada cor precisa aparecer 9 vezes. ' +
          wrong.map((k) => `${COLORS[k]}: ${counts[k]}`).join(', ') + '.',
      });
    } else {
      results.push({ ok: true, text: 'Cada cor aparece exatamente 9 vezes.' });
    }

    const centers = faces.map((f) => f[4]);
    const distinctCenters = new Set(centers).size === 6;
    results.push(distinctCenters
      ? { ok: true, text: 'Os 6 centros têm cores diferentes.' }
      : { ok: false, text: 'Dois ou mais lados têm o mesmo centro. Os centros nunca se repetem.' });

    if (!distinctCenters) return results;

    // Agrupa adesivos por peça (cubinho) usando a posição 3D.
    const pieces = new Map();
    faces.forEach((f, i) => {
      for (let k = 0; k < 9; k++) {
        const pos = stickerPos(i, Math.floor(k / 3), k % 3);
        const key = pos.join(',');
        if (!pieces.has(key)) pieces.set(key, []);
        pieces.get(key).push({ face: i, color: f[k] });
      }
    });

    const oppositeColor = {};
    centers.forEach((c, i) => { oppositeColor[c] = centers[OPPOSITE[i]]; });

    let badPieces = 0;
    const seen = { 2: new Set(), 3: new Set() };
    let dupPieces = 0;
    pieces.forEach((stickers) => {
      if (stickers.length < 2) return;
      const cols = stickers.map((s) => s.color);
      const distinct = new Set(cols).size === cols.length;
      const hasOpposite = cols.some((a) => cols.includes(oppositeColor[a]));
      if (!distinct || hasOpposite) { badPieces++; return; }
      const sig = cols.slice().sort().join('');
      if (seen[cols.length].has(sig)) dupPieces++;
      seen[cols.length].add(sig);
    });

    results.push(badPieces === 0
      ? { ok: true, text: 'Todas as peças (cantos e meios) têm combinações possíveis.' }
      : { ok: false, text: `${badPieces} peça(s) com combinação impossível (cores repetidas ou de lados opostos). Confira a orientação ao girar.` });

    if (badPieces === 0) {
      results.push(dupPieces === 0
        ? { ok: true, text: 'Nenhuma peça repetida: os 8 cantos e 12 meios estão presentes.' }
        : { ok: false, text: `${dupPieces} peça(s) aparecem duas vezes. Algum adesivo foi marcado errado.` });
    }

    return results;
  }

  function countColors(faces) {
    const counts = Object.fromEntries(COLOR_KEYS.map((k) => [k, 0]));
    faces.flat().forEach((c) => { if (c) counts[c]++; });
    return counts;
  }

  /* ---------- Cubo 3D adesivo por adesivo (anima o giro de camadas) ---------- */
  const ORIENT = ['', 'rotateY(-90deg)', 'rotateY(180deg)', 'rotateY(90deg)', 'rotateX(90deg)', 'rotateX(-90deg)'];
  // Giro em CSS (eixo, graus) de cada face no sentido horário, olhando a face de fora.
  const CSS_TURN = { F: ['Z', 90], B: ['Z', -90], R: ['X', 90], L: ['X', -90], U: ['Y', -90], D: ['Y', 90] };
  const FACE_AXIS = { F: [2, 1], B: [2, -1], R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1] };

  /* Som do giro: Web Audio (toca várias vezes seguidas sem cortar). */
  const Sound = (() => {
    const KEY = 'cubo-magico:som';
    let on = true;
    try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* sem armazenamento */ }
    let ctx = null;
    let buf = null;
    let loading = null;
    function ensure() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      if (!buf && !loading && location.protocol !== 'file:') {
        loading = fetch('sounds/giro.wav')
          .then((r) => r.arrayBuffer())
          .then((a) => new Promise((res, rej) => ctx.decodeAudioData(a, res, rej)))
          .then((b) => { buf = b; })
          .catch(() => { loading = null; });
      }
      return ctx;
    }
    // O navegador só libera o áudio depois de um toque ou tecla.
    ['pointerdown', 'keydown'].forEach((ev) =>
      window.addEventListener(ev, () => { if (on) ensure(); }, { capture: true, passive: true }));
    function play(vol = 0.8) {
      if (!on) return;
      const c = ensure();
      if (!c || !buf) return;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.94 + Math.random() * 0.12; // pequena variação, soa mais natural
      const gain = c.createGain();
      gain.gain.value = vol;
      src.connect(gain);
      gain.connect(c.destination);
      src.start();
    }
    return {
      play,
      get on() { return on; },
      set(v) {
        on = !!v;
        try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* sem armazenamento */ }
        if (on) ensure();
      },
    };
  })();

  function createAnimatedCube() {
    const tilt = document.createElement('div');
    tilt.className = 'cube-tilt cam';
    const cube = document.createElement('div');
    cube.className = 'cube scube';
    const stickers = [];
    for (let f = 0; f < 6; f++) {
      for (let k = 0; k < 9; k++) {
        const pos = stickerPos(f, Math.floor(k / 3), k % 3);
        const el = document.createElement('div');
        el.className = 'st';
        el.style.transform =
          `translate3d(calc(var(--cube) / 3 * ${pos[0]}), calc(var(--cube) / 3 * ${-pos[1]}), calc(var(--cube) / 3 * ${pos[2]})) ` +
          `${ORIENT[f]} translateZ(calc(var(--cube) / 6))`;
        cube.appendChild(el);
        stickers.push({ el, pos });
      }
    }
    tilt.appendChild(cube);

    let busy = null;
    return {
      el: tilt,
      paint(state) {
        stickers.forEach((s, i) => { s.el.dataset.c = state[i]; });
      },
      camera(view) {
        tilt.style.transform = `rotateX(${view.x}deg) rotateY(${view.y}deg)`;
      },
      // Anima o movimento e chama done() no fim (sem animação se reduce-motion).
      turn(move, done, ms = 420) {
        if (busy) { busy(); }
        const face = move[0];
        const [axis, sign] = FACE_AXIS[face];
        const [cssAxis, deg] = CSS_TURN[face];
        const times = move.endsWith('2') ? 2 : move.endsWith("'") ? -1 : 1;
        const layer = document.createElement('div');
        layer.className = 'layer';
        const moving = stickers.filter((s) => s.pos[axis] === sign);
        moving.forEach((s) => layer.appendChild(s.el));
        cube.appendChild(layer);
        const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          busy = null;
          moving.forEach((s) => cube.appendChild(s.el));
          layer.remove();
          done && done();
        };
        busy = finish;
        const vol = ms < 200 ? 0.45 : 0.8;
        Sound.play(vol);
        if (times === 2) setTimeout(() => Sound.play(vol), ms * 0.75);
        if (reduce) return finish();
        layer.style.transition = `transform ${times === 2 ? ms * 1.5 : ms}ms cubic-bezier(.4, 0, .2, 1)`;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          layer.style.transform = `rotate${cssAxis}(${deg * times}deg)`;
        }));
        layer.addEventListener('transitionend', finish, { once: true });
        setTimeout(finish, (times === 2 ? ms * 1.5 : ms) + 200);
      },
    };
  }

  window.Cube = { COLORS, COLOR_KEYS, FACES, stickerPos, emptyFaces, createCube3D, createAnimatedCube, validate, countColors, Sound };
})();
