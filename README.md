# Voltamos Tarde

Jogo de terror psicológico em primeira pessoa, em português, para navegador. Feito para iPad com a tela deitada; também roda no computador.

**Aviso:** `js/roteiro.js` e `tools/` contam a história e os sustos. Jogue antes de abrir.

## Como jogar

| Ação | iPad | Computador |
| --- | --- | --- |
| Andar | arraste o polegar no lado esquerdo | WASD |
| Correr | empurre até a borda do círculo | Shift |
| Olhar | arraste no lado direito | arraste o mouse |
| Interagir | toque no botão que aparece | E ou espaço |

Dura de 10 a 15 minutos. Use fones. O progresso fica salvo por partes no próprio navegador.

## Rodar no computador

```
python3 tools/servidor.py 8000 .
```

Abra `http://127.0.0.1:8000`. Abrir o `index.html` direto do disco não funciona.

## Como é feito

- `js/motor.js`: imagem (Three.js) com luz pré-calculada e lanterna com sombra em tempo real
- `js/som.js`: som 3D, com paredes e portas abafando
- `js/jogo.js`: jogador, controles e objetos
- `tools/`: scripts em Python que geram cenário, texturas, luz e sons, tudo criado do zero

A resolução se ajusta sozinha se o aparelho não acompanhar. Three.js é distribuído sob licença MIT (`js/lib/LICENSE-three.txt`).
