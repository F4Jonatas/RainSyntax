# Version 0.2.2
 - Rewritten in TypeScript (`src/` compiled to `build/`).
 - Added localization (English and Brazilian Portuguese).
 - Added Activity Bar menu with a Settings panel (Layout item reserved for the future).
 - Added `rainSyntax.logPath` setting; logs now use a native Output Channel with Rainmeter.exe crash reports.
 - Variables: hover shows the value (and the resolved value) of variables defined in the file, in `@include` files and in other skin files; F12 / Ctrl+click jumps to the definition.
 - Built-in variables show their real value on hover.
 - Typing `#` completes variable names; new "Rainmeter Variables" view in the Run and Debug sidebar.
 - Option data (descriptions, valid keys, values) in a single module shared by hover, completion and validation.
 - Completion fixes: correct values for `StringAlign`, `ImageCrop`, `Plugin`, `Measure` and others; `FontWeight` and `MouseActionCursor` now complete.
 - Validation fixes: case-insensitive duplicates, keys before `Meter=`, `.inc` files, validation on open, `MiddleMouse*` actions.
 - Formatter rewritten: tab indent, aligned `=`, case styles for options, variables and sections, spaced formulas and two blank lines between sections; configurable in Settings > Format and `rainSyntax.format.*`.
 - Tasks written to `tasks.json` are always in English.
 - Formatter keeps comments and blank lines; hover ignores `[!Bang]` and values; shape snippets and the comment grammar fixed.
 - Rainmeter Logs keeps the type and the time written by Rainmeter; crashes appear as `FATAL`.
 - Rainmeter Logs is colored again by its own language (`rainmeter-log`): types, times, URLs and quoted text.
 - Variable values in hovers, completions and the variables view are plain inline code; existing files and folders become links.
 - Workspace tasks: new command and Settings > Workspace page add Rainmeter tasks (refresh skin, refresh all, start, stop, restart, open Log window) to `.vscode/tasks.json`.
 - Workspace tasks follow the Fast Tasks layout (icons, colors, groups, descriptions); Fast Tasks is recommended in Settings > Workspace and added to `.vscode/extensions.json`.
 - Outline starts collapsed for Rainmeter files (`outline.collapseItems` language default).
 - Outline lists the options of every section; added the "Get started" walkthrough; removed the status bar buttons.
 - `npm run package` writes the VSIX to `dist/` and removes `build/`.
 - Relicensed under GPL-2.0-only (upstream MIT notice preserved).
 - Color picker only detects real color options; removed the bundled theme; added SDoc tag tooltips.

# Version 0.1.0
 - Added Some Improvements and Fixed Some Bugs.

# Version 0.0.9
1. Enhanced Code Section Folding.

# Version 0.0.8

1. Add section folding support for Rainmeter INI files.
2. Enhance ImageFlip description.
3. Added support for TooltipHidden key in meter configuration.

## Version 0.0.7

1. Fixed tasklist error that not refreshing the skin.
2. Added Rainmeter Logs Webview Panel. Enable now from the statusbar.

## Version 0.0.6

1. Fixed Validation for MeterKeys.
