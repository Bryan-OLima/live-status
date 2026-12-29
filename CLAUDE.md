# Regras do projeto

## Acesso a arquivos
- **Só acesse esta pasta (`hud/`) e as subpastas dela.** Nunca leia, escreva, liste ou execute nada em pastas acima (`live/`, `POS BRYAN/`, `Downloads/`, `C:/Users/...`, `%TEMP%` etc.).
- Arquivos temporários (screenshots de teste, JSONs de backup, perfil do navegador headless) vão em `hud/.tmp/`, que está no `.gitignore`. Não use a pasta temporária do sistema nem o scratchpad.
- Imagens que o usuário colar no chat e que precisem ser salvas: peça para ele colocá-las em `hud/design/` em vez de copiá-las da pasta temporária.

## Git
- Repositório padrão: `https://github.com/Bryan-OLima/live-status.git` (remote `origin`, branch `main`).
- Commits são **somente** do usuário `bryan-olima` (configurado no `git config` local do repositório).
- **Nunca** assine commits: sem `Co-Authored-By`, sem menção ao Claude/IA na mensagem e sem assinatura GPG.

## Idioma
- Responder e documentar em português (pt-BR).

## Documentação
- `docs/SPECS_HUD.md`: o que o HUD faz.
- `docs/ARCHITECTURE_HUD.md`: decisões técnicas firmes.
- `docs/SUGGESTIONS_HUD.md`: ideias em aberto. Quando uma for aprovada, ela sai daqui e vai para SPECS ou ARCHITECTURE.
