# Cubo Mágico

PWA (HTML/CSS/JS puro, sem build) para registrar as cores de um cubo mágico e aprender as regras.

## Rodar localmente

```bash
python3 -m http.server 8791
```

Abra http://localhost:8791. O service worker precisa de `localhost` ou HTTPS.

## Estrutura

- `index.html` — página única (rotas por hash: `#/`, `#/jogo`, `#/regras`)
- `js/cube.js` — cores, faces, renderização 3D em CSS (inclusive o giro animado de camadas) e validação
- `js/solver.js` — movimentos do cubo e resolvedor pelo método de camadas
- `js/app.js` — telas e fluxo de registro das faces
- `css/styles.css` — estilos
- `manifest.webmanifest`, `sw.js`, `icons/` — instalação e uso offline

## Fluxo do jogo

1. Lado 1 (inicial) → gira à direita → Lados 2, 3 e 4
2. Gira mais uma vez e confirma que voltou ao lado inicial
3. Inclina para mostrar o Topo, depois a Base
4. Resumo: cubo 3D (arraste para girar), planificação e validação
   (9 adesivos por cor, centros distintos, peças possíveis e sem repetição)

5. **Resolver com ajuda** (`#/solucao`): o app calcula a solução pelo método de camadas
   (cruz, cantos da base, segunda camada, cruz do topo, topo de uma cor, cantos e meios do topo)
   e mostra movimento por movimento, com o cubo 3D animando cada giro.
   O usuário mantém o Lado 1 de frente e o Topo para cima o tempo todo.
   Notação: F = Lado 1, L = Lado 2, B = Lado 3, R = Lado 4, U = Topo, D = Base.

O progresso (inclusive o ponto em que parou na solução) fica salvo no `localStorage`.

## Testes

```bash
node tests/solver.test.js 300
```

Embaralha cubos aleatórios, resolve e confere o resultado; também verifica que cubos
impossíveis (meio invertido, canto torcido) são detectados.
