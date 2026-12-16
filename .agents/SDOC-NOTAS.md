# SDoc: notas

Base: [SDOC-v0.1.txt](SDOC-v0.1.txt). Nome atual: SDoc (Skin Documentation); o texto da especificação ainda usa "RDoc". Os tooltips das tags já existem em `out/src/sdocTags.js`.

## Resolver antes de implementar

1. Posição do bloco @section: os princípios e a seção 3 colocam antes de "[Nome]"; o exemplo da seção 10 coloca depois.
2. Ordem das tags: o texto aceita qualquer ordem; a gramática exige ordem fixa.
3. @depends: o exemplo usa "[lua]" e quebra linha; a gramática não permite.
4. "@option Fake Paths (...)" não é um nome nem um intervalo válido (regra 8.9).
5. file-block, @file, @version, @author e @license não estão definidos na gramática.
6. Exemplo Shape23: "line" recebe um #CENTER_Y# a mais.
7. Nome: "RDoc" já é o gerador de documentação do Ruby (resolvido: renomeado para SDoc).

## Relação com a extensão

- O destaque de sintaxe pinta ";" no meio da linha como comentário; corrigir antes de destacar tags.
