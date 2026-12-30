# Sugestões: HUD "O que estou jogando / Setup"

Ideias ainda não decididas **que pertencem a este projeto (HUD)**. Quando uma for aprovada, ela passa para [ARCHITECTURE_HUD.md](ARCHITECTURE_HUD.md) ou [SPECS_HUD.md](SPECS_HUD.md).

As sugestões do ecossistema estão divididas em três arquivos, com numeração única (#N) compartilhada:
* **HUD** (este arquivo): o que é implementado no serviço/overlay/painel do HUD.
* **Bot:** [SUGGESTIONS_BOT.md](SUGGESTIONS_BOT.md): ideias implementadas no bot, que só usam a API do HUD.
* **Outros:** [SUGGESTIONS_OTHER.md](SUGGESTIONS_OTHER.md): projetos paralelos ou outras interfaces.

Novas ideias recebem o próximo número livre (o maior atual é #24); números não são reaproveitados.

---

## Perguntas em aberto
_Nenhuma no momento._

## Fundamentos técnicos (pré-requisitos de várias ideias)
Peças de base do HUD que destravam várias sugestões, inclusive do bot. Vale fazê-las primeiro.

* **F1. Blocos temporários na API:** criar, atualizar e remover blocos com tempo de vida (ex.: `POST /api/temporarios`, com expiração opcional).
  * Usado por: #3, #5, #6, #11, #14 (bot).
* **F2. Bot avisado das ações do HUD:** o stream `/api/events` já existe; falta, opcionalmente, um webhook configurável por ação. O consumo fica no bot.
  * Usado por: #5, #11, #18 (bot).
* **F3. Histórico de eventos:** o HUD registra cada ação com horário (sessão atual) e acumula por jogo (entre lives), expondo isso pela API.
  * Usado por: #4, #20 (HUD); #9, #17, #18 (bot); #23 (outros).

---

## 1. Temas sazonais
* Um seletor de tema na configuração troca a paleta e as bordas da barra (padrão entardecer, noite azul, Halloween, Natal) sem mexer nos blocos.
* Implementação: conjuntos de variáveis CSS (`--orange`, `--brown` etc.) por tema, salvos em `layout.tema`.

## 2. Novos tipos de bloco
* **Cronômetro / splits:** tempo da run com ações `start`, `pause`, `reset` e `split` (o macro marca cada split).
* **Barra de progresso:** meta numérica com barra pixelada (ex.: `Corações: 7/13`), com ações `add`, `sub` e `set`.
* **Destaque do chat:** ex.: "melhor amigo da live", com dados enviados pelo bot.
* **Termômetro de hype:** medidor pixelado; o bot mede a taxa de mensagens/emotes e atualiza o bloco pela API.

## 4. Animação de recorde
* Quando um contador bate o melhor valor histórico (ex.: menos mortes num boss, maior sequência de vitórias), o bloco ganha uma animação dourada especial.
* Depende de F3.

## 20. Modo "jogo novo" (presets por jogo)
* Um preset por jogo guarda a plataforma, os blocos, os ícones, as metas e os contadores; ao escolher um preset (painel ou macro), o HUD troca tudo de uma vez.
* Ao voltar a um jogo, os totais acumulados já aparecem (F3).
* **Fora do HUD:** atualizar título/categoria na Twitch (bot) e trocar a cena do OBS (obs-websocket) — o HUD só emite o evento de troca de preset.

## 22. Atalhos condicionais (automações)
* Regras simples montadas na configuração, sem código: "**se** `mortes` chegar a 10, **então** `meta.set:Pausa para respirar` + `meta.highlight`".
* Gatilhos: valor de contador, troca de plataforma/jogo, horário da live. Ações: as mesmas dos atalhos compostos.

## 24. Captura global de teclas (teclado de macro)
Pendente: hoje os atalhos só disparam pelo botão "testar" ou por `POST /api/atalhos/:id/run`. Falta o serviço escutar as teclas com o jogo em foco.

* **Opção A (recomendada): `uiohook-napi` dentro do serviço.**
  * Biblioteca Node com hook global de teclado do Windows e binários pré-compilados (sem ferramentas de build).
  * O serviço lê `state.atalhos` e reage na hora a mudanças feitas na configuração, sem reiniciar.
  * Interruptor na aba Atalhos para ligar/desligar a captura.
  * Tudo continua no mesmo `npm start`.
* **Opção B: script AutoHotkey gerado pelo HUD.**
  * O HUD gera um `.ahk` com os atalhos; cada tecla chama a API local.
  * Muito confiável no Windows, mas é mais um processo e precisa ser regenerado a cada mudança.
* **Cuidados (as duas opções):**
  * Jogo rodando como administrador exige o serviço também como administrador.
  * Jogos com anti-cheat podem bloquear hooks globais; nesse caso, o software do próprio teclado de macro pode chamar a URL da API diretamente.

---

## Alternativas descartadas
* **Firebase como ponte em tempo real + hospedagem Netlify/Vercel:** trocado pela execução local. Pode voltar só como destino de backup.
