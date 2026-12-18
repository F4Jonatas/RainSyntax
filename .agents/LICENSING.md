# Caso de licença

Análise preliminar, não é parecer jurídico. Registrado em 2026-12-14.

## Pergunta

Como publicar o fork sob GPL v2.0 sem problema jurídico?

## Fatos verificados

| Origem | Licença | Compatível com GPL v2 | Ação |
| --- | --- | --- | --- |
| Código upstream (NS Tech Bytes / Nasir Shahbaz) | MIT | Sim | Manter o aviso MIT e o copyright |
| Rainmeter (aplicativo) | GPL v2 | Sim | Nenhuma |
| SDK de plugins do Rainmeter | GPL v2 nos cabeçalhos (exemplos: v2 ou posterior) | Sim | A extensão não usa |
| Manual do Rainmeter | CC BY-NC-SA 3.0 | Não | Não copiar textos |
| Tema (aparenta derivar do Dracula) | MIT, Dracula Theme | Sim | Adicionar atribuição e aviso MIT |
| Capturas do README (repo Projects-Templates) | Não verificada | Desconhecido | Substituir por capturas próprias |
| Ícone images/RainSyntax.png | Não verificada | Desconhecido | Substituir |

- O SDK não tem arquivo LICENSE na raiz, embora o cabeçalho do RainmeterAPI.h cite um.

## Conclusão

- A GPL do Rainmeter não cobre o manual.
- Há descrições copiadas do manual; confirmado por amostra (ValueRemainder, página Roundline).
- A cláusula NC conflita com a GPL, e a MIT do upstream não relicencia esses textos.
- Arquivos suspeitos: snippets/content/keys.json, actions.json, out/src/hoverProvider.js, autocomplete.js.

## Caminho aceito

1. Escrever descrições curtas e próprias, conferindo o comportamento no código-fonte GPL do Rainmeter. Não parafrasear o manual frase a frase.
2. No hover, apontar um link para a página do manual.
3. Se copiar trecho do código do Rainmeter ou do SDK, manter o copyright e o aviso GPL originais.
4. Opcional: pedir à equipe do Rainmeter permissão escrita para usar textos do manual.

## Plano para GPL v2.0

1. Substituir os textos do manual.
2. LICENSE: texto oficial da GPL v2.
3. Preservar o MIT original em arquivo separado (ex.: LICENSES/MIT-NSTechBytes.txt).
4. Criar THIRD-PARTY-NOTICES.md (upstream e Dracula).
5. package.json: campo license "GPL-2.0-only".
6. Cabeçalho nos arquivos modificados: SPDX "GPL-2.0-only AND MIT", copyright NS Tech Bytes e F4Jonatas.
7. Arquivos novos: SPDX "GPL-2.0-only", copyright F4Jonatas.
8. Não reivindicar copyright em arquivos sem alteração própria.

## Atenção

- Apache-2.0 é incompatível com GPL-2.0-only. Outros repositórios do mesmo autor usam Apache: não copiar deles sem checar.
- O VS Code distribuído pela Microsoft é proprietário: avaliar uma exceção de ligação para o código próprio.
- Chamar o Rainmeter.exe como processo separado não mistura as licenças.
- Trocar nome, publisher, links e rodapés de apoio do fork, mantendo os créditos.

## Situação

- GPL-2.0-only aprovada pelo dono em 2026-12-18.
- Feito: `LICENSE` (texto oficial GPL v2), `LICENSES/MIT-NSTechBytes.txt` (MIT original), `THIRD-PARTY-NOTICES.md`, campo `license` no package.json, cabeçalhos SPDX nos arquivos de `src/`.
- Pendente: textos do hover e do autocomplete ainda são do upstream (MIT) ou próprios; revisar se algum trecho veio do manual do Rainmeter (CC BY-NC-SA).

## Fontes

- https://github.com/rainmeter/rainmeter
- https://github.com/rainmeter/rainmeter-docs
- https://docs.rainmeter.net/manual/meters/roundline/
- https://github.com/rainmeter/rainmeter-plugin-sdk
- https://github.com/rainmeter/rainmeter-plugin-sdk/blob/master/API/RainmeterAPI.h
- https://github.com/dracula/visual-studio-code/
