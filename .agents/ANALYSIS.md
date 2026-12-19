# Análise técnica

Baseada em leitura estática dos arquivos enviados. Nada foi executado.

## Arquitetura

- JavaScript puro em out/ (não há src/ nem etapa de build).
- out/extension.js: ativação e registro dos provedores.
- out/src/:
  - autocomplete.js: sugestões de valores após "="
  - hoverProvider.js: textos de ajuda
  - validation.js: diagnósticos
  - formatter.js: formatação
  - colorFunctions.js: seletor de cores
  - sectionFoldingProvider.js: dobra de seções
  - autorefresh.js: atualiza o Rainmeter ao salvar
  - settings.js e webviewContent.js: comandos e tela de configurações
  - logViewer.js: visualizador do Rainmeter.log
- snippets/, syntaxes/, themes/, language-configuration.json.
- Sem testes, sem ESLint, sem dependências declaradas. package-lock.json veio vazio.

## Segurança (descartado pelo dono em 2026-12-14: risco aceito)

- rainSyntax.rainmeterPath não tem escopo "machine": um workspace confiável pode apontar para outro executável, que roda ao salvar. Usar também execFile no lugar de exec.
- webviewContent.js: o caminho entra no HTML sem escape; sem CSP.
- logViewer.js: caminho do log sem escape, "&" não escapado, sem CSP.

## Bugs

### autocomplete.js

- hasAssignedValue recebe "chave=" e acrescenta outro "=": a proteção nunca funciona.
- FontWeight e MouseActionCursor nunca sugerem (comparação com maiúsculas contra texto minúsculo).
- Erros de chave ou valor: "backgroundmose", "defaultsnappedges", "Boder", "Power".
- Valores errados: StringAlign (ex.: TopLeft), ImageCrop, BitmapDigits, BitmapExtend, BitmapZeroFrame, ImageRotate.
- Lista de Plugin repete tipos de Measure; "Time" duplicado.

### validation.js

- Digitar "@include" sem "=" gera TypeError.
- Só valida ao editar, não ao abrir; diagnósticos não são limpos ao fechar.
- Exige [Rainmeter] e [Variables] também em .inc.
- Faltam MiddleMouseUpAction e MiddleMouseDownAction.
- Chaves antes de "Meter=" não são validadas.
- Duplicatas diferenciam maiúsculas; o Rainmeter não.
- "Circular include" só detecta include repetido no mesmo arquivo.

### formatter.js

- Altera comentários que contêm "=".
- Remove linhas em branco internas e separa o comentário de cabeçalho da sua seção.

### colorFunctions.js e extension.js

- Qualquer trio de números ou sequência de 6 caracteres hex vira cor.
- extension.js chama registerColorProvider com assinatura errada; o registro válido é o efeito colateral em colorFunctions.js.
- O comando rainSyntax.formatRainmeterFile não está declarado no package.json.

### hoverProvider.js

- "#@#" e variáveis "@N" nunca correspondem (falta "@" na expressão regular).
- Chaves duplicadas (Antialias e variáveis @N).
- Busca diferencia maiúsculas.

### Snippets e gramática

- meters.json: Ellipse, Line, Arc e Curve usam "Shape=Rectangle"; FontColor, FontWeight e outros sem "=".
- snippets.code-snippets: tabstop 4 repetido (DynamicWindowSize e Name).
- tmLanguage: ";" no meio da linha é pintado como comentário.

### Outros

- autorefresh.js: no modo "specific", salvar .inc ou .nek atualiza tudo.
- logViewer.js: recria o HTML a cada segundo (perde a rolagem; índice de cópia pode mudar).
- package.json: "onSaveTextDocument" não é um evento de ativação válido; falta o campo "license".
- A associação de todo .ini ao Rainmeter gera falsos erros em outros projetos.
- README anuncia recursos que não existem (paleta de cores, snippets e regras personalizáveis).

## Estado em 2026-12-19

- Corrigidos (autocomplete, validação, formatter, hover, snippets de Shape, tabstops, gramática, comando de formatação, license, README).
- Fonte única: `src/optionData.ts` (hover, autocomplete e validação).
- Não corrigidos: modo "specific" ao salvar .inc/.nek (atualiza tudo, pode ser intencional); associação de todo .ini ao Rainmeter; validação de meters além de String e Image.

## Melhorias propostas (em ordem)

1. Corrigir bugs: autocomplete, "@include", formatter, ";" na gramática, snippets de Shape e achados adicionais.
2. Fonte única de dados das opções, usada por hover, autocomplete, validação e snippets. Hoje estão repetidas; isso também concentra a reescrita dos textos.
3. Estrutura de tópicos das seções (DocumentSymbolProvider).
4. Ir para definição de #Variável#, MeterStyle e MeasureName.
5. Autocomplete de nomes de chaves, variáveis (incluindo @include) e seções.
6. Validação para todos os tipos de meter e measure, considerando MeterStyle.
7. Cor apenas em chaves de cor, com suporte a RRGGBBAA.
8. Log viewer observando o arquivo, sem recriar o HTML.
9. (Removido como melhoria.) Tabs e ESLint valem como regra para o código gerado.

## Decisões do dono

- Aprovado: correção dos bugs.
- Aprovado: base única de opções.
- Aprovado, se viável (é viável): autocomplete e validação ampliados. Limite: valores criados em tempo de execução não são previsíveis.
- Pendente: navegação (lista de seções e ir para definição), em explicação.
- Descartado: item de segurança e item de qualidade (assunto de desenvolvedor).
- Ainda sem autorização para gerar código.

## Achados adicionais

- hoverProvider.js: "[!Refresh]" é mostrado como seção personalizada.
- hoverProvider.js: responde em comentários e valores; chaves numeradas (Shape2, MeasureName2) sem hover.
- autocomplete.js: sugere "Net" (inválido); faltam NetIn, NetOut, NetTotal, PhysicalMemory, SwapMemory.
- autocomplete.js: itens de InlineSetting inserem o texto explicativo no arquivo.
- bangs.json: PauseMeasure e PauseMeasureGroup sem "!".
- colorFunctions.js: alteração de opacidade no seletor é descartada.
- logViewer.js: "Clear Logs" apaga sem confirmação.
- webviewContent.js: cada clique abre um novo painel.
- Divergências entre arquivos: StringCase "Proper" x "Power"; StringEffect "Border" x "Boder".

## Validação de qualidade (por leitura, nada executado)

- Nenhum .js usa tabs; sectionFoldingProvider.js usa 4 espaços, os demais 2.
- Sem ESLint, testes, dependências ou campo license.
- ESLint deve acusar chaves duplicadas (hoverProvider.js) e variáveis sem uso (autorefresh.js, formatter.js).

## A verificar

- Codificação real do Rainmeter.log (o código lê como UTF-8).
- Conteúdo e origem de images/RainSyntax.png (não enviado).
