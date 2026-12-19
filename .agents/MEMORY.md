# Memória do agente

Ponto de entrada. Atualizar ao fim de cada tarefa. Última atualização: 2026-12-19.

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

- Prefixo `[AGENT vX.Y.Z]`; só o último número muda. Último publicado: v0.2.6; próximo: v0.2.7.
- Autor e committer: F4Jonatas (12034399+F4Jonatas@users.noreply.github.com). Nunca Claude como autor.
- Sem coautor e sem trailers (Co-Authored-By, Claude-Session).
- Só commitar e dar push com permissão do dono.
- Tudo de `.agents/` fica no repositório remoto.

## Projeto

- Fork do RainSyntax, versão 0.1.0: extensão do VS Code para skins Rainmeter (.ini, .inc, .nek).
- Upstream: https://github.com/NSTechBytes/rainsyntax (MIT, copyright 2024 NS Tech Bytes).
- Fork: https://github.com/F4Jonatas/RainSyntax. O código está em TypeScript em `src/`, compilado para `build/` (pasta temporária, ignorada pelo git; sem pasta `out/`).

## Índice

- [ANALYSIS.md](ANALYSIS.md): arquitetura, bugs e pendências técnicas (escrita antes do v0.1.1).
- [LICENSING.md](LICENSING.md): riscos de licença e plano para GPL v2.0.
- [RAINMETER-COLORS.md](RAINMETER-COLORS.md): opções de cor do Rainmeter, aprendidas da documentação.
- [SDOC-v0.1.txt](SDOC-v0.1.txt): especificação do SDoc (Skin Documentation) enviada pelo dono.
- [SDOC-NOTAS.md](SDOC-NOTAS.md): pontos a resolver no SDoc.

## Estado

- `.vscode/tasks.json`: tarefas Fast Tasks com grupos, ícones, execução da extensão, dprint e empacotamento VSIX.
- v0.1.1: tooltips das tags SDoc (`src/sdocTags.ts`) e `dprint.json`.
- v0.1.2: log do Rainmeter em Output Channel (leitura incremental) e crashes `[FATAL]` pelo Event Log do Windows.
- v0.1.3: color picker só em opções de cor reais (ver RAINMETER-COLORS.md).
- v0.1.4: tema removido.
- Ainda não feito: correção dos bugs de ANALYSIS.md, base única de opções, autocomplete e validação ampliados.
- Em estudo: navegação para a definição de variáveis (go to definition).
- v0.1.5: `.agents/` e `AGENTS.md` no repositório.
- 0.2.0 (commit do dono): versão, `.gitattributes`, `.vscode/*`.
- TypeScript: fontes em `src/`, saída `build/` (tsc, strict). `npm run package` gera o VSIX em `dist/` (versionado) e apaga `build/`.
- l10n en e pt-br: `package.nls*.json` (manifesto) e `l10n/bundle.l10n*.json` (`npm run l10n:export` gera o inglês; pt-br é manual). Descrições de chaves do hover, autocomplete e variáveis ficam em inglês.
- Sidebar (Activity Bar, container `rainsyntax`, view `rainSyntax.menu`): item Configurações (abre o painel webview `src/settingsPanel.ts`) e item Layout (inativo, ideia futura).
- Configurações centralizadas em `src/config.ts` (`rainSyntax.*`, incluindo `logPath`).
- `.vscodeignore` exclui src, .agents, node_modules; `.gitignore` ignora `node_modules/` e `build/`.
- Variáveis (`src/variables.ts`): índice de `[Variables]` do arquivo, de `@include` (resolvido com built-ins e variáveis já lidas; arquivos UTF-16 suportados) e de outros arquivos da skin (varredura da root config, cache de 5 s). Hover mostra valor, valor resolvido, definições duplicadas e link; F12 / Ctrl+clique vai à definição (e ao arquivo do `@include`). Valor efetivo = última definição lida (regra do fórum: a última declaração vence; não confirmado na documentação oficial). Built-ins têm valor real calculado a partir do caminho do arquivo, de `Rainmeter.ini` e da setting `rainmeterPath`; `#CURRENTSECTION#` vem da posição do cursor; variáveis de monitor e geometria só em runtime.
- v0.2.2/v0.2.3 (publicados): canal de log iniciado na ativação, `npm run package` remove os `.js` de `build/` (fica só o `.vsix`, versionado), `.gitattributes` com `*.vsix binary` (sem isso o `* text eol=lf` corrompe o vsix).
- Não commitado ainda: completar `#Var#`, view "Rainmeter Variables" na aba Debug (`src/variablesView.ts`), `src/optionData.ts` como fonte única (hover, autocomplete e validação), validação/formatter/hover/snippets corrigidos.
- Licença: GPL-2.0-only aplicada (LICENSE, LICENSES/, THIRD-PARTY-NOTICES.md, campo license).
- Verificação feita só com mock do VS Code e `tsc`; painel, sidebar e watcher de crash (Windows) não testados no VS Code real.

## Decisões em aberto

- GPL-2.0-only ou GPL-2.0-or-later (assumido GPL-2.0-only até confirmação).
- Novo nome, publisher e ícone do fork.
- Navegação (Outline e go to definition).
- Log: canal de saída simples (não LogOutputChannel); cada linha mantém tipo e hora do Rainmeter (`ERRO (hh:mm:ss.mmm) ...`); linhas da extensão e crashes usam o mesmo formato (`NOTE`, `WARN`, `FATAL`). Filtro por texto do painel Saída (`ERRO,WARN`, `!DBUG`).
- Outline (`src/documentSymbols.ts`): seções com as options como filhos; `[Variables]` usa o tipo variável.
- Walkthrough "Primeiros passos" (`walkthrough/*.md`, comando `rainSyntax.openWalkthrough`); o conteúdo em markdown está só em inglês.
- Botões da barra de status removidos.
- Preferência do dono: não repetir pergunta que ficou sem resposta.
- Tasks do workspace (`src/tasks.ts`): comando `rainSyntax.addTasks` insere tarefas em `.vscode/tasks.json` como texto (preserva comentários); tarefas `process` usam `${config:rainSyntax.rainmeterPath}` e `${command:rainSyntax.currentConfig}`; reiniciar/iniciar via PowerShell. Workspace detectado por `workspaceFolders`. Bang do log: `!About Log` (compatível com 4.x e 5.x). Não testado no Windows.
- Hover/tooltip de variáveis: valor em código inline; caminho existente vira link (arquivo) ou `revealFileInOS` (pasta). Outline recolhido via `configurationDefaults` por linguagem (não confirmado; senão `outline.collapseItems`).
- Log com linguagem própria `rainmeter-log` (gramática em `syntaxes/rainmeter-log.tmLanguage.json`).
- Formatador (`src/formatter.ts`, opções `rainSyntax.format.*`, página Format): padrão do dono = keys camelCase, variáveis UPPERCASE, seções flatcase, tab + `=` alinhado por seção com espaços, fórmulas `( 7.8 * #Scale# )`, 2 linhas entre seções. Só muda a caixa (nunca `_`/`-`); camel/Pascal usam o dicionário `optionData` para opções oficiais; nomes desconhecidos sem fronteira ficam como estão. Referências `#Var#` não são alteradas. Conteúdo das tasks em `tasks.json` sempre em inglês.
