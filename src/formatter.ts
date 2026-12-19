/*
 * SPDX-License-Identifier: GPL-2.0-only AND MIT
 *
 * Copyright (c) 2024 NS Tech Bytes (MIT, original work)
 * Copyright (C) 2026 F4Jonatas (GPL-2.0-only, modifications)
 */

import { findOption } from "./optionData";

/**
 * Letter case applied to a name.
 *
 * Only the case changes, never the characters of the name: Rainmeter ignores
 * the case of option, variable and section names, but `my_option` is a
 * different name than `myOption`. A style that needs word boundaries
 * (`camelCase`, `PascalCase`) leaves a name alone when it cannot find them.
 */
export type CaseStyle = "preserve" | "camelCase" | "PascalCase" | "UPPERCASE" | "flatcase";

/** Where the `=` signs are aligned. */
export type AlignScope = "section" | "block";

/** Formatter settings. */
export interface FormatOptions {
	/** Case of the options (keys) of the sections. */
	keyCase: CaseStyle;
	/** Case of the variable names inside `[Variables]`. */
	variableCase: CaseStyle;
	/** Case of the section names. */
	sectionCase: CaseStyle;
	/** Indent the keys of a section. */
	indentKeys: boolean;
	/** Text used for one indent level (a tab or spaces). */
	indent: string;
	/** Align the `=` signs and the values. */
	alignEquals: boolean;
	/** Align per section or per block of consecutive keys. */
	alignScope: AlignScope;
	/** Put a space on each side of the `=`. */
	spaceAroundEquals: boolean;
	/** Add spaces inside the parentheses of formulas and around their operators. */
	formatFormulas: boolean;
	/** Blank lines between sections. */
	sectionSpacing: number;
}

/** Formatter settings used when none are given. */
export const DEFAULT_FORMAT_OPTIONS: FormatOptions = {
	keyCase: "camelCase",
	variableCase: "UPPERCASE",
	sectionCase: "flatcase",
	indentKeys: true,
	indent: "\t",
	alignEquals: true,
	alignScope: "section",
	spaceAroundEquals: true,
	formatFormulas: true,
	sectionSpacing: 2,
};

/** Options whose value is text, so parentheses in it are not a formula. */
const TEXT_OPTIONS: ReadonlySet<string> = new Set([
	"text",
	"tooltiptext",
	"tooltiptitle",
	"inlinepattern",
	"substitute",
	"regexpsubstitute",
	"name",
	"description",
	"information",
	"author",
	"license",
	"version",
]);

/** Kind of a piece of a formula. */
type FormulaKind = "operand" | "func" | "lparen" | "rparen" | "binary" | "unary" | "comma";

/** Piece of a formula. */
interface FormulaToken {
	kind: FormulaKind;
	text: string;
}

/**
 * Splits a name into words, using the capital letters as boundaries.
 *
 * @param name Name made of letters and digits only.
 * @returns The words, or `undefined` when the name has other characters.
 */
function splitWords(name: string): string[] | undefined {
	const words = name.match(/[A-Z]+(?![a-z])|[A-Z]?[a-z]+|[0-9]+/g);
	return words && words.join("") === name ? words : undefined;
}

/**
 * Joins words in `camelCase` or `PascalCase`.
 *
 * @param words Words of the name.
 * @param pascal True for `PascalCase`, false for `camelCase`.
 * @returns The joined name.
 */
function joinWords(words: string[], pascal: boolean): string {
	return words
		.map((word, index) => {
			const lower = word.toLowerCase();
			return index === 0 && !pascal ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
		})
		.join("");
}

/**
 * Finds the official spelling of a Rainmeter option.
 *
 * @param key Option as written in the skin.
 * @returns The official name (with a numeric suffix kept), or `undefined` when unknown.
 */
function officialOptionName(key: string): string | undefined {
	const info = findOption(key);
	if (!info) {
		return undefined;
	}
	const lower = key.toLowerCase();
	if (info.key.toLowerCase() === lower) {
		return info.key;
	}
	const digits = /\d+$/.exec(key)?.[0] ?? "";
	return info.key.toLowerCase() + digits === lower ? info.key + digits : undefined;
}

/**
 * Applies a case style to a name.
 *
 * @param name Name as written in the skin.
 * @param style Style to apply.
 * @param useDictionary Use the list of Rainmeter options to find the words of the name.
 * @returns The name in the style, or the same name when it cannot be changed safely.
 */
export function applyCase(name: string, style: CaseStyle, useDictionary: boolean): string {
	switch (style) {
		case "preserve":
			return name;
		case "UPPERCASE":
			return name.toUpperCase();
		case "flatcase":
			return name.toLowerCase();
	}

	const pascal = style === "PascalCase";
	const official = useDictionary ? officialOptionName(name) : undefined;
	if (official) {
		const words = splitWords(official);
		return words ? joinWords(words, pascal) : name;
	}
	// A name that already starts the way the style asks is left as it is.
	if (pascal ? /^[A-Z]/.test(name) : /^[a-z]/.test(name)) {
		return name;
	}
	const words = splitWords(name);
	return words ? joinWords(words, pascal) : name;
}

/**
 * Reads the pieces of a formula.
 *
 * @param text Formula text.
 * @returns The pieces, or `undefined` when the text is not a formula.
 */
function tokenizeFormula(text: string): FormulaToken[] | undefined {
	const pattern =
		/\s*(?:(\d+\.?\d*|\.\d+)|(#[^#\s]*#)|(\[[^\]]*\])|([A-Za-z_][A-Za-z0-9_]*)(?=\s*\()|(<<|>>|<=|>=|==|!=|&&|\|\||[-+*/%^&|~!<>?:])|(\()|(\))|(,))/y;
	const tokens: FormulaToken[] = [];
	const source = text.trim();
	let at = 0;
	while (at < source.length) {
		pattern.lastIndex = at;
		const match = pattern.exec(source);
		if (!match) {
			return undefined;
		}
		at = pattern.lastIndex;
		if (match[1] !== undefined || match[2] !== undefined || match[3] !== undefined) {
			tokens.push({ kind: "operand", text: match[1] ?? match[2] ?? match[3] });
		} else if (match[4] !== undefined) {
			tokens.push({ kind: "func", text: match[4] });
		} else if (match[5] !== undefined) {
			tokens.push({ kind: "binary", text: match[5] });
		} else if (match[6] !== undefined) {
			tokens.push({ kind: "lparen", text: "(" });
		} else if (match[7] !== undefined) {
			tokens.push({ kind: "rparen", text: ")" });
		} else {
			tokens.push({ kind: "comma", text: "," });
		}
	}
	return tokens;
}

/**
 * Checks the order of the pieces and marks the unary operators.
 *
 * @param tokens Pieces of the formula, changed in place.
 * @returns True when the pieces make a valid formula with at least one operator or function.
 */
function validateFormula(tokens: FormulaToken[]): boolean {
	let depth = 0;
	let operators = 0;
	let prev: FormulaToken | undefined;
	for (const token of tokens) {
		const afterValue = prev !== undefined
			&& (prev.kind === "operand" || prev.kind === "rparen");
		if (token.kind === "binary") {
			if (!afterValue) {
				if (!/^[-+!~]$/.test(token.text)) {
					return false;
				}
				token.kind = "unary";
			} else {
				operators++;
			}
		} else if (token.kind === "operand" || token.kind === "func" || token.kind === "lparen") {
			if (afterValue) {
				return false;
			}
			if (token.kind === "func") {
				operators++;
			}
			if (token.kind === "lparen") {
				depth++;
			}
		} else if (token.kind === "rparen") {
			if (!afterValue || --depth < 0) {
				return false;
			}
		} else if (token.kind === "comma" && !afterValue) {
			return false;
		}
		if (prev?.kind === "func" && token.kind !== "lparen") {
			return false;
		}
		prev = token;
	}
	const last = tokens[tokens.length - 1];
	return depth === 0 && operators > 0 && (last.kind === "operand" || last.kind === "rparen");
}

/**
 * Puts spaces inside the parentheses of a formula and around its operators.
 *
 * Only a value that starts with `(` and is entirely a formula is changed;
 * anything else is returned untouched.
 *
 * @param value Option value.
 * @returns The value with the formula spaced, or the same value.
 */
export function formatFormula(value: string): string {
	const trimmed = value.trim();
	if (!trimmed.startsWith("(")) {
		return value;
	}
	const suffix = /\)([rR])$/.test(trimmed) ? trimmed.slice(-1) : "";
	const tokens = tokenizeFormula(suffix ? trimmed.slice(0, -1) : trimmed);
	if (!tokens || !validateFormula(tokens)) {
		return value;
	}

	let out = "";
	let prev: FormulaToken | undefined;
	for (const token of tokens) {
		let space = " ";
		if (!prev) {
			space = "";
		} else if (token.kind === "rparen") {
			space = prev.kind === "lparen" ? "" : " ";
		} else if (prev.kind === "lparen") {
			space = " ";
		} else if (token.kind === "comma") {
			space = "";
		} else if (token.kind === "lparen" && prev.kind === "func") {
			space = "";
		} else if (prev.kind === "unary") {
			space = "";
		}
		out += space + token.text;
		prev = token;
	}
	return out + suffix;
}

/** Piece of a file, as read by the formatter. */
interface Item {
	kind: "blank" | "comment" | "pair" | "other";
	text: string;
	key?: string;
	value?: string;
}

/** A section with the comment block above it and its lines. */
interface Block {
	/** Section name, or `undefined` for the lines before the first section. */
	name?: string;
	comments: string[];
	body: Item[];
}

/**
 * Reads a line of the file.
 *
 * @param line Trimmed, non-empty line.
 * @returns The item.
 */
function readItem(line: string): Item {
	if (line.startsWith(";")) {
		return { kind: "comment", text: line };
	}
	const pair = /^([^=]+)=(.*)$/.exec(line);
	if (pair) {
		return { kind: "pair", text: line, key: pair[1].trim(), value: pair[2].trim() };
	}
	return { kind: "other", text: line };
}

/**
 * Splits a file into sections.
 *
 * A comment placed right above a section belongs to it.
 *
 * @param text Content of the file.
 * @returns The blocks, in order.
 */
function readBlocks(text: string): Block[] {
	const blocks: Block[] = [{ comments: [], body: [] }];
	for (const raw of text.split(/\r?\n/)) {
		const line = raw.trim();
		const current = blocks[blocks.length - 1];
		if (line === "") {
			const last = current.body[current.body.length - 1];
			if (last && last.kind !== "blank") {
				current.body.push({ kind: "blank", text: "" });
			}
			continue;
		}
		if (/^\[.*\]$/.test(line)) {
			const comments: string[] = [];
			while (
				current.body.length > 0 && current.body[current.body.length - 1].kind === "comment"
			) {
				comments.unshift(current.body.pop()?.text ?? "");
			}
			while (
				current.body.length > 0 && current.body[current.body.length - 1].kind === "blank"
			) {
				current.body.pop();
			}
			blocks.push({ name: line.slice(1, -1), comments, body: [] });
			continue;
		}
		current.body.push(readItem(line));
	}
	for (const block of blocks) {
		while (block.body.length > 0 && block.body[block.body.length - 1].kind === "blank") {
			block.body.pop();
		}
	}
	return blocks;
}

/**
 * Formats the lines of one section.
 *
 * @param block Section to format.
 * @param options Formatter settings.
 * @returns The formatted lines.
 */
function formatBody(block: Block, options: FormatOptions): string[] {
	const named = block.name !== undefined;
	const isVariables = block.name?.trim().toLowerCase() === "variables";
	const indent = named && options.indentKeys ? options.indent : "";

	const keys = block.body.map((item) => {
		if (item.kind !== "pair" || item.key === undefined) {
			return undefined;
		}
		if (!named || item.key.startsWith("@")) {
			return item.key;
		}
		return isVariables
			? applyCase(item.key, options.variableCase, false)
			: applyCase(item.key, options.keyCase, true);
	});

	// Width of the key column, one value per group of aligned lines.
	const groupOf: number[] = [];
	const widths: number[] = [];
	let group = 0;
	block.body.forEach((item, index) => {
		if (options.alignScope === "block" && item.kind !== "pair" && item.kind !== "other") {
			group++;
		}
		groupOf.push(group);
		const key = keys[index];
		if (key !== undefined && named && !key.startsWith("@")) {
			widths[group] = Math.max(widths[group] ?? 0, key.length);
		}
	});

	const lines: string[] = [];
	block.body.forEach((item, index) => {
		const key = keys[index];
		if (item.kind === "blank") {
			lines.push("");
		} else if (key === undefined || item.value === undefined) {
			lines.push(indent + item.text);
		} else {
			const lowerKey = key.toLowerCase();
			const value = options.formatFormulas && !TEXT_OPTIONS.has(lowerKey)
				? formatFormula(item.value)
				: item.value;
			const width = options.alignEquals && !key.startsWith("@")
				? widths[groupOf[index]] ?? 0
				: 0;
			const equals = options.spaceAroundEquals ? " = " : "=";
			lines.push(`${indent}${key.padEnd(width)}${equals}${value}`.trimEnd());
		}
	});
	return lines;
}

/**
 * Formats a Rainmeter INI file.
 *
 * Only whitespace and the letter case of names change; values are kept, except
 * the spacing of formulas. Comments are kept, and a comment placed right above
 * a section stays attached to it.
 *
 * @param text Content of the Rainmeter INI file.
 * @param options Formatter settings.
 * @returns The formatted content.
 */
function formatRainmeterFile(
	text: string,
	options: FormatOptions = DEFAULT_FORMAT_OPTIONS,
): string {
	const out: string[] = [];
	const spacing = Math.max(0, Math.floor(options.sectionSpacing));

	for (const block of readBlocks(text)) {
		const body = formatBody(block, options);
		if (block.name === undefined && body.length === 0) {
			continue;
		}
		if (out.length > 0) {
			for (let i = 0; i < spacing; i++) {
				out.push("");
			}
		}
		if (block.name !== undefined) {
			out.push(...block.comments);
			out.push(`[${applyCase(block.name, options.sectionCase, false)}]`);
		}
		out.push(...body);
	}

	return out.join("\n") + "\n";
}

export { formatRainmeterFile };
