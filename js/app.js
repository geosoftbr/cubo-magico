/* Cubo Mágico — telas e fluxo do jogo. */
(function () {
  const { COLORS, COLOR_KEYS, FACES } = window.Cube;
  const STORAGE_KEY = 'cubo-magico:jogo';
  const app = document.getElementById('app');

  /* ---------- Passos do registro ---------- */
  const STEPS = [
    {
      face: 0, rot: { x: 0, y: 0 }, icon: '👀',
      title: 'Lado 1 — o lado inicial',
      text: 'Segure o cubo com qualquer lado virado para você. Esse será o lado inicial. Toque em uma cor e depois nos quadrados para marcar o que você está vendo.',
    },
    {
      face: 1, rot: { x: 0, y: 90 }, icon: '↪️',
      title: 'Lado 2',
      text: 'Gire o cubo um quarto de volta para a direita, sem incliná-lo. Marque as cores do lado que ficou virado para você.',
    },
    {
      face: 2, rot: { x: 0, y: 180 }, icon: '↪️',
      title: 'Lado 3',
      text: 'Gire mais uma vez para a direita e marque as cores deste lado.',
    },
    {
      face: 3, rot: { x: 0, y: 270 }, icon: '↪️',
      title: 'Lado 4',
      text: 'Gire mais uma vez para a direita e marque as cores deste lado.',
    },
    {
      check: true, rot: { x: 0, y: 360 }, icon: '🔁',
      title: 'De volta ao início',
      text: 'Gire mais uma vez para a direita. Você deve estar vendo de novo o lado inicial.',
    },
    {
      face: 4, rot: { x: -90, y: 360 }, icon: '⤵️',
      title: 'Topo',
      text: 'Com o lado inicial virado para você, incline o cubo para baixo, trazendo o topo para a sua frente. O lado inicial fica embaixo.',
    },
    {
      face: 5, rot: { x: 90, y: 360 }, icon: '⤴️',
      title: 'Base',
      text: 'Volte ao lado inicial e agora incline o cubo para cima, mostrando a base. O lado inicial fica em cima.',
    },
    { summary: true, rot: { x: 0, y: 360 } },
  ];

  /* ---------- Estado ---------- */
  let state = load() || null;
  let lastRot = { x: 0, y: 0 };
  let selected = 'W';

  function newGame() {
    state = { faces: Cube.emptyFaces(), step: 0, startedAt: Date.now() };
    lastRot = { x: 0, y: 0 };
    save();
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* sem armazenamento */ }
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s && Array.isArray(s.faces) && s.faces.length === 6) return s;
    } catch (e) { /* ignora */ }
    return null;
  }
  function hasProgress() {
    return state && state.faces.flat().some(Boolean);
  }

  /* ---------- Utilidades ---------- */
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    children.flat().forEach((c) => {
      if (c == null || c === false) return;
      el.append(c.nodeType ? c : document.createTextNode(c));
    });
    return el;
  }
  function go(hash) { location.hash = hash; }
  function topbar(title, backTo = '#/') {
    return h('div', { class: 'topbar' },
      h('button', { class: 'icon-btn', 'aria-label': 'Voltar', onclick: () => go(backTo) }, '←'),
      h('h2', {}, title));
  }

  /* ---------- Telas ---------- */
  function renderHome() {
    const cube = Cube.createCube3D();
    const demo = Cube.emptyFaces().map((f, i) => f.map(() => ['G', 'O', 'B', 'R', 'W', 'Y'][i]));
    cube.paint(demo, -1);
    cube.rotate({ x: 0, y: 0 }, false);

    const actions = h('div', { class: 'actions' });
    if (hasProgress()) {
      actions.append(h('button', { class: 'btn primary block', onclick: () => go('#/jogo') },
        state.step >= STEPS.length - 1 ? 'Ver meu cubo' : 'Continuar jogo'));
      actions.append(h('button', {
        class: 'btn block',
        onclick: () => {
          if (confirm('Começar um novo jogo? As cores marcadas serão apagadas.')) { newGame(); go('#/jogo'); }
        },
      }, 'Novo jogo'));
    } else {
      actions.append(h('button', { class: 'btn primary block', onclick: () => { newGame(); go('#/jogo'); } }, 'Novo jogo'));
    }
    actions.append(h('button', { class: 'btn ghost block', onclick: () => go('#/regras') }, 'Conhecer as regras do cubo mágico'));

    app.replaceChildren(h('div', { class: 'home fade-in' },
      h('div', { class: 'stage' }, cube.el),
      h('div', {}, h('h1', {}, 'Cubo Mágico'), h('p', {}, 'Mostre o seu cubo, lado a lado, e aprenda como ele funciona.')),
      actions));

    // giro lento e contínuo na tela inicial
    let y = 0;
    cube.cube.style.transition = 'transform 3s linear';
    const spin = () => { y += 90; cube.rotate({ x: y % 360 === 180 ? -20 : 0, y }); };
    setTimeout(spin, 50);
    const timer = setInterval(() => { if (!document.body.contains(cube.el)) return clearInterval(timer); spin(); }, 3000);
  }

  function renderRules() {
    app.replaceChildren(h('div', { class: 'rules fade-in' },
      topbar('Regras do cubo mágico'),
      h('section', { html: `
        <h3>O que é</h3>
        <p>O cubo mágico tem <b>6 lados</b>, cada um com <b>9 quadradinhos</b> (adesivos). Existem 6 cores: branco, amarelo, vermelho, laranja, azul e verde.</p>
        <p>Cada camada do cubo pode girar. Ao girar, as cores se misturam entre os lados.</p>` }),
      h('section', { html: `
        <h3>Objetivo</h3>
        <p>Partindo de um cubo embaralhado, girar as camadas até que <b>cada lado fique com uma única cor</b>.</p>` }),
      h('section', { html: `
        <h3>As peças</h3>
        <ul>
          <li><b>Centros (6):</b> nunca mudam de posição entre si. A cor do centro define a cor final daquele lado.</li>
          <li><b>Meios ou arestas (12):</b> peças com 2 cores.</li>
          <li><b>Cantos (8):</b> peças com 3 cores.</li>
        </ul>
        <p>No cubo padrão, as cores opostas são: <b>branco × amarelo</b>, <b>vermelho × laranja</b> e <b>azul × verde</b>.</p>` }),
      h('section', { html: `
        <h3>Notação dos movimentos</h3>
        <p>Cada letra indica girar uma camada 90° no sentido horário, olhando para aquela face:</p>
        <div class="notation">
          <div><b>F</b>Frente</div><div><b>B</b>Trás</div><div><b>U</b>Cima</div>
          <div><b>D</b>Baixo</div><div><b>R</b>Direita</div><div><b>L</b>Esquerda</div>
        </div>
        <p><kbd>R'</kbd> (com apóstrofo) gira no sentido anti-horário. <kbd>R2</kbd> gira duas vezes (180°).</p>` }),
      h('section', { html: `
        <h3>Método das camadas (iniciante)</h3>
        <ol>
          <li>Monte a <b>cruz branca</b>, alinhando os meios com os centros vizinhos.</li>
          <li>Encaixe os <b>cantos brancos</b>, completando a primeira camada.</li>
          <li>Posicione os <b>meios da segunda camada</b>.</li>
          <li>Forme a <b>cruz amarela</b> no topo.</li>
          <li>Deixe <b>todo o topo amarelo</b>.</li>
          <li>Coloque os <b>cantos amarelos</b> nas posições certas.</li>
          <li>Ajuste os <b>meios amarelos</b> e pronto!</li>
        </ol>` }),
      h('section', { html: `
        <h3>Dicas</h3>
        <ul>
          <li>Qualquer cubo embaralhado pode ser resolvido em no máximo 20 movimentos.</li>
          <li>Desmontar e remontar as peças pode deixar o cubo impossível de resolver.</li>
          <li>Pratique um passo de cada vez. A memória muscular vem com a repetição.</li>
        </ul>` }),
      h('button', { class: 'btn primary block', onclick: () => { if (!hasProgress()) newGame(); go('#/jogo'); } },
        hasProgress() ? 'Voltar ao meu jogo' : 'Começar um novo jogo')));
  }

  function renderGame() {
    if (!state) newGame();
    const step = STEPS[state.step];
    if (step.summary) return renderSummary();

    const cube = Cube.createCube3D();
    const activeFace = step.check ? 0 : step.face;
    cube.paint(state.faces, activeFace);
    cube.rotate(lastRot, false);
    requestAnimationFrame(() => requestAnimationFrame(() => cube.rotate(step.rot)));
    lastRot = step.rot;

    const progress = h('div', { class: 'progress', 'aria-hidden': 'true' },
      STEPS.slice(0, -1).map((_, i) => h('span', { class: i < state.step ? 'done' : i === state.step ? 'cur' : '' })));

    const instr = h('div', { class: 'instr' },
      h('h3', {}, h('span', { class: 'turn' }, step.icon), step.title),
      h('p', {}, step.text));

    const body = [];
    const msg = h('p', { class: 'msg' });

    if (step.check) {
      const center = state.faces[0][4];
      body.push(
        h('p', { class: 'hint' }, `Confira: o centro do lado inicial é ${COLORS[center].toLowerCase()}.`),
        h('div', { class: 'row', style: 'margin-top:12px' },
          h('button', { class: 'btn', onclick: () => setStep(state.step - 1) }, 'Voltar'),
          h('button', { class: 'btn primary', onclick: () => setStep(state.step + 1) }, 'Estou vendo o lado inicial')),
        h('button', {
          class: 'btn ghost block', style: 'margin-top:10px',
          onclick: () => {
            msg.className = 'msg err';
            msg.textContent = `Gire o cubo (sem inclinar) até o centro ${COLORS[center].toLowerCase()} ficar virado para você, na mesma posição do começo. Se mesmo assim não bater, um lado pode ter sido pulado: volte e confira.`;
          },
        }, 'Não estou vendo'),
        msg);
    } else {
      const faceIdx = step.face;
      const cells = state.faces[faceIdx];

      const counts = () => Cube.countColors(state.faces);
      const palette = h('div', { class: 'palette', role: 'radiogroup', 'aria-label': 'Cores' });
      const paletteLabel = h('p', { class: 'palette-label' });
      const renderPalette = () => {
        const c = counts();
        palette.replaceChildren(...COLOR_KEYS.map((k) => h('button', {
          class: k === selected ? 'sel' : '',
          style: `background: var(--c-${k})`,
          role: 'radio',
          'aria-checked': String(k === selected),
          'aria-label': `${COLORS[k]} (${c[k]} de 9)`,
          title: COLORS[k],
          onclick: () => { selected = k; renderPalette(); },
        }, h('span', { class: 'n', style: c[k] > 9 ? 'color:#b00020' : '' }, `${c[k]}`))));
        paletteLabel.textContent = `Cor selecionada: ${COLORS[selected]}`;
      };

      const grid = h('div', { class: 'grid', role: 'grid', 'aria-label': `Adesivos do ${FACES[faceIdx].name}` });
      const renderGrid = () => {
        grid.replaceChildren(...cells.map((c, k) => h('button', {
          class: k === 4 ? 'center' : '',
          dataset: c ? { c } : {},
          'aria-label': `Linha ${Math.floor(k / 3) + 1}, coluna ${k % 3 + 1}: ${c ? COLORS[c] : 'vazio'}${k === 4 ? ' (centro)' : ''}`,
          onclick: () => {
            cells[k] = cells[k] === selected ? null : selected;
            save();
            renderGrid();
            renderPalette();
            cube.paint(state.faces, faceIdx);
            updateNext();
            msg.textContent = '';
          },
        })));
      };

      const next = h('button', { class: 'btn primary', onclick: () => {
        const err = checkFace(faceIdx);
        if (err) { msg.className = 'msg err'; msg.textContent = err; return; }
        setStep(state.step + 1);
      } }, state.step === STEPS.length - 2 ? 'Concluir' : 'Próximo lado');
      const updateNext = () => { next.disabled = cells.some((c) => !c); };

      const back = h('button', { class: 'btn', disabled: state.step === 0, onclick: () => setStep(state.step - 1) }, 'Voltar');
      const fill = h('button', {
        class: 'btn small ghost',
        onclick: () => { for (let k = 0; k < 9; k++) if (!cells[k]) cells[k] = selected; save(); renderGrid(); renderPalette(); cube.paint(state.faces, faceIdx); updateNext(); },
      }, 'Preencher vazios');
      const clear = h('button', {
        class: 'btn small ghost',
        onclick: () => { cells.fill(null); save(); renderGrid(); renderPalette(); cube.paint(state.faces, faceIdx); updateNext(); },
      }, 'Limpar lado');

      renderPalette();
      renderGrid();
      updateNext();

      body.push(grid, palette, paletteLabel,
        h('div', { class: 'row', style: 'margin-bottom:10px' }, fill, clear),
        h('div', { class: 'row' }, back, next), msg);
    }

    app.replaceChildren(h('div', { class: 'game fade-in' },
      topbar(`Novo jogo · ${stepNumber()}`, '#/'),
      progress, instr,
      h('div', { class: 'stage' }, cube.el),
      ...body));
  }

  function stepNumber() {
    const total = STEPS.length - 1;
    return `passo ${state.step + 1} de ${total}`;
  }

  function checkFace(faceIdx) {
    const cells = state.faces[faceIdx];
    if (cells.some((c) => !c)) return 'Preencha todos os 9 quadrados.';
    const center = cells[4];
    const dup = state.faces.findIndex((f, i) => i !== faceIdx && f[4] === center);
    if (dup !== -1) {
      return `O centro ${COLORS[center].toLowerCase()} já foi usado no ${FACES[dup].name}. Cada lado tem um centro de cor diferente — confira se você girou o cubo.`;
    }
    const counts = Cube.countColors(state.faces);
    const over = COLOR_KEYS.filter((k) => counts[k] > 9);
    if (over.length) return `Há mais de 9 adesivos de ${over.map((k) => COLORS[k].toLowerCase()).join(' e ')}. Confira as cores.`;
    return null;
  }

  function setStep(n) {
    state.step = Math.max(0, Math.min(STEPS.length - 1, n));
    save();
    renderGame();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderSummary() {
    const step = STEPS[state.step];
    const cube = Cube.createCube3D();
    cube.paint(state.faces, -1);
    cube.rotate(lastRot, false);
    requestAnimationFrame(() => requestAnimationFrame(() => cube.rotate(step.rot)));
    let rot = { ...step.rot };
    lastRot = step.rot;

    // arrastar para girar
    const stage = h('div', { class: 'stage', style: 'touch-action:none; cursor:grab' }, cube.el);
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, rot: { ...rot } };
      stage.setPointerCapture(e.pointerId);
      cube.cube.style.transition = 'none';
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag) return;
      rot = { x: drag.rot.x - (e.clientY - drag.y) * 0.5, y: drag.rot.y + (e.clientX - drag.x) * 0.5 };
      cube.cube.style.transform = `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`;
    });
    const end = () => { drag = null; cube.cube.style.transition = ''; };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);

    // planificação
    const layout = [
      [null, 4, null, null],
      [1, 0, 3, 2],
      [null, 5, null, null],
    ];
    const net = h('div', { class: 'net' }, layout.flat().map((fi) => {
      if (fi == null) return h('div', { class: 'empty' });
      return h('div', {
        class: 'mini', title: `Editar ${FACES[fi].name}`,
        onclick: () => setStep(STEPS.findIndex((s) => s.face === fi)),
      },
      h('span', { class: 'lbl' }, FACES[fi].name),
      state.faces[fi].map((c) => h('div', { class: 's', dataset: c ? { c } : {} })));
    }));
    net.style.rowGap = '22px';
    net.style.marginTop = '28px';

    const results = Cube.validate(state.faces);
    const allOk = results.every((r) => r.ok);

    app.replaceChildren(h('div', { class: 'fade-in' },
      topbar('Seu cubo', '#/'),
      h('div', { class: 'instr' },
        h('h3', {}, h('span', { class: 'turn' }, allOk ? '🎉' : '🧐'), allOk ? 'Cubo registrado!' : 'Quase lá'),
        h('p', {}, allOk
          ? 'Todas as cores foram registradas e as peças fazem sentido. Arraste o cubo para girá-lo.'
          : 'Algumas coisas não batem. Toque em um lado abaixo para corrigir.')),
      stage,
      allOk && h('button', { class: 'btn primary block', onclick: () => go('#/solucao') },
        state.guide && state.guide.pos > 0 ? 'Continuar a solução guiada' : 'Resolver o cubo com ajuda'),
      h('ul', { class: 'checks' }, results.map((r) =>
        h('li', { class: r.ok ? 'ok' : 'bad' }, h('span', { class: 'i' }, r.ok ? '✓' : '✕'), h('span', {}, r.text)))),
      net,
      h('p', { class: 'hint' }, 'Toque em um lado para editar.'),
      h('div', { class: 'row', style: 'margin-top:16px' },
        h('button', { class: 'btn', onclick: () => go('#/') }, 'Início'),
        h('button', {
          class: allOk ? 'btn' : 'btn primary',
          onclick: () => { if (confirm('Começar um novo jogo? As cores marcadas serão apagadas.')) { newGame(); renderGame(); } },
        }, 'Novo jogo'))));
  }

  /* ---------- Solução guiada ---------- */
  const MOVE_TEXT = {
    R: ['Camada da direita', 'para cima', '↑', 'para baixo', '↓'],
    L: ['Camada da esquerda', 'para baixo', '↓', 'para cima', '↑'],
    U: ['Camada de cima', 'para a esquerda', '←', 'para a direita', '→'],
    D: ['Camada de baixo', 'para a direita', '→', 'para a esquerda', '←'],
    F: ['Lado da frente', 'no sentido horário', '↻', 'no sentido anti-horário', '↺'],
    B: ['Lado de trás', 'no sentido anti-horário, olhando de frente', '↺', 'no sentido horário, olhando de frente', '↻'],
  };
  const VIEWS = {
    default: { x: -22, y: -28, label: '' },
    L: { x: -22, y: 28, label: 'Vista pela esquerda' },
    D: { x: 26, y: -28, label: 'Vista por baixo' },
    B: { x: -22, y: -152, label: 'Vista por trás' },
  };

  function describeMove(m) {
    const t = MOVE_TEXT[m[0]];
    const face = Solver.FACE_ID[m[0]];
    const color = COLORS[state.faces[face][4]].toLowerCase();
    const prime = m.endsWith("'");
    const twice = m.endsWith('2');
    return {
      what: `${t[0]} (centro ${color})`,
      how: twice ? `${t[1]}, meia volta (2 vezes)` : prime ? t[3] : t[1],
      arrow: twice ? `${t[2]}${t[2]}` : prime ? t[4] : t[2],
    };
  }

  function renderGuide() {
    if (!state || !Cube.validate(state.faces).every((r) => r.ok)) return go('#/jogo');

    let steps;
    try {
      steps = Solver.solve(state.faces);
    } catch (e) {
      app.replaceChildren(h('div', { class: 'fade-in' },
        topbar('Resolver o cubo', '#/jogo'),
        h('div', { class: 'instr' },
          h('h3', {}, h('span', { class: 'turn' }, '🧩'), 'Esse cubo não tem solução'),
          h('p', {}, 'As cores registradas formam um cubo impossível de resolver só girando: provavelmente um canto está torcido, um meio está invertido ou duas peças estão trocadas. Isso costuma acontecer por um adesivo marcado errado (ou por uma peça montada errada). Confira os lados e tente de novo.')),
        h('button', { class: 'btn primary block', style: 'margin-top:16px', onclick: () => go('#/jogo') }, 'Conferir as cores')));
      return;
    }

    const flat = [];
    steps.forEach((st, si) => st.moves.forEach((m, mi) => flat.push({ si, mi, m })));
    const key = JSON.stringify(state.faces);
    if (!state.guide || state.guide.key !== key) state.guide = { key, pos: 0 };
    let pos = Math.min(state.guide.pos, flat.length);
    let cur = Solver.applyAll(state.faces.flat(), flat.slice(0, pos).map((x) => x.m));
    let animating = false;

    const cube = Cube.createAnimatedCube();
    cube.paint(cur);
    const viewLabel = h('p', { class: 'view-label' });
    let manual = null; // vista escolhida pelo usuário ao arrastar o cubo
    let autoFace = 'default';
    const autoBtn = h('button', {
      class: 'btn small ghost', hidden: true,
      onclick: () => { manual = null; autoBtn.hidden = true; setView(autoFace); },
    }, '⟲ Voltar à vista automática');
    const setView = (face) => {
      autoFace = face;
      if (manual) {
        cube.camera(manual);
        viewLabel.textContent = 'Arraste para girar o cubo';
        return;
      }
      const v = VIEWS[face] || VIEWS.default;
      cube.camera(v);
      viewLabel.textContent = v.label || 'Arraste para girar o cubo';
    };

    // Arrastar para girar a vista (só a câmera: as cores não mudam).
    const stage = h('div', { class: 'stage', style: 'touch-action:none; cursor:grab' }, cube.el);
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
      const base = manual || VIEWS[autoFace] || VIEWS.default;
      drag = { x: e.clientX, y: e.clientY, view: { x: base.x, y: base.y } };
      stage.setPointerCapture(e.pointerId);
      cube.el.style.transition = 'none';
      stage.style.cursor = 'grabbing';
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!manual && Math.hypot(dx, dy) < 4) return;
      manual = {
        x: Math.max(-89, Math.min(89, drag.view.x - dy * 0.5)),
        y: drag.view.y + dx * 0.5,
      };
      autoBtn.hidden = false;
      cube.camera(manual);
      viewLabel.textContent = 'Arraste para girar o cubo';
    });
    const endDrag = () => {
      drag = null;
      cube.el.style.transition = '';
      stage.style.cursor = 'grab';
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    const bar = h('i');
    const stageName = h('div', { class: 'stage-name' });
    const stepTitle = h('h3');
    const stepText = h('p');
    const moveCard = h('div', { class: 'move-card' });
    const chips = h('div', { class: 'chips' });
    const counter = h('p', { class: 'counter' });
    const prevBtn = h('button', { class: 'btn', onclick: () => prev() }, '◀ Voltar');
    const nextBtn = h('button', { class: 'btn primary', onclick: () => next() }, 'Fiz! Próximo ▶');
    const replayBtn = h('button', { class: 'btn small ghost', onclick: () => replay() }, '↺ Ver o último movimento de novo');
    const controls = h('div', { class: 'row' }, prevBtn, nextBtn);
    const doneBox = h('div', { class: 'instr', style: 'margin-top:12px' },
      h('h3', {}, h('span', { class: 'turn' }, '🏆'), 'Cubo resolvido!'),
      h('p', {}, 'Parabéns! Todos os lados estão com uma cor só.'),
      h('div', { class: 'row', style: 'margin-top:12px' },
        h('button', { class: 'btn', onclick: () => { pos = 0; cur = state.faces.flat(); cube.paint(cur); persist(); update(); } }, 'Ver de novo'),
        h('button', { class: 'btn primary', onclick: () => { newGame(); go('#/jogo'); } }, 'Novo jogo')));

    function persist() { state.guide.pos = pos; save(); }

    function update() {
      bar.style.width = `${flat.length ? (pos / flat.length) * 100 : 100}%`;
      const finished = pos >= flat.length;
      doneBox.hidden = !finished;
      controls.hidden = finished;
      moveCard.hidden = finished;
      prevBtn.disabled = pos === 0;
      replayBtn.hidden = pos === 0 || finished;
      counter.textContent = finished ? `${flat.length} movimentos` : `Movimento ${pos + 1} de ${flat.length}`;

      if (finished) {
        stageName.textContent = 'Fim';
        stepTitle.textContent = 'Pronto!';
        stepText.textContent = 'Você seguiu todos os passos do método de camadas.';
        chips.replaceChildren();
        setView('default');
        return;
      }
      const { si, mi, m } = flat[pos];
      const step = steps[si];
      stageName.textContent = `Etapa ${step.stage + 1} de ${Solver.STAGES.length} · ${Solver.STAGES[step.stage]}`;
      stepTitle.textContent = step.title;
      stepText.textContent = step.text;
      const d = describeMove(m);
      moveCard.replaceChildren(
        h('div', { class: 'big' }, m),
        h('div', {}, h('div', { class: 'what' }, d.what), h('div', { class: 'how' }, d.how)),
        h('div', { class: 'arrow', 'aria-hidden': 'true' }, d.arrow));
      chips.replaceChildren(...step.moves.map((mv, i) =>
        h('span', { class: i < mi ? 'done' : i === mi ? 'cur' : '' }, mv)));
      setView(m[0]);
    }

    function next() {
      if (animating || pos >= flat.length) return;
      const m = flat[pos].m;
      animating = true;
      cube.turn(m, () => {
        cur = Solver.apply(cur, m);
        cube.paint(cur);
        pos++;
        animating = false;
        persist();
        update();
      });
    }

    function prev() {
      if (animating || pos === 0) return;
      const m = flat[pos - 1].m;
      setView(m[0]);
      animating = true;
      cube.turn(Solver.inverse(m), () => {
        cur = Solver.apply(cur, Solver.inverse(m));
        cube.paint(cur);
        pos--;
        animating = false;
        persist();
        update();
      });
    }

    function replay() {
      if (animating || pos === 0) return;
      const m = flat[pos - 1].m;
      const before = Solver.apply(cur, Solver.inverse(m));
      cube.paint(before);
      setView(m[0]);
      animating = true;
      setTimeout(() => cube.turn(m, () => {
        cube.paint(cur);
        animating = false;
        update();
      }), 350);
    }

    const root = h('div', { class: 'guide fade-in' },
      topbar('Resolver o cubo', '#/jogo'),
      h('p', { class: 'hold', html:
        `Segure o cubo com o <b>Lado 1 (centro ${COLORS[state.faces[0][4]].toLowerCase()})</b> virado para você e o ` +
        `<b>Topo (centro ${COLORS[state.faces[4][4]].toLowerCase()})</b> para cima. Não vire o cubo inteiro: gire só a camada indicada.` }),
      h('div', { class: 'bar' }, bar),
      h('div', { class: 'instr' }, stageName, stepTitle, stepText),
      stage,
      viewLabel,
      h('div', { style: 'text-align:center' }, autoBtn),
      moveCard, chips, controls, doneBox,
      h('div', { style: 'text-align:center' }, replayBtn),
      counter);

    const onKey = (e) => {
      if (!document.body.contains(root)) return window.removeEventListener('keydown', onKey);
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    };
    window.addEventListener('keydown', onKey);

    app.replaceChildren(root);
    update();
  }

  /* ---------- Roteamento ---------- */
  function route() {
    const r = location.hash.replace(/^#\/?/, '');
    if (r === 'regras') renderRules();
    else if (r === 'solucao') renderGuide();
    else if (r === 'jogo') renderGame();
    else renderHome();
  }
  window.addEventListener('hashchange', route);
  route();

  /* ---------- PWA ---------- */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
