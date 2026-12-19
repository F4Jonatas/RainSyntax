# RainSyntax for Visual Studio Code 💧

Language support for [Rainmeter](https://www.rainmeter.net/) skins (`.ini`, `.inc` and `.nek` files).

## Features

- **Syntax highlighting** for sections, options, bangs and variables.
- **Snippets** for common sections, meters, measures and bangs.
- **Hover** with a description of each option and section.
- **Variables**:
  - Hover on `#Var#` shows its value and the resolved value, from the file itself, from `@include` files and from other files of the skin.
  - `F12` / `Ctrl+click` jumps to the definition (and opens the file of an `@include` line).
  - Built-in variables (`#@#`, `#CURRENTPATH#`, `#SKINSPATH#`, ...) show their real value.
  - Typing `#` completes variable names.
  - The **Rainmeter Variables** view in the Run and Debug sidebar lists every variable of the active file.
- **Completion** of option values (colors, enums, meter, measure and plugin types).
- **Validation** of sections, duplicate keys, `@include` paths and the keys of `String` and `Image` meters.
- **Color picker** on options that take a color (`R,G,B[,A]` and `RRGGBB[AA]`).
- **Formatter** (Settings > Format): indents and aligns the keys of each section, sets the letter case of options, variables and sections, spaces formulas like `( 7.8 * #Scale# )`, and keeps comments and values in place.
- **Auto refresh** of the skin when a file is saved (all skins or only the saved one).
- **Rainmeter Logs** Output channel that follows `Rainmeter.log` with the type and time written by Rainmeter (ERRO, WARN, NOTE, DBUG) and reports `Rainmeter.exe` crashes as FATAL. Use the Output filter to pick types, e.g. `ERRO,WARN` or `!DBUG`.
- **Workspace tasks**: "RainSyntax: Add Rainmeter Tasks to the Workspace" (or Settings > Workspace) writes tasks to `.vscode/tasks.json` to refresh the skin, refresh all skins, start, stop and restart Rainmeter, and open its Log window. Tasks are grouped, colored and described for the [Fast Tasks](https://marketplace.visualstudio.com/items?itemName=batyan-soft.fast-tasks) extension, which is recommended in `.vscode/extensions.json`. Needs an open folder; existing tasks and comments are kept.
- **SDoc** tooltips for the Skin Documentation comment tags.
- **Settings panel** in the RainSyntax Activity Bar menu.
- English and Brazilian Portuguese (`pt-br`) interface.

Rainmeter runs on Windows only: auto refresh, the log path and the crash report need Windows.

## Settings

| Setting                         | Description                                          |
| ------------------------------- | ---------------------------------------------------- |
| `rainSyntax.autoRefreshOnSave`  | Refresh Rainmeter when a skin file is saved.         |
| `rainSyntax.refreshMode`        | `all` skins or the `specific` skin of the saved file. |
| `rainSyntax.rainmeterPath`      | Path of `Rainmeter.exe`.                             |
| `rainSyntax.logPath`            | Path of `Rainmeter.log` (empty: default location).   |
| `rainSyntax.format.keyCase`     | Case of the options: `camelCase` (default), `PascalCase`, `UPPERCASE`, `flatcase` or `preserve`. |
| `rainSyntax.format.variableCase` | Case of the names inside `[Variables]` (default `UPPERCASE`). |
| `rainSyntax.format.sectionCase` | Case of the section names (default `flatcase`).      |
| `rainSyntax.format.indentKeys`  | Indent the keys of each section (default on).        |
| `rainSyntax.format.alignEquals` | Align the `=` signs and values (default on).         |
| `rainSyntax.format.alignScope`  | Align the whole `section` (default) or each `block` of consecutive keys. |
| `rainSyntax.format.spaceAroundEquals` | Space on each side of `=` (default on).        |
| `rainSyntax.format.formatFormulas` | Space the formulas (default on).                  |
| `rainSyntax.format.sectionSpacing` | Blank lines between sections (default 2).         |

The formatter only changes the letter case of names, never their characters: `my_option` and `myOption` are different names for Rainmeter, so names with `_` or `-` are not renamed. A name that needs word boundaries for `camelCase` or `PascalCase` is left alone when they cannot be found; Rainmeter options are always recognized by their official spelling. References such as `#Name#` are not changed.

## Development

```
npm install
npm run compile      # src/ -> build/
npm run package      # builds dist/rainsyntax-<version>.vsix and removes build/
npm run format       # dprint
npm run l10n:export  # updates l10n/bundle.l10n.json
```

The sources are TypeScript in `src/`. The Rainmeter option data (descriptions, valid keys and values) lives in `src/optionData.ts` and is shared by hover, completion and validation.

## License

RainSyntax is licensed under the GNU General Public License, version 2 only (`GPL-2.0-only`). See [LICENSE](LICENSE) and [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) for the original MIT-licensed work this fork is based on.
