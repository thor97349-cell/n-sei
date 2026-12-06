# Mudança!

Jogo co-op de física: leve o móvel do caminhão até a casa do cliente,
atravessando ilhas flutuantes. Se o móvel ou alguém cair no abismo, ou se o
móvel quebrar, **perde tudo** que estava no bolso. A cada entrega você escolhe:
arriscar a próxima ou sair com o dinheiro.

Stack: [Three.js](https://threejs.org) (gráficos) + [Rapier](https://rapier.rs)
(física) + [Vite](https://vite.dev) (build). Sem arquivos de arte ou som: tudo
é gerado em código.

## Rodar

```bash
cd mudanca
npm install
npm run dev
```

Abre em http://localhost:5173/mudanca/. Com `?debug` no fim da URL, o objeto
`window.__game` fica disponível no console (estado, jogadores, `teleport(x, y, z)`).

No site, o build entra sozinho no `npm run build` da raiz (script `prebuild`)
e fica em `/mudanca`.

## Controles

| | Andar | Pular | Agarrar/soltar |
|---|---|---|---|
| Jogador 1 | WASD | Espaço | E |
| Jogador 2 | Setas | Enter | Shift direito |
| Controle | Analógico | A | X |

## Arquivos

- `src/main.js`: loop, regras (vitória, derrota, dinheiro), câmera, HUD.
- `src/player.js`: personagem (movimento, agarrar com junta física, tombo).
- `src/furniture.js`: móveis (sofá, geladeira, piano, aquário) e quebra.
- `src/level.js`: a fase (ponte, rampa, ponte bamba, plataforma móvel, casa).
- `src/fx.js`: partículas e textos na tela. `src/audio.js`: sons sintetizados.

## Entregas

1. Sofá
2. Geladeira (alta, tomba fácil)
3. Piano (pesado) + vento
4. Aquário (frágil) + vento + ponte mais bamba
5. Em diante: móvel aleatório, paga mais, plataforma mais rápida.
