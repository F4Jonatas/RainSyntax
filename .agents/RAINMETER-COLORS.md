# Rainmeter color options (learned from docs.rainmeter.net)

Fonte: documentação oficial (só resumo próprio, sem copiar texto; ver LICENSING.md sobre CC BY-NC-SA).

## Tipo Color

- Decimal: `R,G,B` ou `R,G,B,A` (0-255; fórmulas permitidas).
- Hexadecimal: `RRGGBB` ou `RRGGBBAA`, **sem `#`**. Não há forma curta de 3 dígitos.
- Alpha é opcional (padrão 255). Alpha 0 = invisível e sem mouse.

## Opções que recebem cor

| Onde | Opções |
| --- | --- |
| Meter geral | `SolidColor`, `SolidColor2`, `BevelColor`, `BevelColor2` (+ `GradientAngle` é ângulo, não cor) |
| Seção `[Rainmeter]` | `SelectedColor`, `SolidColor`, `SolidColor2`, `BevelColor`, `BevelColor2` |
| String | `FontColor`, `FontEffectColor` |
| Line | `LineColor`, `LineColor2`..`LineColorN`, `HorizontalLineColor` |
| Roundline | `LineColor` |
| Bar | `BarColor` |
| Histogram | `PrimaryColor`, `SecondaryColor`, `BothColor` |
| Imagem | `ImageTint` (histogram: `PrimaryImageTint`, `SecondaryImageTint`, `BothImageTint`) |
| `[TrayMeasure]` | `TrayColor1`, `TrayColor2` |
| Button | nenhuma própria (só as gerais) |

Não são cor, mas parecem: `Padding`, `BackgroundMargins`, `DragMargins`, `TransformationMatrix`, `ColorMatrixN`, `ImageCrop`, `X,Y,W,H`.

## Shape meter

- `Shape=Rectangle ... | Fill Color R,G,B,A | StrokeWidth N | Stroke Color R,G,B,A` (com espaço: `Stroke Color`).
- Padrão: Fill `255,255,255,255`; Stroke `0,0,0,255`.
- Gradiente: o gradiente é uma **opção nomeada** referenciada por `Fill LinearGradient Nome` / `Fill RadialGradient Nome` (também `Stroke ...`; sufixo `1` = outro método de gama).
  - Linear: `Nome=Ângulo | Cor ; Posição | Cor ; Posição`
  - Radial: `Nome=CX,CY[,OX,OY,RX,RY] | Cor ; Posição | ...`
- `Extend Nome1, Nome2`: move modificadores (Attribute/Transform) para opções nomeadas, inseridos onde o `Extend` aparece. Nomes únicos na seção, sem aninhar `Extend`, o último modificador repetido vale.
  - Ex.: `Shape=Rectangle 0,0,10,10 | Extend Estilo` e `Estilo=Fill Color 0,0,0,255 | StrokeWidth 4 | Stroke Color 255,255,255,255`.
- `Shape=Path Nome` e `Nome=x,y | LineTo ...`: opção nomeada de caminho (sem cor).
- Shapes se chamam `Shape`, `Shape2`, `Shape3`...; ordem numérica = ordem de desenho.

## String: InlineSetting

- `Color | R,G,B,A` ou `Color | RRGGBBAA`
- `Shadow | X | Y | Blur | Cor` (cor é o 4º parâmetro)
- `GradientColor | Ângulo | Cor ; Pos | Cor ; Pos` (e `GradientColor1`)

## MeterStyle

Seção sem `Meter=`/`Measure=` (exceto `[Rainmeter]` e `[Variables]`) é um estilo; opções de cor nele só valem para meters que o referenciam.

## Variáveis

A documentação não liga variáveis a cores. Uma cor em `[Variables]` só é reconhecível por uso (`FontColor=#Cor#`) ou por heurística de nome.

## Decisão de implementação (colorFunctions.js)

Cor só é detectada: (1) em opções da tabela acima; (2) em `Fill Color`/`Stroke Color` de `Shape*` e das opções nomeadas de `Extend`; (3) em gradientes nomeados; (4) em `InlineSetting`; (5) em variáveis de `[Variables]` usadas por essas opções ou com `color`/`colour` no nome. Alpha é preservado.
