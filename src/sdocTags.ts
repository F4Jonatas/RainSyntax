/*
 * SPDX-License-Identifier: GPL-2.0-only
 *
 * Copyright (C) 2026 F4Jonatas
 *
 * This program is free software; you can redistribute it and/or modify
 * it under the terms of the GNU General Public License version 2 as
 * published by the Free Software Foundation.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU General Public License for more details.
 */

/**
 * SDoc (Skin Documentation) tag definitions and hover support.
 *
 * SDoc is a comment convention for Rainmeter skins. Every tag lives inside a
 * regular `;` comment, so it never changes how Rainmeter parses a skin.
 *
 * @file sdocTags.ts
 * @module sdocTags
 */

import * as vscode from "vscode";

/**
 * Matches a `;` comment line that starts with an SDoc tag.
 * Group 1 is the comment prefix, group 2 is the tag (with "@").
 */
const TAG_LINE = /^(\s*;\s*)(@[A-Za-z]+)/;

/** Scope of an SDoc comment block. */
type Scope = "file" | "section" | "option";

/** Description of one tag in one scope. */
interface TagInfo {
	/** Usage syntax shown in the tooltip. */
	syntax: string;
	/** Whether the tag is required in its scope. */
	required: boolean;
	/** Short description. */
	text: string;
	/** Accepted values, when the tag has an enum. */
	values?: string;
	/** One-line example. */
	example?: string;
}

/**
 * Tag table. Keys are tag names without "@"; each value maps a scope
 * ("file", "section" or "option") to the tag description in that scope.
 * The same tag can mean different things in different scopes.
 */
const SDOC_TAGS: Record<string, Partial<Record<Scope, TagInfo>>> = {
	file: {
		file: {
			syntax: "; @file FileName.ini",
			required: false,
			text: vscode.l10n.t(
				"Starts the file metadata block. Placed at the top of the `.ini` file.",
			),
			example: "; @file waves.ini",
		},
	},
	version: {
		file: {
			syntax: "; @version x.y",
			required: false,
			text: vscode.l10n.t("File version."),
			example: "; @version 1.1",
		},
	},
	author: {
		file: {
			syntax: "; @author Name",
			required: false,
			text: vscode.l10n.t("File author."),
			example: "; @author F4Jonatas",
		},
	},
	license: {
		file: {
			syntax: "; @license License",
			required: false,
			text: vscode.l10n.t("File license."),
			example: "; @license GPL v2.0",
		},
	},
	section: {
		section: {
			syntax: "; @section SectionName",
			required: true,
			text: vscode.l10n.t(
				"Starts the documentation block of a section. The value is the exact section name, without brackets, and must match the `[Header]` below it.",
			),
			example: "; @section measureAudio",
		},
	},
	brief: {
		section: {
			syntax: "; @brief Short text.",
			required: true,
			text: vscode.l10n.t(
				"One-line summary, preferably a single sentence ending with a period. Do not repeat the `@description`.",
			),
			example: "; @brief Parent measure that captures the output audio.",
		},
		file: {
			syntax: "; @brief Short text.",
			required: false,
			text: vscode.l10n.t("One-line summary of the file."),
		},
	},
	description: {
		section: {
			syntax: "; @description Free text",
			required: false,
			text: vscode.l10n.t(
				"Detailed explanation of the section: its role in the skin, links to other sections, design decisions and limitations. It can span several `;` lines.",
			),
		},
		option: {
			syntax: "; @description Text",
			required: true,
			text: vscode.l10n.t(
				"Explains what the option does **in this skin** and how to use it. Do not copy the official Rainmeter documentation.",
			),
		},
	},
	kind: {
		section: {
			syntax: "; @kind Meter | Measure | Plugin | System | Variables | Group",
			required: false,
			text: vscode.l10n.t(
				"Classifies the section in a top-level category. `System` = `[Rainmeter]`/`[Metadata]`; `Variables` = `[Variables]`; `Group` = synthetic section that groups others.",
			),
			values: "Meter, Measure, Plugin, System, Variables, Group",
			example: "; @kind Measure",
		},
	},
	subkind: {
		section: {
			syntax: "; @subkind Type",
			required: false,
			text: vscode.l10n.t(
				"Specific type inside `@kind` (meter type or `Measure=` value). Use the exact name.",
			),
			example: "; @subkind Shape",
		},
	},
	role: {
		section: {
			syntax: "; @role Role",
			required: false,
			text: vscode.l10n.t(
				"Role of the section in the skin data flow. Not a closed enum. Suggestions: Producer, Consumer, Engine, Visual, Controller, Container.",
			),
			example: "; @role Producer (data source for child measures)",
		},
	},
	parent: {
		section: {
			syntax: "; @parent ParentSectionName",
			required: false,
			text: vscode.l10n.t(
				"Documents the `Parent=` relation (child measures only). No brackets; must match the value of `Parent=`.",
			),
			example: "; @parent measureAudio",
		},
	},
	children: {
		section: {
			syntax: "; @children name1, name2",
			required: false,
			text: vscode.l10n.t(
				"Inverse of `@parent`: lists the sections that depend on this one, separated by commas and without brackets.",
			),
			example: "; @children band1, band2, band3",
		},
	},
	container: {
		section: {
			syntax: "; @container ContainerName",
			required: false,
			text: vscode.l10n.t(
				"Documents the `Container=` relation (meters only). No brackets; must match the value of `Container=`.",
			),
			example: "; @container image-container",
		},
	},
	depends: {
		section: {
			syntax: "; @depends nome1, #VARIABLE#",
			required: false,
			text: vscode.l10n.t(
				"What must exist before this section works: sections (without brackets) and/or variables (`#Name#`). Includes indirect dependencies, unlike `@parent`.",
			),
			example: "; @depends measureAudio, #CENTER_Y#",
		},
	},
	provides: {
		section: {
			syntax: "; @provides Text",
			required: false,
			text: vscode.l10n.t(
				"What this section exposes to the others: value/band (measure), visual (meter) or clipping (container).",
			),
			example: "; @provides FFT and per-band levels",
		},
	},
	update: {
		section: {
			syntax: "; @update Text",
			required: false,
			text: vscode.l10n.t(
				"How `Update`/`UpdateDivider` affects the section. Recommended when `UpdateDivider` is not `1` (e.g. `-1`, controlled by a bang).",
			),
			example: "; @update UpdateDivider=-1 (redraw driven by Lua)",
		},
	},
	related: {
		section: {
			syntax: "; @related name1, name2",
			required: false,
			text: vscode.l10n.t(
				"Related sections (siblings, opposites, alternatives). Cross navigation, no hierarchy.",
			),
			example: "; @related band2, band3",
		},
	},
	since: {
		section: {
			syntax: "; @since version",
			required: false,
			text: vscode.l10n.t(
				"Skin version in which the section was introduced. Must be less than or equal to `[Metadata] Version=`.",
			),
			example: "; @since 1.1",
		},
	},
	deprecated: {
		section: {
			syntax: "; @deprecated Reason and alternative",
			required: false,
			text: vscode.l10n.t(
				"Marks the section as obsolete. Give the reason and the recommended alternative.",
			),
			example: "; @deprecated Use [bandN]; will be removed in 2.0.",
		},
		option: {
			syntax: "; @deprecated Reason and alternative",
			required: false,
			text: vscode.l10n.t(
				"Marks the option as obsolete. Give the reason and the recommended alternative.",
			),
			example: "; @deprecated Replaced by FftSize.",
		},
	},
	todo: {
		section: {
			syntax: "; @todo Pending item",
			required: false,
			text: vscode.l10n.t(
				"Technical debt, future improvement or known bug. There can be several, one per line.",
			),
			example: "; @todo Make FFTSize configurable at runtime.",
		},
		file: {
			syntax: "; @todo Pending item",
			required: false,
			text: vscode.l10n.t("Global pending item of the file."),
		},
		option: {
			syntax: "; @todo Pending item",
			required: false,
			text: vscode.l10n.t("Pending item of this option."),
		},
	},
	example: {
		section: {
			syntax: "; @example Text or snippet",
			required: false,
			text: vscode.l10n.t(
				"Minimal standalone usage example of the section. For several lines, use consecutive aligned `;` lines.",
			),
			example: "; @example [band1] Parent=measureAudio",
		},
		option: {
			syntax: "; @example Key=Value",
			required: false,
			text: vscode.l10n.t(
				"Usage example of the option. Useful when it accepts several formats or special values.",
			),
			example: "; @example FftSize=4096",
		},
	},
	see: {
		section: {
			syntax: "; @see URI or [section]",
			required: false,
			text: vscode.l10n.t(
				"Link to the official Rainmeter documentation or an internal reference (`[section]`). There can be several, one per line.",
			),
			example: "; @see https://docs.rainmeter.net/manual/measures/audiolevel/",
		},
		option: {
			syntax: "; @see URI",
			required: false,
			text: vscode.l10n.t(
				"Link to the official documentation of this option. Prefer specific anchors (`#FftSize`).",
			),
		},
		file: {
			syntax: "; @see URI or file",
			required: false,
			text: vscode.l10n.t("Related link or file."),
		},
	},
	option: {
		option: {
			syntax: "; @option OptionName",
			required: true,
			text: vscode.l10n.t(
				"Starts the documentation block of an option. The value is the exact key name, without `=`. Accepts a range (`Shape3..Shape22`).",
			),
			example: "; @option FftSize",
		},
	},
	type: {
		option: {
			syntax: "; @type type [(detail)]",
			required: false,
			text: vscode.l10n.t(
				"Data type expected by the option. Accepts a detail in parentheses.",
			),
			values: "string, number, formula, path, color, boolean, action, regex",
			example: "; @type number (power of 2)",
		},
	},
	default: {
		option: {
			syntax: "; @default Value",
			required: false,
			text: vscode.l10n.t(
				"Default value **of Rainmeter** when the option is omitted (not the value used in your skin). Do not use it on variables.",
			),
			example: "; @default 4096",
		},
	},
};

/**
 * Finds the scope of the comment block that contains a line.
 *
 * A block is a run of consecutive `;` comment lines. Its scope comes from the
 * first scope-defining tag found: `@option`, then `@section`, then `@file`.
 *
 * @param document Active document.
 * @param line Zero-based line number inside the block.
 * @returns Scope, or null when unknown.
 */
function findBlockScope(document: vscode.TextDocument, line: number): Scope | null {
	const isComment = (n: number): boolean => document.lineAt(n).text.trim().startsWith(";");

	let start = line;
	while (start > 0 && isComment(start - 1)) {
		start--;
	}
	let end = line;
	while (end < document.lineCount - 1 && isComment(end + 1)) {
		end++;
	}

	const found = new Set<string>();
	for (let n = start; n <= end; n++) {
		const match = TAG_LINE.exec(document.lineAt(n).text);
		if (match) {
			found.add(match[2]);
		}
	}

	if (found.has("@option")) {
		return "option";
	}
	if (found.has("@section")) {
		return "section";
	}
	if (found.has("@file")) {
		return "file";
	}
	return null;
}

/**
 * Returns the localized label of a scope.
 *
 * @param scope Block scope.
 * @returns Label shown in the tooltip.
 */
function scopeLabel(scope: Scope): string {
	switch (scope) {
		case "file":
			return vscode.l10n.t("file block");
		case "section":
			return vscode.l10n.t("section block");
		case "option":
			return vscode.l10n.t("option block");
	}
}

/**
 * Builds the tooltip content for a tag.
 *
 * @param name Tag name without "@".
 * @param info Tag description for the current scope.
 * @param scope Block scope.
 * @returns Tooltip content.
 */
function buildTagTooltip(name: string, info: TagInfo, scope: Scope): vscode.MarkdownString {
	const md = new vscode.MarkdownString();
	md.appendMarkdown(`**@${name}** — SDoc (${scopeLabel(scope)})\n\n`);
	md.appendMarkdown(`${info.text}\n\n`);
	md.appendMarkdown(
		`- ${vscode.l10n.t("Required")}: ${
			info.required ? vscode.l10n.t("yes") : vscode.l10n.t("no")
		}\n`,
	);
	if (info.values) {
		md.appendMarkdown(`- ${vscode.l10n.t("Values")}: \`${info.values}\`\n`);
	}
	md.appendCodeblock(info.syntax, "rainmeter");
	if (info.example) {
		md.appendMarkdown(`${vscode.l10n.t("Example")}:\n`);
		md.appendCodeblock(info.example, "rainmeter");
	}
	return md;
}

/**
 * Provides a hover for an SDoc tag under the cursor.
 *
 * Only `;` comment lines that start with a tag are handled. Unknown tags get
 * a warning-style tooltip, never an error (SDoc spec, rule 8.14).
 *
 * @param document Active document.
 * @param position Cursor position.
 * @returns Hover, or null when the cursor is not on a tag.
 */
function provideSdocHover(
	document: vscode.TextDocument,
	position: vscode.Position,
): vscode.Hover | null {
	const text = document.lineAt(position.line).text;
	const match = TAG_LINE.exec(text);
	if (!match) {
		return null;
	}

	const tag = match[2];
	const startCol = match[1].length;
	const endCol = startCol + tag.length;
	if (position.character < startCol || position.character > endCol) {
		return null;
	}

	const range = new vscode.Range(position.line, startCol, position.line, endCol);
	const name = tag.slice(1);
	const byScope = SDOC_TAGS[name];

	if (!byScope) {
		return new vscode.Hover(
			new vscode.MarkdownString(
				vscode.l10n.t(
					"**{0}** is an unknown SDoc tag. Unknown tags raise a warning, never an error.",
					tag,
				),
			),
			range,
		);
	}

	const scope = findBlockScope(document, position.line);
	let usedScope: Scope | undefined = scope ?? undefined;
	let info = usedScope ? byScope[usedScope] : undefined;

	if (!info) {
		// Scope unknown or tag not valid there: fall back to the first scope.
		usedScope = Object.keys(byScope)[0] as Scope;
		info = byScope[usedScope];
	}

	return new vscode.Hover(buildTagTooltip(name, info as TagInfo, usedScope as Scope), range);
}

export { findBlockScope, provideSdocHover, SDOC_TAGS };
