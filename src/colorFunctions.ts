/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

/**
 * Color picker support for Rainmeter skins.
 *
 * A value is reported as a color only when it sits in an option that the
 * Rainmeter documentation defines as a color: plain color options, `Fill` and
 * `Stroke` colors of Shape meters (including options pulled in with `Extend`),
 * named gradients, `InlineSetting` colors and variables that feed those options.
 *
 * @file colorFunctions.js
 * @module colorFunctions
 */

import * as vscode from "vscode";

/**
 * Document selector the provider is registered for.
 */
const colorSelector: vscode.DocumentSelector = { scheme: "file", language: "rainmeter" };

/**
 * Options whose value is a single color. Lower case, trailing digits removed
 * (so `LineColor2` and `SolidColor2` are matched by `linecolor` / `solidcolor`).
 */
const COLOR_OPTIONS = new Set<string>([
	"solidcolor",
	"bevelcolor",
	"selectedcolor",
	"fontcolor",
	"fonteffectcolor",
	"linecolor",
	"horizontallinecolor",
	"barcolor",
	"primarycolor",
	"secondarycolor",
	"bothcolor",
	"imagetint",
	"primaryimagetint",
	"secondaryimagetint",
	"bothimagetint",
	"traycolor",
]);

/** Matches `R,G,B` or `R,G,B,A` (decimal, 0-255). */
const DECIMAL_COLOR = /^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(\d{1,3}))?$/;

/** Matches `RRGGBB` or `RRGGBBAA` (hexadecimal, no `#`). */
const HEX_COLOR = /^([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})?$/;

/** Matches a whole-value variable reference such as `#Accent#`. */
const VARIABLE_REF = /^#([^#]+)#$/;

/** One parsed `Key=Value` line. */
interface Entry {
	/** Zero-based line number. */
	line: number;
	/** Option name. */
	key: string;
	/** Lower case option name. */
	keyLower: string;
	/** Raw value (not trimmed at the end). */
	value: string;
	/** Column where the value starts. */
	valueStart: number;
	/** Lower case name of the enclosing section. */
	section: string;
}

/** A color literal found in the document. */
interface Candidate {
	/** Zero-based line number. */
	line: number;
	/** Start column. */
	start: number;
	/** End column (exclusive). */
	end: number;
	/** Color text. */
	text: string;
}

/** A piece of text with the column where it starts. */
interface Part {
	text: string;
	start: number;
}

/**
 * Converts a color literal to a VS Code color.
 *
 * @param text Color text (decimal or hex).
 * @returns Color, or null when the text is not a color.
 */
function parseColor(text: string): vscode.Color | null {
	let match = DECIMAL_COLOR.exec(text);
	if (match) {
		const alpha = match[4] === undefined ? 255 : Math.min(parseInt(match[4], 10), 255);
		return new vscode.Color(
			Math.min(parseInt(match[1], 10), 255) / 255,
			Math.min(parseInt(match[2], 10), 255) / 255,
			Math.min(parseInt(match[3], 10), 255) / 255,
			alpha / 255,
		);
	}
	match = HEX_COLOR.exec(text);
	if (match) {
		const alpha = match[4] === undefined ? 255 : parseInt(match[4], 16);
		return new vscode.Color(
			parseInt(match[1], 16) / 255,
			parseInt(match[2], 16) / 255,
			parseInt(match[3], 16) / 255,
			alpha / 255,
		);
	}
	return null;
}

/**
 * Splits text on a separator and keeps the column of every part.
 *
 * @param text Text to split.
 * @param separator Single-character separator.
 * @param base Column of the first character of `text`.
 * @returns >} Trimmed parts with columns.
 */
function splitWithOffsets(text: string, separator: string, base: number): Part[] {
	const parts: Part[] = [];
	let cursor = 0;
	for (const raw of text.split(separator)) {
		const lead = raw.length - raw.trimStart().length;
		parts.push({ text: raw.trim(), start: base + cursor + lead });
		cursor += raw.length + separator.length;
	}
	return parts;
}

/**
 * Parses all `Key=Value` lines of a document.
 *
 * @param document Document to parse.
 * @returns Entries in document order.
 */
function parseEntries(document: vscode.TextDocument): Entry[] {
	const entries: Entry[] = [];
	let section = "";
	for (let line = 0; line < document.lineCount; line++) {
		const text = document.lineAt(line).text;
		if (/^\s*;/.test(text)) {
			continue;
		}
		const sectionMatch = /^\s*\[([^\]]*)\]/.exec(text);
		if (sectionMatch) {
			section = sectionMatch[1].toLowerCase();
			continue;
		}
		const match = /^(\s*)([A-Za-z0-9_.]+)(\s*=\s*)(.*)$/.exec(text);
		if (match) {
			entries.push({
				line,
				key: match[2],
				keyLower: match[2].toLowerCase(),
				value: match[4],
				valueStart: match[1].length + match[2].length + match[3].length,
				section,
			});
		}
	}
	return entries;
}

/**
 * Builds the lookup key of a named option (names are unique per section).
 *
 * @param section Lower case section name.
 * @param name Option name.
 * @returns Lookup key.
 */
function nameKey(section: string, name: string): string {
	return `${section}\0${name.toLowerCase()}`;
}

/**
 * Reports a color literal, or records the variable it references.
 *
 * @param entry Entry that holds the value.
 * @param part Candidate text and column.
 * @param out Receives color candidates.
 * @param referenced Receives lower case variable names.
 * @returns
 */
function addColor(
	entry: Entry,
	part: Part,
	out: Candidate[],
	referenced: Set<string>,
): void {
	const variable = VARIABLE_REF.exec(part.text);
	if (variable) {
		referenced.add(variable[1].toLowerCase());
		return;
	}
	if (parseColor(part.text)) {
		out.push({
			line: entry.line,
			start: part.start,
			end: part.start + part.text.length,
			text: part.text,
		});
	}
}

/**
 * Parses the `|` separated modifiers of a Shape (or an `Extend` option).
 *
 * @param entry Entry to parse.
 * @param out Receives color candidates.
 * @param referenced Receives lower case variable names.
 * @param extendNames Receives option names used by `Extend`.
 * @param gradientNames Receives gradient option names.
 * @returns
 */
function parseShapeModifiers(
	entry: Entry,
	out: Candidate[],
	referenced: Set<string>,
	extendNames: Set<string>,
	gradientNames: Set<string>,
): void {
	for (const part of splitWithOffsets(entry.value, "|", entry.valueStart)) {
		const color = /^(?:Fill|Stroke)\s+Color\s+(.+)$/i.exec(part.text);
		if (color) {
			addColor(
				entry,
				{ text: color[1], start: part.start + part.text.length - color[1].length },
				out,
				referenced,
			);
			continue;
		}
		const extend = /^Extend\s+(.+)$/i.exec(part.text);
		if (extend) {
			for (const name of extend[1].split(",")) {
				extendNames.add(nameKey(entry.section, name.trim()));
			}
			continue;
		}
		const gradient = /^(?:Fill|Stroke)\s+(?:Linear|Radial)Gradient1?\s+(\S+)$/i.exec(part.text);
		if (gradient) {
			gradientNames.add(nameKey(entry.section, gradient[1]));
		}
	}
}

/**
 * Parses a named gradient: `Angle | Color ; Position | Color ; Position ...`.
 * The first part (angle or center) is never a color.
 *
 * @param entry Gradient option.
 * @param out Receives color candidates.
 * @param referenced Receives lower case variable names.
 * @returns
 */
function parseGradient(entry: Entry, out: Candidate[], referenced: Set<string>): void {
	const parts = splitWithOffsets(entry.value, "|", entry.valueStart).slice(1);
	for (const part of parts) {
		const [colorText] = part.text.split(";");
		addColor(entry, { text: colorText.trim(), start: part.start }, out, referenced);
	}
}

/**
 * Parses an `InlineSetting` value (String meter).
 *
 * @param entry Entry to parse.
 * @param out Receives color candidates.
 * @param referenced Receives lower case variable names.
 * @returns
 */
function parseInlineSetting(
	entry: Entry,
	out: Candidate[],
	referenced: Set<string>,
): void {
	const parts = splitWithOffsets(entry.value, "|", entry.valueStart);
	const kind = parts[0].text.toLowerCase();
	if (kind === "color" && parts[1]) {
		addColor(entry, parts[1], out, referenced);
	} else if (kind === "shadow" && parts[4]) {
		addColor(entry, parts[4], out, referenced);
	} else if (kind === "gradientcolor" || kind === "gradientcolor1") {
		for (const part of parts.slice(2)) {
			const [colorText] = part.text.split(";");
			addColor(entry, { text: colorText.trim(), start: part.start }, out, referenced);
		}
	}
}

/**
 * Finds every color literal that sits in a color option.
 *
 * @param document Document to scan.
 * @returns Color candidates.
 */
function findColors(document: vscode.TextDocument): Candidate[] {
	const entries = parseEntries(document);
	const out: Candidate[] = [];
	const referenced = new Set<string>();
	const extendNames = new Set<string>();
	const gradientNames = new Set<string>();

	// Pass 1: Shape lines tell which named options are extensions or gradients.
	for (const entry of entries) {
		if (/^shape\d*$/.test(entry.keyLower)) {
			parseShapeModifiers(entry, out, referenced, extendNames, gradientNames);
		}
	}

	// Pass 2: extension options hold modifiers and may name more gradients.
	for (const entry of entries) {
		if (extendNames.has(nameKey(entry.section, entry.key))) {
			parseShapeModifiers(entry, out, referenced, new Set<string>(), gradientNames);
		}
	}

	// Pass 3: gradients, plain color options and inline settings.
	for (const entry of entries) {
		const base = entry.keyLower.replace(/\d+$/, "");
		if (gradientNames.has(nameKey(entry.section, entry.key))) {
			parseGradient(entry, out, referenced);
		} else if (COLOR_OPTIONS.has(base)) {
			addColor(entry, { text: entry.value.trim(), start: entry.valueStart }, out, referenced);
		} else if (base === "inlinesetting") {
			parseInlineSetting(entry, out, referenced);
		}
	}

	// Pass 4: variables that feed color options (or are named like a color).
	for (const entry of entries) {
		if (
			entry.section === "variables"
			&& (referenced.has(entry.keyLower) || /colou?r/i.test(entry.key))
		) {
			addColor(
				entry,
				{ text: entry.value.trim(), start: entry.valueStart },
				out,
				new Set<string>(),
			);
		}
	}

	return out;
}

/**
 * Formats a color as decimal `R,G,B[,A]`.
 *
 * @param color Color to format.
 * @param withAlpha Whether to append the alpha component.
 * @returns Formatted color.
 */
function colorToDecimal(color: vscode.Color, withAlpha: boolean): string {
	const parts = [color.red, color.green, color.blue].map((c) => Math.round(c * 255));
	if (withAlpha) {
		parts.push(Math.round(color.alpha * 255));
	}
	return parts.join(",");
}

/**
 * Formats a color as hexadecimal `RRGGBB[AA]`.
 *
 * @param color Color to format.
 * @param withAlpha Whether to append the alpha component.
 * @param upper Whether to use upper case digits.
 * @returns Formatted color.
 */
function colorToHex(color: vscode.Color, withAlpha: boolean, upper: boolean): string {
	const channels = [color.red, color.green, color.blue];
	if (withAlpha) {
		channels.push(color.alpha);
	}
	const hex = channels
		.map((c) => Math.round(c * 255).toString(16).padStart(2, "0"))
		.join("");
	return upper ? hex.toUpperCase() : hex;
}

/**
 * Provider used by the VS Code color picker.
 */
const colorProvider: vscode.DocumentColorProvider = {
	provideDocumentColors(document) {
		return findColors(document).map((candidate) => {
			const range = new vscode.Range(
				candidate.line,
				candidate.start,
				candidate.line,
				candidate.end,
			);
			return new vscode.ColorInformation(range, parseColor(candidate.text) as vscode.Color);
		});
	},

	provideColorPresentations(color, context) {
		const original = context.document.getText(context.range);
		const isHex = HEX_COLOR.test(original);
		const hadAlpha = isHex ? original.length === 8 : original.split(",").length === 4;
		const withAlpha = hadAlpha || color.alpha < 1;
		const upper = /[A-F]/.test(original) && original === original.toUpperCase();

		const decimal = colorToDecimal(color, withAlpha);
		const hex = colorToHex(color, withAlpha, upper);
		const labels = isHex ? [hex, decimal] : [decimal, hex];

		return labels.map((label) => {
			const presentation = new vscode.ColorPresentation(label);
			presentation.textEdit = vscode.TextEdit.replace(context.range, label);
			return presentation;
		});
	},
};

export { colorProvider, colorSelector, findColors };
