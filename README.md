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
- **Formatter** that trims keys and values and keeps comments and sections in place.
- **Auto refresh** of the skin when a file is saved (all skins or only the saved one).
- **Rainmeter Logs** Output channel that follows `Rainmeter.log` with the type and time written by Rainmeter (ERRO, WARN, NOTE, DBUG) and reports `Rainmeter.exe` crashes as FATAL. Use the Output filter to pick types, e.g. `ERRO,WARN` or `!DBUG`.
- **Workspace tasks**: "RainSyntax: Add Rainmeter Tasks to the Workspace" (or Settings > Workspace) writes tasks to `.vscode/tasks.json` to refresh the skin, refresh all skins, start, stop and restart Rainmeter, and open its Log window. Needs an open folder; existing tasks and comments are kept.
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
