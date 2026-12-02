# ABISMO: Documento de Design

## A ideia em uma frase
Um jogo de mergulho com submarino em que **cada metro mais fundo é mais escuro, mais
perigoso e mais valioso**, e você sempre quer fazer "só mais um mergulho".

## Por que vicia (os ganchos)

| Gancho | Como aparece no jogo |
|---|---|
| **Loop curto e claro** | Mergulhar → capturar → voltar → vender → melhorar → mergulhar mais fundo. Cada ciclo leva de 1 a 3 minutos. |
| **Risco x recompensa** | Ficar mais tempo rende mais, mas se o oxigênio acabar ou o casco implodir **você perde tudo que estava no porão**. |
| **Mistério** | O fundo é escuro de verdade. Você não sabe o que existe na próxima zona até chegar lá. |
| **Coleção** | Bestiário com 24 espécies × 4 mutações. Primeira captura de cada espécie dá bônus. |
| **Raridade visível** | Mutações (Brilhante, Dourada, Fantasma, Cristal) aparecem **antes** da captura: dá para ver uma criatura dourada brilhando no escuro e correr atrás dela. |
| **Evento de servidor** | A cada 45 min vem a **Maré Vermelha** (10 min): mutações 3x, capturas valendo 1,5x e uma criatura lendária exclusiva. Todo mundo corre para a água ao mesmo tempo. |
| **Progressão de poder** | 5 melhorias com níveis. O Casco é a "chave" de cada zona nova. |
| **Botão "MERGULHAR DE NOVO"** | Na tela de resultado. Zero atrito para começar o próximo ciclo. |

## Zonas

| Zona | Profundidade | Clima | Destaques |
|---|---|---|---|
| Recife Raso | 0–150 m | colorido, ensolarado | tutorial natural |
| Floresta de Kelp | 150–400 m | verde, algas altas | Tartaruga-Anciã (Épica) |
| Zona do Crepúsculo | 400–800 m | azul, primeiras luzes | Medusa-Aurora, Enguia-Rubi (evento) |
| Zona da Meia-Noite | 800–1300 m | escuro total, cogumelos neon | Lula-Titã (Lendária) |
| O Abismo | 1300–2000 m | roxo/preto, ossadas gigantes | Leviatã-Bebê |
| A Fenda Cristalina | 2000–2600 m | cristais brilhantes | **Coração-do-Abismo (Mítico)** |

## Economia (valores iniciais, fáceis de ajustar em `Config/`)

- Primeiro mergulho: aproximadamente 30 a 60 pérolas.
- A primeira melhoria custa 100 a 150 pérolas, ou seja, 2 a 3 mergulhos.
- Cada zona nova vale de 3 a 5 vezes mais que a anterior.
- Mutações multiplicam o valor: Brilhante x3 (1 em 12), Dourada x8 (1 em 60),
  Fantasma x25 (1 em 250) e Cristal x100 (1 em 1.200).

## Roteiro de desenvolvimento

### ✅ Fase 1: Protótipo jogável (pronto)
- Mapa gerado por código: ilha, píer e fosso de 2.600 m com 6 zonas decoradas
- Submarino pilotável (PC, celular e controle) com holofote e bolhas
- Oxigênio, pressão do casco, perda da carga ao falhar
- 24 criaturas, 6 raridades, 4 mutações visíveis
- Loja com 5 melhorias, bestiário, salvamento (DataStore)
- Evento global Maré Vermelha
- HUD completo: medidor de profundidade, alertas, notificações, resultado do mergulho
- Atmosfera que escurece por zona, neve marinha, iluminação Future
- Anti-trapaça básico (servidor valida velocidade, distância, compras)

### 🔜 Fase 2: Visual profissional (com o Blender)
- Modelos 3D das criaturas e do submarino (scripts de Blender fornecidos por mim)
- Animações de nado (Animation Editor ou ossos no Blender)
- Sons e música
- Ícone e thumbnails do jogo
- Interface com ícones desenhados em vez de emojis

### 🔜 Fase 3: Retenção e social
- **Aquário pessoal** na ilha para exibir criaturas raras (outros jogadores visitam)
- **Recompensa diária** com sequência (dia 1 a 7)
- **Missões** ("capture 3 criaturas Raras", "chegue a 800 m")
- **Renascer** (reset com bônus permanente de valor)
- Placar global: mais fundo / mais rico / mais mutações
- Troca de criaturas entre jogadores

### 🔜 Fase 4: Monetização (justa, sem pay-to-win pesado)
- Game Pass: Porão Duplo, Holofote Dourado (cosmético), +1 Sorte de Mutação
- Produto: Recarga de Oxigênio no meio do mergulho
- Skins de submarino
- Servidores privados

## O que mais traz jogadores no Roblox (fora do código)
1. **Ícone e thumbnail**: é o que faz a pessoa clicar. Um submarino iluminando uma criatura gigante no escuro.
2. **Nome**: algo como "🌊 ABISMO [MARÉ VERMELHA]" com emoji e o nome do evento atual.
3. **Atualizações semanais**: o algoritmo favorece jogos que atualizam sempre.
4. **Primeiros 30 segundos**: o jogador precisa estar debaixo d'água em menos de 30 s.
5. **Anúncios e YouTubers**: um pouco de Robux em anúncios no lançamento ajuda a pegar tração.
