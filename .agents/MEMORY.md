# Memória do agente

Ponto de entrada. Atualizar ao fim de cada tarefa. Última atualização: 2026-12-15.

## Regras do dono (F4Jonatas)

Obrigatórias. Seguir à risca em todas as respostas.

- Responder somente depois de terminar.
- Respostas diretas, sem explicações longas, salvo se exigido.
- Não gerar scripts, código inline nem arquivos sem permissão prévia.
- Em toda resposta ou mensagem, pedir a permissão de código com SIM ou NÃO.
- Sem permissão prévia, também não:
  - gerar arquivos .patch ou .diff
  - gerar arquivos zip
  - executar comandos git nos repositórios do dono
- Licença dos scripts: GPL v2.0, documentada em cada arquivo.
- Copyright do dono: "F4Jonatas".
- Ao usar arquivos ou trechos de outras licenças, verificar licença e copyright e resolver o conflito antes.
- Comentários em scripts: sempre em inglês.
- Estilo de comentários:
  - Lua: LDoc
  - JS/TS: JSDoc
  - C/C++: Doxygen
  - Python: Epytext
  - Kotlin: KDoc
- Indentação: tabs. Apenas .md e .yaml usam 2 espaços.
- Formatadores: Ruff (Python), ktfmt (Kotlin), ESLint (JS/TS). O projeto usa dprint (dprint.json).

## Commits

- Prefixo `[AGENT vX.Y.Z]`; só o último número muda. Último: v0.1.4.
- Autor e committer: F4Jonatas (12034399+F4Jonatas@users.noreply.github.com). Nunca Claude como autor.
- Sem coautor e sem trailers (Co-Authored-By, Claude-Session).
- Só commitar e dar push com permissão do dono.
- Tudo de `.agents/` fica no repositório remoto.

## Projeto

- Fork do RainSyntax, versão 0.1.0: extensão do VS Code para skins Rainmeter (.ini, .inc, .nek).
- Upstream: https://github.com/NSTechBytes/rainsyntax (MIT, copyright 2024 NS Tech Bytes).
- Fork: https://github.com/F4Jonatas/RainSyntax. O código está em JavaScript dentro de `out/`.

## Índice

- [ANALYSIS.md](ANALYSIS.md): arquitetura, bugs e pendências técnicas (escrita antes do v0.1.1).
- [LICENSING.md](LICENSING.md): riscos de licença e plano para GPL v2.0.
- [RAINMETER-COLORS.md](RAINMETER-COLORS.md): opções de cor do Rainmeter, aprendidas da documentação.
- [SDOC-v0.1.txt](SDOC-v0.1.txt): especificação do SDoc (Skin Documentation) enviada pelo dono.
- [SDOC-NOTAS.md](SDOC-NOTAS.md): pontos a resolver no SDoc.

## Estado

- `.vscode/tasks.json`: tarefas Fast Tasks com grupos, ícones, execução da extensão, dprint e empacotamento VSIX.
- v0.1.1: tooltips das tags SDoc (`out/src/sdocTags.js`) e `dprint.json`.
- v0.1.2: log do Rainmeter em Output Channel (leitura incremental) e crashes `[FATAL]` pelo Event Log do Windows.
- v0.1.3: color picker só em opções de cor reais (ver RAINMETER-COLORS.md).
- v0.1.4: tema removido.
- Ainda não feito: correção dos bugs de ANALYSIS.md, base única de opções, autocomplete e validação ampliados.
- Em estudo: navegação para a definição de variáveis (go to definition).
- Em reflexão (dono): reescrever o projeto em TypeScript.

## Decisões em aberto

- GPL-2.0-only ou GPL-2.0-or-later (assumido GPL-2.0-only até confirmação).
- Novo nome, publisher e ícone do fork.
- Navegação (Outline e go to definition).
