# ABISMO 🌊 (jogo de Roblox)

Desça num submarino até o fundo de um oceano sem fim, capture criaturas cada vez mais
estranhas e raras, venda tudo na superfície e melhore seu submarino para ir mais fundo.

> Design completo do jogo: [GDD.md](GDD.md)

---

## Como abrir no Roblox Studio

### Jeito fácil: abrir o arquivo pronto

1. Baixe o arquivo `Abismo.rbxlx` (enviado no chat; ele também pode ser gerado com o
   comando do passo "Gerar o arquivo" abaixo).
2. Dê dois cliques nele, ou no Studio vá em **File > Open from File...**.
3. Aperte **Play** (F5). O mapa, as criaturas e a interface são gerados automaticamente.

### Jeito profissional: Rojo (sincroniza o código com o Studio em tempo real)

Use este quando a gente começar a mexer no código toda hora. Assim você não precisa
copiar arquivo por arquivo.

1. Instale o [Rojo](https://rojo.space/docs/v7/getting-started/installation/):
   o plugin no Studio e a ferramenta de linha de comando.
2. Nesta pasta (`roblox/`), rode:
   ```bash
   rojo serve
   ```
3. No Studio, abra o plugin do Rojo e clique em **Connect**.

Para gerar o arquivo `.rbxlx`:
```bash
rojo build default.project.json -o build/Abismo.rbxlx
```

---

## Para o progresso salvar no Studio

1. Publique o jogo: **File > Publish to Roblox**.
2. **Game Settings > Security > Enable Studio Access to API Services**: ligado.

Sem isso o jogo funciona normalmente, mas não salva (aparece um aviso no Output).

---

## Controles

| | PC | Celular | Controle |
|---|---|---|---|
| Mover | WASD | analógico | analógico esquerdo |
| Subir | Espaço | botão ▲ | A |
| Descer | Q ou Ctrl | botão ▼ | B |
| Capturar | segurar **E** | tocar e segurar | X |

Também dá para descer andando para frente com a câmera apontada para baixo.

---

## Estrutura do código

```
roblox/
├── default.project.json      # mapa do Rojo: pasta -> lugar no Studio
├── src/shared/               # ReplicatedStorage.Shared (servidor e cliente)
│   ├── Config/               # ⚙️ BALANCEAMENTO: mexa aqui
│   │   ├── GameConfig.luau   #   regras gerais, evento, profundidade
│   │   ├── Creatures.luau    #   todas as criaturas (valor, raridade, zona)
│   │   ├── Mutations.luau    #   mutações e chances
│   │   ├── Upgrades.luau     #   melhorias e preços
│   │   ├── Zones.luau        #   zonas, cores e atmosfera
│   │   └── Sounds.luau       #   🔊 IDs dos sons (você preenche)
│   ├── CreatureVisuals.luau  # monta o visual das criaturas
│   ├── Remotes.luau          # comunicação cliente <-> servidor
│   ├── World.luau            # formato do fosso
│   └── Format.luau           # números no padrão BR (1.234 / 45,6K)
├── src/server/               # ServerScriptService.Server
│   ├── Main.server.luau
│   └── Services/
│       ├── WorldBuilder      # gera ilha, píer e o fosso de 2.600 m
│       ├── DataService       # salvar/carregar (DataStore)
│       ├── DiveService       # mergulho, oxigênio, pressão, venda, anti-trapaça
│       ├── CreatureService   # nascimento, natação e captura das criaturas
│       ├── SubmarineBuilder  # modelo e física do submarino
│       ├── ShopService       # compra de melhorias
│       └── EventService      # evento global "Maré Vermelha"
└── src/client/               # StarterPlayerScripts.Client
    ├── Main.client.luau
    ├── UI/Kit.luau           # componentes de interface
    └── Controllers/
        ├── SubmarineController   # pilotagem (PC, celular, controle)
        ├── AtmosphereController  # escuridão, neblina e partículas por profundidade
        ├── HUDController         # HUD, alertas, notificações, resultado
        ├── ShopController        # loja
        └── BestiaryController    # bestiário
```

**Segurança:** o servidor decide tudo (oxigênio, pressão, valor das capturas, compras).
O cliente só pilota e mostra a interface, então trapaceiros não conseguem dar pérolas a si mesmos.

---

## Trocando os modelos provisórios pelos seus (Blender)

As criaturas e o submarino são montados com peças simples por enquanto. Para usar um modelo seu:

1. No Studio, crie as pastas **ReplicatedStorage > Assets > Creatures**.
2. Importe o modelo (**Avatar > Import 3D** ou **File > Import 3D**).
3. Coloque-o dentro de `Creatures` com o **nome igual ao Id** da criatura (ex: `PeixeBolha`).
4. Defina o **PrimaryPart** do modelo e deixe a frente virada para **-Z**.

O jogo usa o seu modelo automaticamente; se não achar, usa o provisório.
Os Ids estão em `src/shared/Config/Creatures.luau`.
