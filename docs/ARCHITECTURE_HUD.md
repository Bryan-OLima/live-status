# Arquitetura: HUD "O que estou jogando / Setup"

Decisões técnicas firmes do HUD. Ideias e alternativas ficam em [SUGGESTIONS_HUD.md](SUGGESTIONS_HUD.md). O que o HUD faz está em [SPECS_HUD.md](SPECS_HUD.md).

---

## 1. Restrições de Hardware
* **PC Gamer (Ryzen 7 / RTX 5060 Ti / 32 GB RAM):** focado 100% em jogos. Nenhum serviço pesado roda aqui.
* **Notebook (i7 / 20 GB RAM + Windows + OBS):** centraliza placa de captura, áudio, animações e encoding. Opera perto do limite, mas tem folga para **um serviço local leve** (o do HUD). Nada além disso.
* **Controle:** outra tela/dispositivo (celular, tablet ou a interface do bot), sem Alt+Tab.

## 2. Execução local
Tudo roda **localmente no notebook**, sem depender de nuvem durante a live.

* **Serviço do HUD:** micro-servidor leve (ex.: Node.js + WebSocket/SSE) que:
  * guarda o estado atual (blocos, contadores, metas);
  * serve o overlay e expõe uma API HTTP local (ex.: `POST /contador/mortes/add`);
  * empurra as mudanças em tempo real para o overlay.
* **Overlay (OBS Browser Source):** página local, fundo transparente, que só escuta o serviço e redesenha a barra.
* **Persistência:** arquivo JSON local como fonte da verdade.

## 3. Redundância (backup)
* O estado é sincronizado com um **GitHub Gist privado** (um arquivo `hud-state.json`), via API com token pessoal.
* Sincroniza com *debounce* (ex.: 30 s após a última mudança) e ao encerrar. O histórico de versões do Gist serve como "desfazer".
* Ao iniciar, o serviço usa o JSON local. Se ele não existir, restaura do Gist.
* O backup é **assíncrono e não bloqueante**: se a internet cair, o HUD continua funcionando e sincroniza depois.

## 4. Controle
* **Painel de configuração:** página própria servida pelo serviço do HUD (autossuficiente). A interface do bot a exibe numa aba (iframe) ou como link. Assim o HUD não depende do código do bot.
* **Inicialização conjunta:** o bot (Node.js) roda no mesmo notebook; um único `npm start` sobe os dois processos juntos com `concurrently`, mantendo-os como processos separados. **Pendente:** configurar na máquina de produção. Até lá, o HUD é independente, na pasta `hud/`, com o próprio `npm start`.
* **Bot → HUD:** o bot chama a API local do HUD para disparar ações (ex.: comandos de chat).
* **Macros de teclado:** o teclado de macro fica **no notebook**, junto com o serviço. Ele dispara combinações bem específicas (ex.: `Ctrl+Alt+Shift+End`), e um ouvinte de atalhos globais dentro do próprio serviço as converte em ações (somar contador, trocar bloco etc.). O mapeamento atalho → ação é configurável.

## 5. Identidade visual
* Referência: [design/example.png](../design/example.png) (interface de outra aplicação, só como referência de estilo): pixel art, janelas com bordas laranja, fundo escuro, tons de entardecer.
* **Configuração:** [design/dashboard.png](../design/dashboard.png) (gerada no Gemini). Layout de referência: prévia ao vivo no topo, lista de slots no meio, painel "Editar bloco" à direita.
* **Overlay:** segue a mini-barra da prévia em [design/dashboard.png](../design/dashboard.png), com blocos compactos de largura ajustada ao conteúdo e altura baixa. [design/overlay.png](../design/overlay.png) vale só como referência de cores e bordas; o layout em largura total foi descartado.
* **Ícones:** folhas de sprites geradas no Gemini em [design/icons/](../design/icons/) (`sheet-geral.png`, `sheet-plataformas.png`), com fundo verde-limão. Serão recortadas em PNGs transparentes individuais.

## 6. Otimizações no OBS (Notebook)
* Configurar a *Browser Source* em **30 FPS**.
* Marcar **"Desativar fonte quando não estiver visível"**.
* Manter transições em CSS leves, sem animações contínuas pesadas. A roleta usa só `transform` (GPU) e roda apenas no momento da troca.
