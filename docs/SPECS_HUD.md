# Especificação: HUD "O que estou jogando / Setup"

Um overlay minimalista e reativo para exibir em tempo real o contexto atual da transmissão, controlado remotamente sem dar Alt+Tab.

> Como é construído: [ARCHITECTURE_HUD.md](ARCHITECTURE_HUD.md) · Ideias em aberto: [SUGGESTIONS_HUD.md](SUGGESTIONS_HUD.md)

---

## Blocos dinâmicos
A barra **não tem uma quantidade fixa de blocos**. Ela é uma lista ordenada de **posições** (slots), e cada posição contém **um ou mais blocos**:
* **1 bloco:** fixo. Esse é o padrão (rotação `none`).
* **2+ blocos:** revezam no mesmo lugar, com intervalo configurável por posição (ex.: 8 s).

**Transição "roleta":** na troca, o conteúdo atual sobe e sai pelo topo enquanto o próximo entra por baixo, como o rolo de uma caça-níquel. O movimento é vertical (`translateY`), dura ~400 ms e termina com um leve tranco/assentamento (*easing* com overshoot). O título, a imagem e o texto giram juntos, e a moldura do bloco fica parada. A largura da posição se ajusta suavemente ao novo conteúdo.

Na tela de configuração dá para adicionar/remover posições, reordená-las, mover blocos entre posições (inclusive agrupar um bloco dentro de outra posição) e ocultar blocos.

Exemplo:
```
[ Switch ]  |  [ Zelda: BotW  ⇄  🎯 Meta: Derrotar o Lynel ]  |  [ 💀 Mortes: 14 ]
   fixo              alterna a cada 8 s                           fixo
```

Exemplo visual:
`[Ícone Console/PC] Nintendo Switch OLED  |  Zelda: Breath of the Wild  |  💀 Mortes: 14  |  🎯 Meta: Derrotar o Lynel`

### Posição e tamanho da barra (configurável)
* **Âncora:** 9 posições (topo/meio/base × esquerda/centro/direita), mais um deslocamento X/Y em px para encaixar acima ou abaixo da câmera.
* **Largura:** `auto` (a barra tem o tamanho dos blocos, para pouca informação) ou `full` (100% dos 1920 px, com os blocos distribuídos, para muita informação).
* **Escala:** multiplicador do tamanho geral.

### Estrutura de um bloco
Seguindo o padrão das janelas de [design/example.png](../design/example.png), todo bloco tem:
* **Imagem** (opcional): ícone ou arte.
* **Título:** presente em todos os blocos, exceto o de plataforma.
* **Texto:** o valor exibido.
* **Ações** (opcional): lista de operações que o bloco aceita. Cada ação tem um id e pode ser disparada por um botão no painel, um atalho do teclado de macro, a API local ou o bot.

Exemplo de estado:
```json
{
  "slots": [
    { "id": "s1", "rotacao": "none", "blocos": ["plataforma"] },
    { "id": "s2", "rotacao": 8,      "blocos": ["jogo", "meta"] },
    { "id": "s3", "rotacao": "none", "blocos": ["mortes"] }
  ],
  "blocos": {
    "mortes": {
      "tipo": "contador",
      "img": "caveira.png",
      "titulo": "Mortes",
      "texto": "14",
      "visivel": true,
      "acoes": ["add", "sub", "reset", "set"]
    }
  }
}
```
Ao receber uma ação, um bloco que está em rotação pode ser trazido para a frente (ex.: `highlight`).
Disparo: `POST /blocos/mortes/acoes/add` · atalho `Ctrl+Alt+Shift+End` → `mortes.add`.

### Tipos de bloco iniciais
Cada tipo define quais ações existem e o que elas fazem.
* **Plataforma:** PC, Switch, PS4, Xbox etc. Sem título; a imagem é o ícone do console, e o bloco define a cor de destaque da barra. Ação: `set` (trocar plataforma); opcional `next` (alternar para a próxima plataforma da lista).
* **Texto:** nome do jogo, atividade, meta/desafio da run. Ação: `set`.
* **Contador:** o texto é um número. Ações: `add`, `sub`, `reset`, `set`. Pode haver vários (mortes, vitórias, tentativas…).
* Ações comuns a todos os tipos: `show`, `hide`, `highlight` (destaque visual breve, ex.: ao bater uma meta).

## Formas de Atualização
1. **Painel de controle:** dentro da interface do bot (ou link para ela), em outra tela/celular. Gerencia blocos, textos e contadores.
2. **Teclado de macro:** combinações específicas acionam ações configuráveis. Cada atalho é de um destes tipos:
   * **Único:** dispara uma ação. Ex.: `Ctrl+Alt+Shift+End` → `mortes.add`.
   * **Composto:** dispara uma lista de ações em sequência, com um nome. Ex.: "Boss derrotado" (`Ctrl+Alt+Shift+Home`) → `vitorias.add` → `tentativas.reset` → `meta.set "Próximo boss"` → `meta.highlight`.

   ```json
   "atalhos": [
     { "teclas": "Ctrl+Alt+Shift+End",  "tipo": "unico",    "acao": "mortes.add" },
     { "teclas": "Ctrl+Alt+Shift+Home", "tipo": "composto", "nome": "Boss derrotado",
       "acoes": ["vitorias.add", "tentativas.reset", "meta.set:Próximo boss", "meta.highlight"] }
   ]
   ```
3. **API HTTP local:** a mesma usada pelo painel e pelas macros, disponível para outras integrações (ex.: o próprio bot).

## Próximos Passos
1. Definir o formato do estado (JSON) e os tipos de bloco.
2. Construir o serviço local + overlay.
3. Construir o painel e integrá-lo à interface do bot.
4. Configurar as macros e o backup online.
