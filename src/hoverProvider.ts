/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

import * as vscode from "vscode";
import { findOption, SECTION_DESCRIPTIONS } from "./optionData";
import { provideSdocHover } from "./sdocTags";
import { provideVariableHover } from "./variables";

/** Documentation of the built-in variables whose value can be resolved in the editor. */
const resolvedVariableDescriptions: Record<string, () => string> = {
	"#@#": () => vscode.l10n.t("The @Resources folder of the skin."),
	"#CURRENTPATH#": () => vscode.l10n.t("Folder that holds the current skin file."),
	"#CURRENTFILE#": () => vscode.l10n.t("File name of the current skin (not a path)."),
	"#ROOTCONFIGPATH#": () => vscode.l10n.t("Top-level folder of the skin, directly under Skins."),
	"#ROOTCONFIG#": () => vscode.l10n.t("Name of the top-level skin folder (not a path)."),
	"#CURRENTCONFIG#": () => vscode.l10n.t("Config name of the current skin (not a path)."),
	"#SKINSPATH#": () => vscode.l10n.t("The Skins folder."),
	"#SETTINGSPATH#": () =>
		vscode.l10n.t("Folder that holds Rainmeter.ini and the other settings."),
	"#PROGRAMPATH#": () => vscode.l10n.t("Folder that holds Rainmeter.exe."),
	"#PROGRAMDRIVE#": () => vscode.l10n.t("Drive or server where Rainmeter is installed."),
	"#PLUGINSPATH#": () => vscode.l10n.t("Folder of the plugins that ship with Rainmeter."),
	"#ADDONSPATH#": () => vscode.l10n.t("The Addons folder. Prefer the @Resources folder."),
	"#CONFIGEDITOR#": () => vscode.l10n.t("Text editor used to open skin files."),
	"#CRLF#": () => vscode.l10n.t("Inserts a line break in String meters."),
	"#CURRENTSECTION#": () => vscode.l10n.t("Name of the section where the variable is used."),
};

/**
 * Gets the documentation of a built-in variable.
 *
 * @param name Variable name, without `#`.
 * @returns The documentation text, or `undefined` when the name is not a built-in variable.
 */
export function describeBuiltinVariable(name: string): string | undefined {
	const key = `#${name.toUpperCase()}#`;
	const resolved = resolvedVariableDescriptions[key];
	if (resolved) {
		return resolved();
	}
	const generic = builtVariablesdescriptions[key.replace(/@\d+#$/, "@N#")];
	return generic ? generic.replace(/ Example: `[^`]*`\.$/, "") : undefined;
}

const builtVariablesdescriptions: Record<string, string> = {
	"#CURRENTSECTION#":
		"Defines the built-in CURRENTSECTION variable. Example: `#CURRENTSECTION#`.",
	"#ROOTCONFIG#": "Defines the built-in ROOTCONFIG variable. Example: `#ROOTCONFIG#`.",
	"#CURRENTPATH#": "Defines the built-in CURRENTPATH variable. Example: `#CURRENTPATH#`.",
	"#SETTINGSPATH#": "Defines the built-in SETTINGSPATH variable. Example: `#SETTINGSPATH#`.",
	"#CONFIGPATH#": "Defines the built-in CONFIGPATH variable. Example: `#CONFIGPATH#`.",
	"#PROGRAMDRIVE#": "Defines the built-in PROGRAMDRIVE variable. Example: `#PROGRAMDRIVE#`.",
	"#PROGRAMPATH#": "Defines the built-in PROGRAMPATH variable. Example: `#PROGRAMPATH#`.",
	"#SKINSPATH#": "Defines the built-in SKINSPATH variable. Example: `#SKINSPATH#`.",
	"#PLUGINSPATH#": "Defines the built-in PLUGINSPATH variable. Example: `#PLUGINSPATH#`.",
	"#ADDONSPATH#": "Defines the built-in ADDONSPATH variable. Example: `#ADDONSPATH#`.",
	"#@#": "Defines the built-in @Resources folder variable. Example: `#@#`.",
	"#WORKAREAX#": "Defines the built-in WORKAREAX variable. Example: `#WORKAREAX#`.",
	"#WORKAREAY#": "Defines the built-in WORKAREAY variable. Example: `#WORKAREAY#`.",
	"#WORKAREAWIDTH#": "Defines the built-in WORKAREAWIDTH variable. Example: `#WORKAREAWIDTH#`.",
	"#WORKAREAHEIGHT#":
		"Defines the built-in WORKAREAHEIGHT variable. Example: `#WORKAREAHEIGHT#`.",
	"#SCREENAREAX#": "Defines the built-in SCREENAREAX variable. Example: `#SCREENAREAX#`.",
	"#SCREENAREAY#": "Defines the built-in SCREENAREAY variable. Example: `#SCREENAREAY#`.",
	"#SCREENAREAWIDTH#":
		"Defines the built-in SCREENAREAWIDTH variable. Example: `#SCREENAREAWIDTH#`.",
	"#SCREENAREAHEIGHT#":
		"Defines the built-in SCREENAREAHEIGHT variable. Example: `#SCREENAREAHEIGHT#`.",
	"#PWORKAREAX#": "Defines the built-in PWORKAREAX variable. Example: `#PWORKAREAX#`.",
	"#PWORKAREAY#": "Defines the built-in PWORKAREAY variable. Example: `#PWORKAREAY#`.",
	"#PWORKAREAWIDTH#":
		"Defines the built-in PWORKAREAWIDTH variable. Example: `#PWORKAREAWIDTH#`.",
	"#PWORKAREAHEIGHT#":
		"Defines the built-in PWORKAREAHEIGHT variable. Example: `#PWORKAREAHEIGHT#`.",
	"#PSCREENAREAX#": "Defines the built-in PSCREENAREAX variable. Example: `#PSCREENAREAX#`.",
	"#PSCREENAREAY#": "Defines the built-in PSCREENAREAY variable. Example: `#PSCREENAREAY#`.",
	"#PSCREENAREAWIDTH#":
		"Defines the built-in PSCREENAREAWIDTH variable. Example: `#PSCREENAREAWIDTH#`.",
	"#PSCREENAREAHEIGHT#":
		"Defines the built-in PSCREENAREAHEIGHT variable. Example: `#PSCREENAREAHEIGHT#`.",
	"#WORKAREAX@N#": "Defines the built-in WORKAREAX@N variable. Example: `#WORKAREAX@N#`.",
	"#WORKAREAY@N#": "Defines the built-in WORKAREAY@N variable. Example: `#WORKAREAY@N#`.",
	"#WORKAREAWIDTH@N#":
		"Defines the built-in WORKAREAWIDTH@N variable. Example: `#WORKAREAWIDTH@N#`.",
	"#WORKAREAHEIGHT@N#":
		"Defines the built-in WORKAREAHEIGHT@N variable. Example: `#WORKAREAHEIGHT@N#`.",
	"#PWORKAREAX@N#": "Defines the built-in PWORKAREAX@N variable. Example: `#PWORKAREAX@N#`.",
	"#PWORKAREAY@N#": "Defines the built-in PWORKAREAY@N variable. Example: `#PWORKAREAY@N#`.",
	"#PWORKAREAWIDTH@N#":
		"Defines the built-in PWORKAREAWIDTH@N variable. Example: `#PWORKAREAWIDTH@N#`.",
	"#PWORKAREAHEIGHT@N#":
		"Defines the built-in PWORKAREAHEIGHT@N variable. Example: `#PWORKAREAHEIGHT@N#`.",
	"#PSCREENAREAX@N#":
		"Defines the built-in PSCREENAREAX@N variable. Example: `#PSCREENAREAX@N#`.",
	"#PSCREENAREAY@N#":
		"Defines the built-in PSCREENAREAY@N variable. Example: `#PSCREENAREAY@N#`.",
	"#PSCREENAREAWIDTH@N#":
		"Defines the built-in PSCREENAREAWIDTH@N variable. Example: `#PSCREENAREAWIDTH@N#`.",
	"#PSCREENAREAHEIGHT@N#":
		"Defines the built-in PSCREENAREAHEIGHT@N variable. Example: `#PSCREENAREAHEIGHT@N#`.",
	"#SCREENAREAX@N#": "Defines the built-in SCREENAREAX@N variable. Example: `#SCREENAREAX@N#`.",
	"#SCREENAREAY@N#": "Defines the built-in SCREENAREAY@N variable. Example: `#SCREENAREAY@N#`.",
	"#SCREENAREAWIDTH@N#":
		"Defines the built-in SCREENAREAWIDTH@N variable. Example: `#SCREENAREAWIDTH@N#`.",
	"#SCREENAREAHEIGHT@N#":
		"Defines the built-in SCREENAREAHEIGHT@N variable. Example: `#SCREENAREAHEIGHT@N#`.",
	"#VSCREENAREAX#": "Defines the built-in VSCREENAREAX variable. Example: `#VSCREENAREAX#`.",
	"#VSCREENAREAY#": "Defines the built-in VSCREENAREAY variable. Example: `#VSCREENAREAY#`.",
	"#VSCREENAREAWIDTH#":
		"Defines the built-in VSCREENAREAWIDTH variable. Example: `#VSCREENAREAWIDTH#`.",
	"#VSCREENAREAHEIGHT#":
		"Defines the built-in VSCREENAREAHEIGHT variable. Example: `#VSCREENAREAHEIGHT#`.",
	"#CURRENTFILE#": "Defines the built-in CURRENTFILE variable. Example: `#CURRENTFILE#`.",
	"#ROOTCONFIGPATH#":
		"Defines the built-in ROOTCONFIGPATH variable. Example: `#ROOTCONFIGPATH#`.",
	"#CURRENTCONFIG#": "Defines the built-in CURRENTCONFIG variable. Example: `#CURRENTCONFIG#`.",
	"#CURRENTCONFIGX#":
		"Defines the built-in CURRENTCONFIGX variable. Example: `#CURRENTCONFIGX#`.",
	"#CURRENTCONFIGY#":
		"Defines the built-in CURRENTCONFIGY variable. Example: `#CURRENTCONFIGY#`.",
	"#CURRENTCONFIGWIDTH#":
		"Defines the built-in CURRENTCONFIGWIDTH variable. Example: `#CURRENTCONFIGWIDTH#`.",
	"#CURRENTCONFIGHEIGHT#":
		"Defines the built-in CURRENTCONFIGHEIGHT variable. Example: `#CURRENTCONFIGHEIGHT#`.",
	"#CURRENTCONFIGZPOS#":
		"Defines the built-in CURRENTCONFIGZPOS variable. Example: `#CURRENTCONFIGZPOS#`.",
	"#CRLF#": "Defines the built-in CRLF variable. Example: `#CRLF#`.",
	"#CONFIGEDITOR#": "Defines the built-in CONFIGEDITOR variable. Example: `#CONFIGEDITOR#`.",
};

/**
 * Provides hover information for Rainmeter files.
 * @returns
 */
/**
 * Builds the hover of a key or of a section header.
 *
 * @param document Document under the cursor.
 * @param position Position under the cursor.
 * @returns The hover, or `undefined` when the position is not on a key or a header.
 */
function provideOptionHover(
	document: vscode.TextDocument,
	position: vscode.Position,
): vscode.Hover | undefined {
	const text = document.lineAt(position.line).text;
	const trimmed = text.trim();
	if (trimmed === "" || trimmed.startsWith(";")) {
		return undefined;
	}

	const header = text.match(/^\s*\[([^\]!][^\]]*)\]/);
	if (header) {
		const start = text.indexOf("[");
		const range = new vscode.Range(
			position.line,
			start,
			position.line,
			start + header[1].length + 2,
		);
		if (!range.contains(position)) {
			return undefined;
		}
		const fixed = SECTION_DESCRIPTIONS[header[1].toLowerCase()];
		return new vscode.Hover(
			fixed ?? vscode.l10n.t(
				"Custom section: {0}. Define specific settings or use this section for organization.",
				`[${header[1]}]`,
			),
			range,
		);
	}

	const pair = text.match(/^(\s*)([A-Za-z@][A-Za-z0-9_.@]*)\s*=/);
	if (!pair) {
		return undefined;
	}
	const start = pair[1].length;
	const range = new vscode.Range(position.line, start, position.line, start + pair[2].length);
	if (!range.contains(position)) {
		return undefined;
	}
	const description = findOption(pair[2])?.description;
	return description ? new vscode.Hover(description, range) : undefined;
}

function createHoverProvider(): vscode.HoverProvider {
	return {
		provideHover(document, position) {
			const sdocHover = provideSdocHover(document, position);
			if (sdocHover) {
				return sdocHover;
			}

			const variableHover = provideVariableHover(
				document,
				position,
				describeBuiltinVariable,
			);
			if (variableHover) {
				return variableHover;
			}

			return provideOptionHover(document, position);
		},
	};
}

export { createHoverProvider };
