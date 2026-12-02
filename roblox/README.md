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
├── blender/
│   ├── gerar_modelos.py      # gera todos os modelos 3D no Blender
│   └── Abismo_Assets.glb     # modelos prontos para importar no Studio
├── src/shared/               # ReplicatedStorage.Shared (servidor e cliente)
│   ├── Config/               # ⚙️ BALANCEAMENTO: mexa aqui
│   │   ├── GameConfig.luau   #   regras gerais, evento, profundidade
│   │   ├── Creatures.luau    #   todas as criaturas (valor, raridade, zona)
│   │   ├── Mutations.luau    #   mutações e chances
│   │   ├── Upgrades.luau     #   melhorias e preços
│   │   ├── Zones.luau        #   zonas, cores e atmosfera
│   │   └── Sounds.luau       #   🔊 IDs dos sons (você preenche)
│   ├── Assets.luau           # acha e encaixa os modelos do Blender
│   ├── CreatureVisuals.luau  # monta o visual das criaturas
│   ├── Remotes.luau          # comunicação cliente <-> servidor
│   ├── World.luau            # formato do fosso
│   └── Format.luau           # números no padrão BR (1.234 / 45,6K)
├── src/server/               # ServerScriptService.Server
│   ├── Main.server.luau
│   └── Services/
│       ├── WorldBuilder      # gera ilha (Terrain), mar, píer e o fosso de 2.600 m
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
        ├── IntroController       # abertura cinematográfica
        ├── AmbientController     # sombra gigante nadando embaixo do píer
        ├── SubmarineController   # pilotagem (PC, celular, controle)
        ├── AtmosphereController  # escuridão, neblina e partículas por profundidade
        ├── HUDController         # HUD, alertas, notificações, resultado
        ├── ShopController        # loja
        └── BestiaryController    # bestiário
```

**Segurança:** o servidor decide tudo (oxigênio, pressão, valor das capturas, compras).
O cliente só pilota e mostra a interface, então trapaceiros não conseguem dar pérolas a si mesmos.

---

## Modelos 3D (Blender) 🎨

Os modelos (submarino, 24 criaturas, palmeiras e rochas) são gerados pelo script
`blender/gerar_modelos.py` e já vêm prontos em **`blender/Abismo_Assets.glb`**.
Sem eles o jogo usa versões provisórias feitas de peças.

### Colocar os modelos no jogo (uma vez só)
1. No Roblox Studio, com o jogo aberto: aba **Home** (ou **Avatar**) > **Import 3D**.
2. Escolha o arquivo `Abismo_Assets.glb`.
3. Na janela do importador, deixe **"Merge meshes" / "Juntar malhas" DESLIGADO** e clique em **Import**.
4. No **Explorer**, o modelo importado aparece no Workspace com o nome `Abismo_Assets`.
   **Arraste ele para dentro de `ReplicatedStorage`** e **renomeie para `Assets`**.
5. Salve (Ctrl+S) e aperte **Play**. O jogo acha cada modelo pelo nome sozinho.

> Se as criaturas nadarem de costas, mude `AssetYawOffset` para `180` em
> `src/shared/Config/GameConfig.luau`.

### Editar os modelos no Blender
1. Abra o Blender > aba **Scripting** > **Open** > `gerar_modelos.py` > **Run Script** (▶).
2. Todos os modelos aparecem na cena, e um novo `Abismo_Assets.glb` é salvo na mesma
   pasta do seu `.blend` (salve o .blend antes) ou na sua pasta de usuário.
3. Mude cores e formas no script (lista `CREATURES` lá embaixo) ou esculpa à mão por cima.
   **Não mude os nomes dos objetos**, porque é por eles que o jogo encontra cada modelo.
4. Para atualizar no jogo: apague o `Assets` antigo do ReplicatedStorage e importe de novo.
