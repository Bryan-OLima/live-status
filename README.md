# live-status — HUD "O que estou jogando / Setup"

Serviço local que mostra a barra de contexto da live (plataforma, jogo, meta, contadores) como Browser Source no OBS. É controlado por uma tela de configuração, pela API HTTP ou por atalhos.

Documentação: [docs/SPECS_HUD.md](docs/SPECS_HUD.md) · [docs/ARCHITECTURE_HUD.md](docs/ARCHITECTURE_HUD.md) · [docs/SUGGESTIONS_HUD.md](docs/SUGGESTIONS_HUD.md)

## Rodar
```
npm install      # só na primeira vez (ferramenta de ícones)
npm start
```
* Configuração: http://localhost:3838/config.html
* Overlay (OBS → Browser Source, 1920×1080, 30 FPS): http://localhost:3838/overlay.html

Para usar outra porta, defina a variável `HUD_PORT`. O estado fica salvo em `data/state.json`.

## API
| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/state` | estado atual |
| PUT | `/api/state` | substitui o estado inteiro |
| POST | `/api/blocos/:id/acoes/:acao` | dispara uma ação, com body opcional `{ "valor": ... }` |
| POST | `/api/atalhos/:id/run` | executa um atalho configurado |
| POST | `/api/reset` | volta ao estado padrão |
| GET | `/api/events` | stream em tempo real (SSE) |

Exemplo: `curl -X POST localhost:3838/api/blocos/mortes/acoes/add`

## Ícones
As folhas de sprites ficam em `design/icons/`. O comando `npm run icons` recorta cada folha em PNGs transparentes e os salva em `public/icons/`.

## Integração com o bot
O bot (Node.js) e o HUD rodam no mesmo notebook, como **processos separados**. A integração tem três partes, e todas são feitas **no projeto do bot**. O HUD não precisa de nenhuma mudança.

### 1. Subir os dois com um único `npm start`
No projeto do bot:
```
npm install -D concurrently
```
No `package.json` do bot, troque o script `start` (ajuste o comando do bot e o caminho até a pasta do HUD):
```json
"scripts": {
  "start": "concurrently -n bot,hud -c yellow,magenta \"node index.js\" \"npm --prefix ../live-status start\""
}
```
* `--prefix` aponta para a pasta deste repositório, relativa à pasta do bot.
* Se a porta 3838 estiver ocupada, defina outra: `"cross-env HUD_PORT=3900 npm --prefix ../live-status start"` (requer `cross-env`), ou crie o script `start:hud` no próprio HUD.
* Antes, rode `npm install` uma vez dentro da pasta do HUD (só é necessário para `npm run icons`; o servidor não tem dependências).

### 2. Painel do HUD dentro da interface do bot
O painel é uma página autossuficiente servida pelo HUD:
* Como aba: `<iframe src="http://localhost:3838/config.html" style="width:100%;height:100%;border:0"></iframe>`
* Ou como link: `http://localhost:3838/config.html`

Pelo celular, troque `localhost` pelo IP do notebook na rede local (ex.: `http://192.168.0.180:3838/config.html`).

### 3. Bot disparando ações no HUD (ex.: comandos de chat)
```js
const HUD = process.env.HUD_URL || 'http://localhost:3838';

async function hudAcao(bloco, acao, valor) {
  try {
    await fetch(`${HUD}/api/blocos/${bloco}/acoes/${acao}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ valor }),
    });
  } catch { /* HUD fora do ar não deve derrubar o bot */ }
}

// !mortes      -> hudAcao('mortes', 'add')
// !jogo Hades  -> hudAcao('jogo', 'set', 'Hades')
// atalho       -> fetch(`${HUD}/api/atalhos/boss/run`, { method: 'POST' })
```
Os ids dos blocos e as ações disponíveis aparecem na tela de configuração (painel "Editar bloco") e em `GET /api/state` / `GET /api/tipos`.

### Checklist
- [ ] `concurrently` instalado no bot e script `start` atualizado
- [ ] `npm start` no bot sobe os dois (logs `[bot]` e `[hud]`)
- [ ] `http://localhost:3838/overlay.html` adicionado no OBS (Browser Source 1920×1080, 30 FPS)
- [ ] Aba/link do painel na interface do bot
- [ ] Comandos do bot chamando a API

## Pendente
* Captura global de teclas (teclado de macro): será feita na máquina de produção.
* `npm start` conjunto com o bot (`concurrently`): também na máquina de produção.
* Backup no GitHub Gist.
