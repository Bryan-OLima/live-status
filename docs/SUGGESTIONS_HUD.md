# Sugestões: HUD "O que estou jogando / Setup"

Ideias e alternativas ainda não decididas. Quando uma for aprovada, ela passa para [ARCHITECTURE_HUD.md](ARCHITECTURE_HUD.md) ou [SPECS_HUD.md](SPECS_HUD.md).

As sugestões são numeradas (#N) para facilitar a referência. Novas ideias recebem o próximo número livre; números não são reaproveitados.

---

## Perguntas em aberto
_Nenhuma no momento._

## Fundamentos técnicos (pré-requisitos de várias ideias)
Peças de base que destravam várias sugestões abaixo; vale fazê-las primeiro.

* **F1. Blocos temporários na API:** criar, atualizar e remover blocos com tempo de vida (ex.: `POST /api/temporarios`, com expiração opcional).
  * Usado por: #3, #5, #6, #11, #14.
* **F2. Bot avisado das ações do HUD:** o bot escuta o stream `/api/events` (já existe) ou recebe um webhook a cada ação.
  * Usado por: #5, #11, #18.
* **F3. Histórico de eventos:** registrar cada ação com horário (sessão atual) e acumular por jogo (entre lives).
  * Usado por: #4, #9, #17, #18, #20, #23.

---

## HUD e overlay

### 1. Temas sazonais
* Um seletor de tema na configuração troca a paleta e as bordas da barra (padrão entardecer, noite azul, Halloween, Natal) sem mexer nos blocos.
* Implementação: conjuntos de variáveis CSS (`--orange`, `--brown` etc.) por tema, salvos em `layout.tema`.

### 2. Novos tipos de bloco
* **Cronômetro / splits:** tempo da run com ações `start`, `pause`, `reset` e `split` (o macro marca cada split).
* **Barra de progresso:** meta numérica com barra pixelada (ex.: `Corações: 7/13`), com ações `add`, `sub` e `set`.
* **Destaque do chat:** ex.: "melhor amigo da live", com dados vindos do bot.
* **Termômetro de hype:** medidor pixelado que sobe quando o chat acelera ou quando muitos mandam o mesmo emote (ex.: "KEKW"). O bot mede a taxa de mensagens e atualiza o bloco pela API.

### 3. Objetivo coletivo com pontos do canal
* Meta coletiva da live alimentada por **resgates de pontos do canal** (ex.: "Força para o boss: 3.200 / 10.000 pontos").
* Bloco com barra de progresso no HUD; ao completar, dispara uma recompensa (ex.: animação, desafio, bônus).
* Requer o bot escutar os resgates da Twitch (EventSub) e atualizar o bloco. Depende de F1 e do tipo "barra de progresso" (#2).

### 4. Animação de recorde
* Quando um contador bate o melhor valor histórico (ex.: menos mortes num boss, maior sequência de vitórias), o bloco ganha uma animação dourada especial.
* Depende de F3.

### 5. Enquetes e palpites no overlay
* O bot já tem o comando de enquete: o resultado aparece como um **bloco temporário** na barra (ex.: `Vai passar do Lynel? SIM 70% · NÃO 30%`), atualizando ao vivo e sumindo ao encerrar.
* Palpites ligados ao contador: "quantas mortes até o boss?". Quando a meta for concluída, o bot anuncia quem chegou mais perto.
* Depende de F1 e F2.

### 6. O chat altera o jogo (desafios)
* Viewers resgatam desafios com pontos do canal (ex.: "sem curar por 5 min", "só espada de madeira").
* O desafio vira um **bloco temporário com contagem regressiva** no HUD e some ao terminar.
* Depende de F1.

---

## Bot e IA

### 7. Comandos de chat para moderadores
* Comandos exclusivos para moderadores (`!jogo`, `!mortes`), via o bot chamando a API local.

### 8. Mensagens rotativas do bot
* O bot envia recados periódicos no chat (ex.: "Siga no Insta", "Discord: link", "Use !contexto"), com intervalo configurável e sem repetir em sequência.
* Opcional: também aparecer num slot rotativo do HUD.

### 9. `!contexto` para quem chega
* Um viewer digita `!contexto`, e o bot junta o estado do HUD (jogo, meta, contadores) com o histórico da sessão e pede ao Gemini um resumo curto. Ex.: "Tá no Zelda há 1h, tentando derrotar o Lynel, já morreu 14 vezes."
* Depende de F3.

### 10. `!dica` sem spoiler
* O bot busca uma dica sem spoiler para o ponto atual do jogo, usando o jogo e a meta do HUD como contexto para a IA.
* O chat decide se quer ajudar; pode ter limite de uso (cooldown) para não estragar o desafio.

### 11. Narrador de mortes
* A cada `mortes.add`, o bot gera uma frase com IA usando as personas que já tem (ex.: "Narrador sarcástico", "Velho rabugento") e manda no chat.
* Opcional: a frase também aparece por alguns segundos no HUD (F1).
* Depende de F2.

### 12. Resumo para moderadores
* Comando exclusivo para mods: o bot resume quem está causando problema e o que já foi decidido (avisos, timeouts), para os mods se alinharem.

---

## Comunidade

### 13. Recompensa por presença
* O bot conta as lives seguidas que cada viewer assistiu e dá selos de presença.
* Boas-vindas personalizadas: "Terceira live seguida do mari_souls! 🔥".
* Pode alimentar o mural da live (#23) e o ranking de "melhores amigos" que o bot já tem.

### 14. Votação do próximo jogo
* Backlog de jogos pendentes votado pelo chat via bot, com o resultado num bloco temporário (F1).
* O vencedor já vira o bloco "Jogo" da próxima live.

### 15. Mini-game no chat durante a pausa
* Enquanto a tela de pausa estiver no ar, o bot roda um quiz rápido sobre o jogo atual, com perguntas geradas pela IA e pontuação.
* Encerra automaticamente quando a pausa termina.

### 16. Clube do jogo
* Viewers que também jogam o jogo atual se registram com `!tambemjogo`.
* O bot conecta essas pessoas no Discord (ex.: cargo ou canal temporário por jogo).

---

## Histórico e conquistas

### 17. Histórico por jogo entre lives
* Contadores e tempo acumulados **por jogo**, ao longo de todas as lives. Ex.: no bloco, `Mortes: 14 (total: 203)`; no chat, `!stats zelda`.
* Persistência junto com o backup no GitHub Gist. Depende de F3.

### 18. Conquistas do canal
* Marcos desbloqueáveis calculados a partir do histórico: "100 mortes no mesmo jogo", "primeira live no Switch 2", "boss na primeira tentativa".
* Ao desbloquear, aparece um pop-up pixel no overlay e o bot anuncia no chat.
* Depende de F2, F3 e #17.

### 19. Conquistas reais dos jogos
* Integração com **RetroAchievements** (retrô/recomp) e **Steam** (PC): conquistas desbloqueadas aparecem automaticamente no HUD.
* Funcionaria por polling leve das APIs, com o bloco ou pop-up disparado pelo serviço local.

---

## Operação

### 20. Modo "jogo novo" (presets por jogo)
* Um preset por jogo guarda a plataforma, os blocos, os ícones, as metas e os contadores.
* Ao escolher um preset (painel ou macro), o HUD troca tudo de uma vez, o bot atualiza o título e a categoria da live na Twitch e o OBS troca para a cena do jogo (via obs-websocket).
* Combina com o histórico por jogo (#17): ao voltar a um jogo, os totais acumulados já aparecem.

### 21. Checklist pré-live
* Uma tela no painel (celular) que verifica antes de abrir a live: OBS conectado, microfone com sinal, bot online, HUD respondendo e cota do Gemini/Groq disponível.
* Cada item fica verde ou vermelho; quando tudo estiver verde, aparece "pronto para abrir".

### 22. Atalhos condicionais (automações)
* Regras simples montadas na configuração, sem código: "**se** `mortes` chegar a 10, **então** `meta.set:Pausa para respirar` + `meta.highlight`".
* Gatilhos: valor de contador, troca de plataforma/jogo, horário da live. Ações: as mesmas dos atalhos compostos.

### 23. Agenda das lives e mural (interface)
* Tela na interface para cadastrar a agenda (dias, horários, jogos).
* Ao salvar, publica automaticamente em dois lugares: um **"blog"/página pública** do canal e o **Discord** (mensagem fixada/atualizada num canal de agenda).
* O bot pode responder `!agenda`, e a tela de pausa pode mostrar a próxima live.
* **Mural da live:** a mesma página pública também mostra as conquistas do canal (#18), as estatísticas por jogo (#17) e um resumo das últimas lives.

---

## Alternativas descartadas
* **Firebase como ponte em tempo real + hospedagem Netlify/Vercel:** trocado pela execução local. Pode voltar só como destino de backup.
