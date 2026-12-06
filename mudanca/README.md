# Mudança no Morro

Jogo co-op de física e de subida sem checkpoint. Primeiro dia na Mudanças
Rapidinho Ltda.: leve o móvel do caminhão até a casa da Dona Cleide, no alto do
Morro do Sobe e Desce (32 m). Se cair, você despenca de verdade e perde a
subida. Se o móvel quebrar de tanta pancada, perde tudo e volta pra rua.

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

- `src/main.js`: loop, regras (quedas, vitória, derrota), lore, mensagens, câmera, HUD.
- `src/player.js`: personagem (movimento, agarrar com junta física, tombo).
- `src/furniture.js`: móveis (sofá, geladeira, piano, aquário) e quebra.
- `src/level.js`: o morro (trechos, cachorro, melancias, elevador, tábua, casa).
- `src/fx.js`: partículas e textos na tela. `src/audio.js`: sons sintetizados.

## Trechos do morro

1. Rua da Feira: barracas estreitando o caminho e um vira-lata caramelo na ladeira.
2. Ladeira das Melancias: melancias rolando ladeira abaixo.
3. Escadaria Colorida: canteiros de flor no caminho.
4. Lajes: vãos pra pular e caixa d'água.
5. Varal da Ventania: daqui pra cima, rajadas empurram pra beira.
6. Obra do Vizinho: elevador de obra que sobe e desce.
7. Tábua Bamba: tábua que gira em cima de um escorregador.
8. Portão da Dona Cleide: portão estreito e o tapete da entrega.

Móveis: sofá (normal), geladeira (alta, tomba fácil), aquário (frágil), piano (pesado).
